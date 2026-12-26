import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0f3d2e",
          color: "#fbf6eb",
          borderRadius: 36,
          fontFamily: "sans-serif",
          border: "8px solid #d4a64a",
        }}
      >
        <div
          style={{
            fontSize: 88,
            fontWeight: 800,
            color: "#d4a64a",
            lineHeight: 1,
          }}
        >
          D
        </div>
      </div>
    ),
    { ...size }
  );
}
