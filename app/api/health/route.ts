import { NextResponse } from "next/server";
import { connection } from "next/server";
import { ensureIndexes, getDb } from "@/lib/db";

export async function GET() {
  await connection();

  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    await ensureIndexes();
    return NextResponse.json({ ok: true, db: "connected" });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Database check failed";
    return NextResponse.json({ ok: false, error: message }, { status: 503 });
  }
}
