import { NextRequest, NextResponse } from "next/server";

import dbConnect from "@/lib/mongodb";
import User from "@/models/User";

import { createUserSchema } from "@/lib/validations/user";
import { hashPassword } from "@/lib/auth";

import {
  requireSession,
  handleApiError,
  ApiError,
} from "@/lib/permissions";

// GET: Admin only - list partners and workers.
export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(["owner"]);

    await dbConnect();

    const role = req.nextUrl.searchParams.get("role");

    const filter: Record<string, unknown> = {
      shopId: session.shopId,
      role: { $in: ["partner", "worker"] },
    };

    if (role === "partner" || role === "worker") {
      filter.role = role;
    }

    const users = await User.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ users });
  } catch (err) {
    return handleApiError(err);
  }
}

// POST: Admin only - create partner or worker.
export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(["owner"]);

    await dbConnect();

    const body = await req.json();

    const parsed = createUserSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(
        parsed.error.issues[0]?.message ?? "Invalid input.",
        422
      );
    }

    const {
      name,
      mobile,
      username,
      email,
      password,
      address,
      role,
    } = parsed.data;

    const normalizedUsername = username.toLowerCase();

    const existing = await User.findOne({
      $or: [
        { mobile },
        { username: normalizedUsername },
      ],
    }).lean();

    if (existing) {
      throw new ApiError(
        existing.mobile === mobile
          ? "This mobile number is already registered."
          : "This username is already taken.",
        409
      );
    }

    const hashed = await hashPassword(password);

    const user = await User.create({
      name,
      mobile,
      username: normalizedUsername,
      email,
      address,
      role,
      password: hashed,
      shopId: session.shopId,
      isActive: true,
    });

    const { password: _pw, ...safeUser } = user.toObject();

    return NextResponse.json(
      { user: safeUser },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}