import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { ensureIndexes, getDb } from "@/lib/db";
import {
  generateRandomToken,
  type MembershipDoc,
  type PartyDoc,
} from "@/lib/parties";
import { joinRequestSchema } from "@/lib/validators";

export async function POST(
  request: Request,
  context: { params: Promise<{ inviteCode: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { inviteCode } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = joinRequestSchema.safeParse(body);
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
    .findOne({ inviteCode });

  if (!party) {
    return NextResponse.json({ error: "Invite link not found" }, { status: 404 });
  }

  if (party.calledOffAt) {
    return NextResponse.json(
      { error: "This party has been called off" },
      { status: 403 }
    );
  }

  if (!party.joiningOpen) {
    return NextResponse.json(
      { error: "Joining is closed for this party" },
      { status: 403 }
    );
  }

  const partyId = party._id.toString();
  const existing = await db
    .collection<MembershipDoc>("memberships")
    .findOne({ partyId, userId: session.user.id });

  if (existing) {
    return NextResponse.json(
      { error: "You already have a request for this party", status: existing.status },
      { status: 409 }
    );
  }

  const now = new Date();
  await db.collection("memberships").insertOne({
    partyId,
    userId: session.user.id,
    role: "guest",
    status: "requested",
    passToken: generateRandomToken(16),
    checkedInAt: null,
    dishName: parsed.data.dishName,
    dishCategory: parsed.data.dishCategory,
    dishNote: parsed.data.dishNote,
    cardTitle: "",
    stickers: [],
    consentAt: now,
    createdAt: now,
  });

  return NextResponse.json({ status: "requested" }, { status: 201 });
}
