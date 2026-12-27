import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { auth } from "@/auth";
import { ensureIndexes, getDb } from "@/lib/db";
import { generateRandomToken, type PartyDoc } from "@/lib/parties";
import { updatePartySchema } from "@/lib/validators";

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

  const parsed = updatePartySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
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
    return NextResponse.json({ error: "Only the host can edit this party" }, { status: 403 });
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.startsAt !== undefined) {
    updates.startsAt = new Date(parsed.data.startsAt);
  }
  if (parsed.data.venue !== undefined) updates.venue = parsed.data.venue;
  if (parsed.data.note !== undefined) updates.note = parsed.data.note;
  if (parsed.data.themeId !== undefined) updates.themeId = parsed.data.themeId;
  if (parsed.data.patternId !== undefined) updates.patternId = parsed.data.patternId;
  if (parsed.data.joiningOpen !== undefined) {
    updates.joiningOpen = parsed.data.joiningOpen;
  }
  if (parsed.data.regenerateInvite) {
    updates.inviteCode = generateRandomToken(16);
  }
  if (parsed.data.callOff) {
    if (party.calledOffAt) {
      return NextResponse.json(
        { error: "Party is already called off" },
        { status: 400 }
      );
    }
    if (party.startsAt.getTime() <= Date.now()) {
      return NextResponse.json(
        { error: "Cannot call off a party after it has already started" },
        { status: 400 }
      );
    }
    updates.calledOffAt = new Date();
    updates.joiningOpen = false;
  }

  await db
    .collection("parties")
    .updateOne({ _id: new ObjectId(partyId) }, { $set: updates });

  const calledOffAtValue =
    updates.calledOffAt instanceof Date
      ? updates.calledOffAt.toISOString()
      : party.calledOffAt
      ? party.calledOffAt.toISOString()
      : null;

  return NextResponse.json({
    ok: true,
    inviteCode:
      typeof updates.inviteCode === "string"
        ? updates.inviteCode
        : party.inviteCode,
    joiningOpen:
      typeof updates.joiningOpen === "boolean"
        ? updates.joiningOpen
        : party.joiningOpen,
    calledOffAt: calledOffAtValue,
  });
}
