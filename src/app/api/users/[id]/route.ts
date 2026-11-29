import { NextRequest, NextResponse } from "next/server";

import dbConnect from "@/lib/mongodb";
import User from "@/models/User";

import { updateUserSchema } from "@/lib/validations/user";

import {
  requireSession,
  handleApiError,
  ApiError,
  assertSameShop,
  assertValidObjectId,
} from "@/lib/permissions";

// GET: Admin only.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(["owner"]);

    const { id } = await params;

    assertValidObjectId(id, "user ID");

    await dbConnect();

    const user = await User.findById(id).lean();

    if (!user) {
      throw new ApiError("User not found.", 404);
    }

    assertSameShop(session, user.shopId.toString());

    return NextResponse.json({ user });
  } catch (err) {
    return handleApiError(err);
  }
}

// PATCH: Admin only - update partner or worker.
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(["owner"]);

    const { id } = await params;

    assertValidObjectId(id, "user ID");

    await dbConnect();

    const user = await User.findById(id);

    if (!user) {
      throw new ApiError("User not found.", 404);
    }

    assertSameShop(session, user.shopId.toString());

    if (user.role === "owner") {
      throw new ApiError(
        "Cannot modify the owner account here.",
        403
      );
    }

    const body = await req.json();

    const parsed = updateUserSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(
        parsed.error.issues[0]?.message ?? "Invalid input.",
        422
      );
    }

    if (parsed.data.username) {
      const username = parsed.data.username.toLowerCase();

      const taken = await User.findOne({
        username,
        _id: { $ne: user._id },
      }).lean();

      if (taken) {
        throw new ApiError(
          "This username is already taken.",
          409
        );
      }

      parsed.data.username = username;
    }

    Object.assign(user, parsed.data);

    await user.save();

    const { password: _pw, ...safeUser } = user.toObject();

    return NextResponse.json({ user: safeUser });
  } catch (err) {
    return handleApiError(err);
  }
}