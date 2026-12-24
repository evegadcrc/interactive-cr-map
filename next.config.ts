import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page is static, so unknown addresses can return a real 404 (see dynamicParams in the routes).
  cacheComponents: false,
  experimental: { globalNotFound: true },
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
