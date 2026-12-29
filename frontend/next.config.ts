import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  output: "standalone",
  compress: true,
  poweredByHeader: false,
};

export default nextConfig;
