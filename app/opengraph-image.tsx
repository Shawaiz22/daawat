import { ImageResponse } from "next/og";

export const alt = "Daawat — Private gatherings, passes, and memories";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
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
          backgroundColor: "#0f3d2e",
          color: "#fbf6eb",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
          }}
        >
          <div
            style={{
              backgroundColor: "#d4a64a",
              color: "#10261d",
              borderRadius: 999,
              padding: "10px 26px",
              fontSize: 24,
              fontWeight: 700,
            }}
          >
            PRIVATE GATHERINGS
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              fontSize: 92,
              fontWeight: 800,
              letterSpacing: "-0.03em",
              lineHeight: 1.05,
            }}
          >
            Daawat
          </div>
          <div
            style={{
              fontSize: 34,
              color: "#d9e3dc",
              lineHeight: 1.35,
              maxWidth: 900,
            }}
          >
            Invite guests with a WhatsApp link, coordinate dishes, check in with
            a QR pass, and keep the photos.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            fontSize: 24,
            color: "#d4a64a",
            fontWeight: 600,
          }}
        >
          <span>Invites</span>
          <span>•</span>
          <span>Dish Board</span>
          <span>•</span>
          <span>QR Pass</span>
          <span>•</span>
          <span>Gallery</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
