import type { NextConfig } from "next";

// The browser only talks to Next.js. /api/* is forwarded to the ASP.NET API, so the
// session cookie stays same-origin and the API needs no CORS setup.
const API_URL = process.env.API_URL ?? "http://localhost:5274";

// Google and GitHub logins open the API directly, and its session cookie is only shared with these
// pages when both are on the same host. Elsewhere the buttons stay hidden unless this is set.
const SOCIAL_LOGIN_URL = process.env.NEXT_PUBLIC_SOCIAL_LOGIN_URL ?? (new URL(API_URL).hostname === "localhost" ? API_URL : "");

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_SOCIAL_LOGIN_URL: SOCIAL_LOGIN_URL },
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
