import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { auth } from "@/auth";
import { ensureIndexes, getDb } from "@/lib/db";
import type { MembershipDoc, PartyDoc } from "@/lib/parties";
import { checkInSchema, checkOutSchema } from "@/lib/validators";

export async function POST(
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

  const parsed = checkInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid check-in request" },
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
    return NextResponse.json(
      { error: "Only the host can check in guests" },
      { status: 403 }
    );
  }

  let member: MembershipDoc | null = null;
  if (parsed.data.passToken) {
    member = await db
      .collection<MembershipDoc>("memberships")
      .findOne({ partyId, passToken: parsed.data.passToken });
  } else if (parsed.data.memberId && ObjectId.isValid(parsed.data.memberId)) {
    member = await db
      .collection<MembershipDoc>("memberships")
      .findOne({ _id: new ObjectId(parsed.data.memberId), partyId });
  }

  if (!member) {
    return NextResponse.json(
      { error: "Pass is not valid for this party" },
      { status: 404 }
    );
  }

  if (member.role !== "host" && member.status !== "approved") {
    return NextResponse.json(
      { error: "Guest is not approved for this party" },
      { status: 403 }
    );
  }

  let guestName = member.role === "host" ? "Host" : "Guest";
  if (ObjectId.isValid(member.userId)) {
    const user = await db
      .collection<{ _id: ObjectId; name?: string }>("users")
      .findOne({ _id: new ObjectId(member.userId) }, { projection: { name: 1 } });
    if (user?.name) guestName = user.name;
  }

  if (member.checkedInAt) {
    return NextResponse.json({
      alreadyCheckedIn: true,
      checkedInAt: member.checkedInAt.toISOString(),
      guest: {
        id: member._id.toString(),
        name: guestName,
        dishName: member.dishName,
      },
    });
  }

  const now = new Date();
  const updated = await db
    .collection<MembershipDoc>("memberships")
    .findOneAndUpdate(
      { _id: member._id, checkedInAt: null },
      { $set: { checkedInAt: now } },
      { returnDocument: "after" }
    );

  if (!updated) {
    const fresh = await db
      .collection<MembershipDoc>("memberships")
      .findOne({ _id: member._id });
    return NextResponse.json({
      alreadyCheckedIn: true,
      checkedInAt: (fresh?.checkedInAt || now).toISOString(),
      guest: {
        id: member._id.toString(),
        name: guestName,
        dishName: member.dishName,
      },
    });
  }

  return NextResponse.json({
    alreadyCheckedIn: false,
    checkedInAt: now.toISOString(),
    guest: {
      id: member._id.toString(),
      name: guestName,
      dishName: member.dishName,
    },
  });
}

export async function DELETE(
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

  const parsed = checkOutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid check-out request" },
      { status: 400 }
    );
  }

  if (!ObjectId.isValid(parsed.data.memberId)) {
    return NextResponse.json({ error: "Invalid member ID" }, { status: 400 });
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
    return NextResponse.json(
      { error: "Only the host can check out guests" },
      { status: 403 }
    );
  }

  const member = await db
    .collection<MembershipDoc>("memberships")
    .findOne({ _id: new ObjectId(parsed.data.memberId), partyId });

  if (!member) {
    return NextResponse.json({ error: "Guest not found" }, { status: 404 });
  }

  await db
    .collection("memberships")
    .updateOne({ _id: member._id }, { $set: { checkedInAt: null } });

  return NextResponse.json({ ok: true, id: member._id.toString() });
}
