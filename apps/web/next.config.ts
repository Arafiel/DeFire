import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["@libsql/client", "libsql"],
  transpilePackages: ["@defire/domain", "@defire/engine", "@defire/ingestion"],
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals = config.externals || [];
      config.externals.push("@libsql/client", "libsql");
    }
    return config;
  },
};

export default nextConfig;
