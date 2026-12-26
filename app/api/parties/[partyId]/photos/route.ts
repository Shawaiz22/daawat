import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { auth } from "@/auth";
import { ensureIndexes, getDb } from "@/lib/db";
import { getAuthorizedPartyRoom } from "@/lib/parties";
import { createPhotoSchema } from "@/lib/validators";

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

  const room = await getAuthorizedPartyRoom(partyId, session.user.id);
  if (!room) {
    return NextResponse.json(
      { error: "Only approved guests and the host can add photos" },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createPhotoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid photo data" },
      { status: 400 }
    );
  }

  await ensureIndexes();
  const db = await getDb();
  const now = new Date();

  const result = await db.collection("photos").insertOne({
    partyId,
    uploaderId: session.user.id,
    url: parsed.data.url,
    width: parsed.data.width,
    height: parsed.data.height,
    createdAt: now,
  });

  const id = result.insertedId.toString();
  return NextResponse.json(
    {
      id,
      src: `/api/parties/${partyId}/photos/${id}`,
      downloadSrc: `/api/parties/${partyId}/photos/${id}?download=1`,
      width: parsed.data.width,
      height: parsed.data.height,
      uploaderName: session.user.name || "You",
      canDelete: true,
      createdAt: now.toISOString(),
    },
    { status: 201 }
  );
}
