import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["puppeteer", "puppeteer-core"],
  allowedDevOrigins: ["*.trycloudflare.com"],
};

export default nextConfig;
