import type { NextConfig } from "next";

// The browser only talks to Next.js. /api/* is forwarded to the ASP.NET API, so the
// session cookie stays same-origin and the API needs no CORS setup.
const API_URL = process.env.API_URL ?? "http://localhost:5274";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
};

export default nextConfig;
