import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { ensureIndexes, getDb } from "@/lib/db";
import { generateRandomToken } from "@/lib/parties";
import { createPartySchema } from "@/lib/validators";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createPartySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 }
    );
  }

  await ensureIndexes();
  const db = await getDb();
  const now = new Date();
  const inviteCode = generateRandomToken(16);

  const partyResult = await db.collection("parties").insertOne({
    hostId: session.user.id,
    name: parsed.data.name,
    startsAt: new Date(parsed.data.startsAt),
    venue: parsed.data.venue,
    note: parsed.data.note,
    themeId: parsed.data.themeId,
    patternId: parsed.data.patternId,
    inviteCode,
    joiningOpen: true,
    createdAt: now,
  });

  const partyId = partyResult.insertedId.toString();

  await db.collection("memberships").insertOne({
    partyId,
    userId: session.user.id,
    role: "host",
    status: "approved",
    passToken: generateRandomToken(16),
    checkedInAt: null,
    dishName: "",
    dishCategory: "other",
    dishNote: "",
    cardTitle: "Host",
    stickers: [],
    consentAt: now,
    createdAt: now,
  });

  return NextResponse.json({ id: partyId, inviteCode }, { status: 201 });
}
