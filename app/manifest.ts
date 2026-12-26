import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Daawat",
    short_name: "Daawat",
    description:
      "Host a private party, invite with a WhatsApp link, check guests in with a QR pass, and keep the photos.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf7ef",
    theme_color: "#0f3d2e",
  };
}
