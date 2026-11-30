export const runtime = "nodejs";
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import User from "@/models/User";
import { getTodayRangeIST, getLastNDayLabelsIST, getThisMonthRangeIST, IST_TIMEZONE } from "@/lib/date-utils";
import { requireSession, handleApiError } from "@/lib/permissions";

export async function GET() {
  try {
    const session = await requireSession(["owner"]);
    await dbConnect();

    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const { start: todayStart, end: todayEnd } = getTodayRangeIST();
    const { start: monthStart, end: monthEnd } = getThisMonthRangeIST();

    const [todayAgg, totalPartners, totalWorkers, last7, serviceWise, partnerWise, recentEntries] =
      await Promise.all([
        Entry.aggregate([
          { $match: { shopId, createdAt: { $gte: todayStart, $lt: todayEnd } } },
          {
            $group: {
              _id: null,
              totalCollection: { $sum: "$amount" },
              totalEntries: { $sum: 1 },
              ownerCollection: { $sum: "$ownerShare" },
              partnerCollection: { $sum: "$partnerShare" },
              cashCollection: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
              upiCollection: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
            },
          },
        ]),
        User.countDocuments({ shopId, role: "partner" }),
        User.countDocuments({ shopId, role: "worker" }),
        Entry.aggregate([
          { $match: { shopId, createdAt: { $gte: (() => { const d = new Date(todayEnd); d.setDate(d.getDate() - 7); return d; })() } } },
          {
            $project: {
              amount: 1,
              ownerShare: 1,
              partnerShare: 1,
              dayKey: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: IST_TIMEZONE } },
            },
          },
          { $group: { _id: "$dayKey", total: { $sum: "$amount" } } },
        ]),
        Entry.aggregate([
          { $match: { shopId, createdAt: { $gte: monthStart, $lt: monthEnd } } },
          { $group: { _id: "$serviceName", total: { $sum: "$amount" } } },
          { $sort: { total: -1 } },
          { $limit: 8 },
        ]),
        Entry.aggregate([
          { $match: { shopId, createdByRole: "partner", createdAt: { $gte: monthStart, $lt: monthEnd } } },
          { $group: { _id: "$createdBy", total: { $sum: "$partnerShare" }, entries: { $sum: 1 } } },
          { $sort: { total: -1 } },
          { $limit: 8 },
          { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
          { $unwind: "$user" },
          { $project: { name: "$user.name", total: 1, entries: 1 } },
        ]),
        Entry.find({ shopId })
          .sort({ createdAt: -1 })
          .limit(8)
          .populate({
            path: "createdBy",
            model: User,
            select: "name role",
          })
          .lean(),
      ]);

    const todaySummary = todayAgg[0] ?? {
      totalCollection: 0,
      totalEntries: 0,
      ownerCollection: 0,
      partnerCollection: 0,
      cashCollection: 0,
      upiCollection: 0,
    };

    const dayLabels = getLastNDayLabelsIST(7);
    const dailyMap = new Map(last7.map((d: any) => [d._id, d.total]));
    const dailyCollection = dayLabels.map((label) => ({ date: label, total: dailyMap.get(label) ?? 0 }));

    return NextResponse.json({
      today: {
        totalCollection: todaySummary.totalCollection,
        totalEntries: todaySummary.totalEntries,
        ownerCollection: todaySummary.ownerCollection,
        partnerCollection: todaySummary.partnerCollection,
        cashCollection: todaySummary.cashCollection,
        upiCollection: todaySummary.upiCollection,
      },
      totalPartners,
      totalWorkers,
      dailyCollection,
      serviceWise: serviceWise.map((s: any) => ({ service: s._id, total: s.total })),
      partnerWise: partnerWise.map((p: any) => ({ partner: p.name, total: p.total, entries: p.entries })),
      recentEntries,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
