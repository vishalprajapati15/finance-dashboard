import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import {
  getTodayRangeIST,
  getYesterdayRangeIST,
  getLast7DaysRangeIST,
  getThisMonthRangeIST,
  getCustomRangeIST,
} from "@/lib/date-utils";
import { requireSession, handleApiError, ApiError } from "@/lib/permissions";

/**
 * GET /api/reports?period=today|yesterday|week|month|custom&dateFrom=&dateTo=
 * Owner only. Returns totals + service-wise + partner-wise breakdowns for
 * the requested period, all computed server-side from real entries.
 */
export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(["owner"]);
    await dbConnect();

    const period = req.nextUrl.searchParams.get("period") ?? "today";
    const dateFrom = req.nextUrl.searchParams.get("dateFrom");
    const dateTo = req.nextUrl.searchParams.get("dateTo");

    let range: { start: Date; end: Date };
    switch (period) {
      case "yesterday":
        range = getYesterdayRangeIST();
        break;
      case "week":
        range = getLast7DaysRangeIST();
        break;
      case "month":
        range = getThisMonthRangeIST();
        break;
      case "custom":
        if (!dateFrom || !dateTo) throw new ApiError("dateFrom and dateTo are required for a custom report.", 422);
        try {
          range = getCustomRangeIST(dateFrom, dateTo);
        } catch (e) {
          throw new ApiError(e instanceof Error ? e.message : "Invalid date range.", 422);
        }
        break;
      case "today":
      default:
        range = getTodayRangeIST();
    }

    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const match = { shopId, createdAt: { $gte: range.start, $lt: range.end } };

    const [totalsAgg, serviceWise, partnerWise] = await Promise.all([
      Entry.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            totalEntries: { $sum: 1 },
            totalRevenue: { $sum: "$amount" },
            ownerCollection: { $sum: "$ownerShare" },
            partnerCollection: { $sum: "$partnerShare" },
            workerGeneratedCollection: {
              $sum: { $cond: [{ $eq: ["$createdByRole", "worker"] }, "$amount", 0] },
            },
          },
        },
      ]),
      Entry.aggregate([
        { $match: match },
        { $group: { _id: "$serviceName", total: { $sum: "$amount" }, entries: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      Entry.aggregate([
        { $match: { ...match, createdByRole: "partner" } },
        { $group: { _id: "$createdBy", total: { $sum: "$partnerShare" }, entries: { $sum: 1 } } },
        { $sort: { total: -1 } },
        { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
        { $unwind: "$user" },
        { $project: { name: "$user.name", total: 1, entries: 1 } },
      ]),
    ]);

    const totals = totalsAgg[0] ?? {
      totalEntries: 0,
      totalRevenue: 0,
      ownerCollection: 0,
      partnerCollection: 0,
      workerGeneratedCollection: 0,
    };

    return NextResponse.json({
      period,
      range,
      totals,
      serviceWise: serviceWise.map((s) => ({ service: s._id, total: s.total, entries: s.entries })),
      partnerWise: partnerWise.map((p) => ({ partner: p.name, total: p.total, entries: p.entries })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
