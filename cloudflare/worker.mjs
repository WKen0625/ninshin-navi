// Cloudflare Workers の入口。OpenNext が作る .open-next/worker.js に、定期の処理（Cron Triggers）を足す。
// 定期の処理は Vercel のときと同じく /api/cron/* を Authorization: Bearer $CRON_SECRET 付きで呼ぶ。
import { default as handler } from "../.open-next/worker.js";
import { withBrowserCache } from "./browser-cache.mjs";
import { recordUtm, utmHit } from "./utm.mjs";

// 記事・辞書・データのファイル（scripts/build-vfs.mjs がまとめたもの、約8MB）。lib/vfs.ts が読む。
// 起動時に読み込むと、Cloudflare の「起動時の CPU 時間」の上限を超えて公開できない（2026-12-12）。
// そのため最初のアクセスのときに一度だけ読み込む（import() の中身は、呼ばれるまで動かない）。
let vfsReady;
const loadVfs = () =>
  (vfsReady ??= import("../lib/generated/vfs-data.js").then((m) => {
    globalThis.__TSUGIRAKU_VFS__ = m.default;
  }));

// wrangler.jsonc の triggers.crons と同じ文字列（UTC。Cloudflare は曜日を SUN・MON などで書く。0 や 1 は受け付けない）
const CRON_PATHS = {
  "0 23 * * SUN": "/api/cron/source-watch",
  "0 0 * * MON": "/api/cron/notify",
  "0 1 1 * *": "/api/cron/retention",
};
// 念のため、曜日を数字で渡された場合も受ける（Cloudflare の数字は 1 = 日曜）
const CRON_ALIASES = { "0 23 * * 1": "0 23 * * SUN", "0 0 * * 2": "0 0 * * MON" };

export default {
  async fetch(request, env, ctx) {
    await loadVfs();
    const res = await handler.fetch(request, env, ctx);
    const hit = utmHit(request, res);
    if (hit) ctx.waitUntil(recordUtm(hit, env)); // 表示を待たせない
    return withBrowserCache(res);
  },

  async scheduled(event, env, ctx) {
    await loadVfs();
    const path = CRON_PATHS[event.cron] ?? CRON_PATHS[CRON_ALIASES[event.cron]];
    if (!path) throw new Error(`知らない cron: ${event.cron}`);
    const req = new Request(`https://www.tsugiraku.jp${path}`, { headers: { authorization: `Bearer ${env.CRON_SECRET}` } });
    const res = await handler.fetch(req, env, ctx);
    const body = await res.text();
    console.log(`cron ${path}: ${res.status} ${body.slice(0, 500)}`);
    if (!res.ok) throw new Error(`cron ${path} が失敗: ${res.status}`);
  },
};

export { DOQueueHandler } from "../.open-next/worker.js";
