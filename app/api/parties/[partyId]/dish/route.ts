import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { auth } from "@/auth";
import { ensureIndexes, getDb } from "@/lib/db";
import type { MembershipDoc } from "@/lib/parties";
import { updateDishSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ partyId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { partyId } = await context.params;
  if (!ObjectId.isValid(partyId)) {
    return NextResponse.json({ error: "Invalid party ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateDishSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 }
    );
  }

  await ensureIndexes();
  const db = await getDb();

  const membership = await db
    .collection<MembershipDoc>("memberships")
    .findOne({ partyId, userId: session.user.id });

  if (
    !membership ||
    (membership.role !== "host" && membership.status !== "approved")
  ) {
    return NextResponse.json(
      { error: "Only approved guests and the host can edit their dish" },
      { status: 403 }
    );
  }

  await db.collection("memberships").updateOne(
    { _id: membership._id },
    {
      $set: {
        dishName: parsed.data.dishName,
        dishCategory: parsed.data.dishCategory,
        dishNote: parsed.data.dishNote,
      },
    }
  );

  return NextResponse.json({
    ok: true,
    dishName: parsed.data.dishName,
    dishCategory: parsed.data.dishCategory,
    dishNote: parsed.data.dishNote,
  });
}
