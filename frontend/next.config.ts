import type { NextConfig } from "next";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";

const frontendDir = path.dirname(fileURLToPath(import.meta.url));

const apiUpstream =
  process.env.API_URL_INTERNAL?.replace(/\/api\/?$/, "") ??
  "http://127.0.0.1:4000";

function lanDevOrigins(): string[] {
  const hosts: string[] = [];
  try {
    for (const addrs of Object.values(os.networkInterfaces())) {
      for (const addr of addrs ?? []) {
        if (addr.family === "IPv4" && !addr.internal) {
          hosts.push(addr.address);
        }
      }
    }
  } catch {
    /* ignore */
  }
  return hosts;
}

function catalogImageRemotePatterns(): NonNullable<
  NextConfig["images"]
>["remotePatterns"] {
  const patterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
    {
      protocol: "http",
      hostname: "localhost",
      port: "3000",
      pathname: "/api/public/**",
    },
    {
      protocol: "https",
      hostname: "localhost",
      port: "3000",
      pathname: "/api/public/**",
    },
  ];
  for (const host of lanDevOrigins()) {
    patterns.push(
      {
        protocol: "https",
        hostname: host,
        port: "3000",
        pathname: "/api/public/**",
      },
      {
        protocol: "http",
        hostname: host,
        port: "3000",
        pathname: "/api/public/**",
      },
    );
  }
  return patterns;
}

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: frontendDir,
  allowedDevOrigins: lanDevOrigins(),
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiUpstream}/api/:path*`,
      },
    ];
  },
  images: {
    remotePatterns: catalogImageRemotePatterns(),
  },
};

export default nextConfig;