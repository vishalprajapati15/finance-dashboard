export const runtime = "nodejs";
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import { getTodayRangeIST, getThisMonthRangeIST } from "@/lib/date-utils";
import { requireSession, handleApiError } from "@/lib/permissions";

export async function GET() {
  try {
    const session = await requireSession(["partner"]);
    await dbConnect();

    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const createdBy = new mongoose.Types.ObjectId(session.userId);
    const { start: todayStart, end: todayEnd } = getTodayRangeIST();
    const { start: monthStart, end: monthEnd } = getThisMonthRangeIST();

    const [todayAgg, monthAgg] = await Promise.all([
      Entry.aggregate([
        { $match: { shopId, createdBy, createdAt: { $gte: todayStart, $lt: todayEnd } } },
        {
          $group: {
            _id: null,
            totalEntries: { $sum: 1 },
            totalCollection: { $sum: "$amount" },
            partnerShare: { $sum: "$partnerShare" },
            ownerShare: { $sum: "$ownerShare" },
            cashCollection: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
            upiCollection: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
          },
        },
      ]),
      Entry.aggregate([
        { $match: { shopId, createdBy, createdAt: { $gte: monthStart, $lt: monthEnd } } },
        {
          $group: {
            _id: null,
            totalEntries: { $sum: 1 },
            totalCollection: { $sum: "$amount" },
            partnerEarnings: { $sum: "$partnerShare" },
          },
        },
      ]),
    ]);

    const today = todayAgg[0] ?? { totalEntries: 0, totalCollection: 0, partnerShare: 0, ownerShare: 0, cashCollection: 0, upiCollection: 0 };
    const month = monthAgg[0] ?? { totalEntries: 0, totalCollection: 0, partnerEarnings: 0 };

    return NextResponse.json({
      today: {
        totalEntries: today.totalEntries,
        totalCollection: today.totalCollection,
        partnerShare: today.partnerShare,
        ownerShare: today.ownerShare,
        cashCollection: today.cashCollection,
        upiCollection: today.upiCollection,
      },
      month: {
        totalEntries: month.totalEntries,
        totalCollection: month.totalCollection,
        partnerEarnings: month.partnerEarnings,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
