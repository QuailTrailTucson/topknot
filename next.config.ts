import type { NextConfig } from "next";

// Every Topknot screen is per-shop and per-login, so pages render fresh on each request.
const nextConfig: NextConfig = {
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
