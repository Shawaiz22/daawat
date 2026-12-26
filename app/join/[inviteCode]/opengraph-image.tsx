import { ImageResponse } from "next/og";
import { getInvitePreview } from "@/lib/parties";
import { getTheme } from "@/lib/themes";

export const alt = "Daawat party invitation";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function InviteOpenGraphImage({
  params,
}: {
  params: Promise<{ inviteCode: string }>;
}) {
  const { inviteCode } = await params;
  const preview = await getInvitePreview(inviteCode).catch(() => null);
  const theme = getTheme(preview?.party.themeId);

  const partyName = preview?.party.name || "Daawat Invitation";
  const hostName = preview?.host.name || "Host";
  const dateText = preview?.party.startsAt
    ? new Date(preview.party.startsAt).toLocaleDateString("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Private Gathering";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          backgroundColor: theme.bg,
          color: theme.fg,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              backgroundColor: theme.accent,
              color: theme.accentFg,
              borderRadius: 999,
              padding: "10px 28px",
              fontSize: 24,
              fontWeight: 700,
            }}
          >
            YOU&apos;RE INVITED
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: 76,
              fontWeight: 800,
              letterSpacing: "-0.02em",
              lineHeight: 1.08,
              maxWidth: 1000,
            }}
          >
            {partyName}
          </div>
          <div
            style={{
              fontSize: 32,
              color: theme.mutedFg,
            }}
          >
            {dateText}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 28,
            fontWeight: 600,
          }}
        >
          <span>Hosted by {hostName}</span>
          <span style={{ color: theme.accent }}>Daawat</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
