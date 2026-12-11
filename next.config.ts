import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Browser games built with Vite live as static files in public/play/<slug>/ (built with --base /play/<slug>/).
  async rewrites() {
    return [{ source: "/play/:game", destination: "/play/:game/index.html" }];
  },
  async headers() {
    // The game page must never be stale: a duel link from an old build would open a new game.
    return [{ source: "/play/:game", headers: [{ key: "Cache-Control", value: "no-cache" }] }];
  },
};

export default nextConfig;
