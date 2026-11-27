import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@app/core", "@app/ui"],
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
