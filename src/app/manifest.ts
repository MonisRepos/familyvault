import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FamilyVault",
    short_name: "FamilyVault",
    description: "Your family's important documents, safe and in one place.",
    start_url: "/home",
    display: "standalone",
    background_color: "#f6f7f9",
    theme_color: "#1f57c7",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
