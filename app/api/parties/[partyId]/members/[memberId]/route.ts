import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { auth } from "@/auth";
import { ensureIndexes, getDb } from "@/lib/db";
import type { MembershipDoc, PartyDoc } from "@/lib/parties";
import { memberActionSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ partyId: string; memberId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { partyId, memberId } = await context.params;
  if (!ObjectId.isValid(partyId) || !ObjectId.isValid(memberId)) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = memberActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid status" },
      { status: 400 }
    );
  }

  await ensureIndexes();
  const db = await getDb();

  const party = await db
    .collection<PartyDoc>("parties")
    .findOne({ _id: new ObjectId(partyId) });

  if (!party) {
    return NextResponse.json({ error: "Party not found" }, { status: 404 });
  }

  if (party.hostId !== session.user.id) {
    return NextResponse.json({ error: "Only the host can manage guests" }, { status: 403 });
  }

  const member = await db
    .collection<MembershipDoc>("memberships")
    .findOne({ _id: new ObjectId(memberId), partyId });

  if (!member) {
    return NextResponse.json({ error: "Guest not found" }, { status: 404 });
  }

  if (member.role === "host") {
    return NextResponse.json(
      { error: "Cannot change the host's status" },
      { status: 400 }
    );
  }

  await db
    .collection("memberships")
    .updateOne(
      { _id: new ObjectId(memberId), partyId },
      { $set: { status: parsed.data.status } }
    );

  return NextResponse.json({ id: memberId, status: parsed.data.status });
}
