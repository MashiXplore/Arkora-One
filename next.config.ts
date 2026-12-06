import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite acceso al servidor de desarrollo desde túneles públicos (Cloudflare) y la red local
  allowedDevOrigins: ["*.trycloudflare.com", "192.168.0.*"],
};

export default nextConfig;
