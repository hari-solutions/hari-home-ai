import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: [
    "@hari-home-ai/shared-types",
    "@hari-home-ai/api-contracts",
    "@hari-home-ai/design-tokens",
  ],
  async rewrites() {
    if (process.env.NODE_ENV !== "development") return [];
    const target = process.env.DEV_API_PROXY_TARGET ?? "https://www.a1bandb.com";
    return [
      { source: "/api/:path*", destination: `${target}/api/:path*` },
      { source: "/health/:path*", destination: `${target}/health/:path*` },
    ];
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
