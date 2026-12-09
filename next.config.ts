import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: { optimizePackageImports: ["lucide-react"] },
  // data/*.json snapshots are read from disk at runtime - make sure the
  // serverless bundle includes them on Vercel and similar hosts.
  outputFileTracingIncludes: {
    "/**/*": ["./data/**/*.json"],
  },
};

export default nextConfig;
