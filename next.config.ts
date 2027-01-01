import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Each deploy replaces the copy saved for offline use. See public/sw.js.
  env: { NEXT_PUBLIC_BUILD_ID: process.env.VERCEL_GIT_COMMIT_SHA ?? "local" },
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
