import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // next dev が CLAUDE.md に自動で追記するのを止める（CLAUDE.md はこのプロジェクトの指針で、人が管理する）
  agentRules: false,
  // 必ず https で開かせる。Vercel は自動で付けるが Cloudflare は付けないので、自分で付ける（値は Vercel と同じ2年）
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "Strict-Transport-Security", value: "max-age=63072000" }] }];
  },
  // Supabase 未設定のときは data/ のYAMLを直接読むので、サーバー側の成果物に含める
  outputFileTracingIncludes: {
    "/api/**": ["./data/**"],
    "/": ["./data/service-area.yaml", "./content/articles/**"],
    "/navi": ["./data/service-area.yaml"],
    "/[lang]": ["./data/service-area.yaml", "./content/articles/**"],
    "/contact": ["./data/service-area.yaml"],
    "/articles": ["./content/articles/**"],
    "/articles/[slug]": ["./content/articles/**", "./content/shop/**"],
    "/junbi": ["./content/shop/**"],
    "/terms": ["./content/legal/**"],
    "/policy": ["./content/legal/**"],
    "/tokyo": ["./data/**"],
    "/tokyo/**": ["./data/**"],
    "/sitemap.xml": ["./data/**", "./content/articles/**"],
  },
};

export default nextConfig;
