import type { MetadataRoute } from "next";

// Lets shops add Topknot to their phone's home screen like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Topknot by Quail Trail",
    short_name: "Topknot",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#fffdf8",
    theme_color: "#1b2a41",
    icons: [{ src: "/icon.png", sizes: "1024x1024", type: "image/png" }],
  };
}
