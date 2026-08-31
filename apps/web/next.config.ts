import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@shkeba/protocol", "@shkeba/game-engine"],
};

export default nextConfig;
