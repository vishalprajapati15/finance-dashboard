import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import { getTodayRangeIST } from "@/lib/date-utils";
import { requireSession, handleApiError } from "@/lib/permissions";

export async function GET() {
  try {
    const session = await requireSession(["worker"]);
    await dbConnect();

    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const createdBy = new mongoose.Types.ObjectId(session.userId);
    const { start, end } = getTodayRangeIST();

    const agg = await Entry.aggregate([
      { $match: { shopId, createdBy, createdAt: { $gte: start, $lt: end } } },
      { $group: { _id: null, totalEntries: { $sum: 1 }, totalCollection: { $sum: "$amount" } } },
    ]);

    const today = agg[0] ?? { totalEntries: 0, totalCollection: 0 };

    return NextResponse.json({
      today: { totalEntries: today.totalEntries, totalCollection: today.totalCollection },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
