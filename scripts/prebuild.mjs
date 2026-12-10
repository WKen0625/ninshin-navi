// next build の前にやること（pnpm build から呼ぶ。Vercel・Cloudflare とも同じ）
// 1. 前回の build のときの Supabase の応答（.next/cache/fetch-cache）を捨てる。
//    残っていると、build で作るページ（sitemap など）が前回の build のときのデータのままになる
//    （2026-12-10、横浜市の手続き13件が sitemap に載らなかった）。
// 2. サーバーが読む文章・データのファイルをまとめる（Cloudflare Workers 用。scripts/build-vfs.mjs）。
import { rmSync } from "node:fs";

rmSync(".next/cache/fetch-cache", { recursive: true, force: true });
await import("./build-vfs.mjs");
