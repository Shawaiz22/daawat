import { NextResponse } from "next/server";
import { del, get } from "@vercel/blob";
import { ObjectId } from "mongodb";
import { auth } from "@/auth";
import { ensureIndexes, getDb } from "@/lib/db";
import { getAuthorizedPartyRoom, type PhotoDoc } from "@/lib/parties";

export async function GET(
  request: Request,
  context: { params: Promise<{ partyId: string; photoId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { partyId, photoId } = await context.params;
  if (!ObjectId.isValid(partyId) || !ObjectId.isValid(photoId)) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const room = await getAuthorizedPartyRoom(partyId, session.user.id);
  if (!room) {
    return NextResponse.json({ error: "Access restricted" }, { status: 403 });
  }

  await ensureIndexes();
  const db = await getDb();
  const photo = await db
    .collection<PhotoDoc>("photos")
    .findOne({ _id: new ObjectId(photoId), partyId });

  if (!photo) {
    return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  }

  const access =
    process.env.BLOB_ACCESS === "private" ? "private" : "public";
  const blobResult = await get(photo.url, { access }).catch(() => null);

  if (!blobResult || !blobResult.stream) {
    return NextResponse.json({ error: "Photo unavailable" }, { status: 404 });
  }

  const url = new URL(request.url);
  const isDownload = url.searchParams.get("download") === "1";

  const headers = new Headers();
  headers.set(
    "Content-Type",
    blobResult.blob.contentType || "image/jpeg"
  );
  headers.set("Cache-Control", "private, max-age=3600");
  if (isDownload) {
    headers.set(
      "Content-Disposition",
      `attachment; filename="daawat-${photoId}.jpg"`
    );
  }

  return new NextResponse(blobResult.stream, { status: 200, headers });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ partyId: string; photoId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { partyId, photoId } = await context.params;
  if (!ObjectId.isValid(partyId) || !ObjectId.isValid(photoId)) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const room = await getAuthorizedPartyRoom(partyId, session.user.id);
  if (!room) {
    return NextResponse.json({ error: "Access restricted" }, { status: 403 });
  }

  await ensureIndexes();
  const db = await getDb();
  const photo = await db
    .collection<PhotoDoc>("photos")
    .findOne({ _id: new ObjectId(photoId), partyId });

  if (!photo) {
    return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  }

  const isHost = room.membership.role === "host";
  const isUploader = photo.uploaderId === session.user.id;
  if (!isHost && !isUploader) {
    return NextResponse.json(
      { error: "Only the uploader or host can delete this photo" },
      { status: 403 }
    );
  }

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    await del(photo.url).catch(() => {});
  }

  await db
    .collection("photos")
    .deleteOne({ _id: new ObjectId(photoId), partyId });

  return NextResponse.json({ ok: true });
}
