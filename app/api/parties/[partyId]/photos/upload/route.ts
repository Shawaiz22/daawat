import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { auth } from "@/auth";
import { getAuthorizedPartyRoom } from "@/lib/parties";

export async function POST(
  request: Request,
  context: { params: Promise<{ partyId: string }> }
) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { error: "Photo storage is not configured (missing BLOB_READ_WRITE_TOKEN)." },
      { status: 503 }
    );
  }

  const { partyId } = await context.params;

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        const session = await auth();
        if (!session?.user?.id) {
          throw new Error("Sign in required");
        }

        const room = await getAuthorizedPartyRoom(partyId, session.user.id);
        if (!room) {
          throw new Error("Only approved guests and the host can upload photos");
        }

        return {
          allowedContentTypes: ["image/jpeg", "image/png", "image/webp"],
          maximumSizeInBytes: 10 * 1024 * 1024, // 10 MB max per resized photo
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({
            partyId,
            userId: session.user.id,
          }),
        };
      },
      onUploadCompleted: async () => {
        // Metadata is saved by the client via POST /api/parties/[partyId]/photos
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not authorize upload";
    const status = message === "Sign in required" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
