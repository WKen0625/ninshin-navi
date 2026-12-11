import { describe, expect, it } from "vitest";
import { browserCacheControl, withBrowserCache } from "../cloudflare/browser-cache.mjs";

const FRESH = "public, max-age=0, must-revalidate";

describe("Cloudflare で、ブラウザに古いページを出させない", () => {
  it("作り置きのページの s-maxage と stale-while-revalidate を渡さない", () => {
    expect(browserCacheControl("s-maxage=31536000, stale-while-revalidate=2592000")).toBe(FRESH);
  });

  it("指示が無いとき（データの読み込み）も、毎回確かめさせる", () => {
    expect(browserCacheControl(null)).toBe(FRESH);
  });

  it("ブラウザ向けの期限は残す", () => {
    expect(browserCacheControl("public, max-age=86400, s-maxage=604800")).toBe("public, max-age=86400");
    expect(browserCacheControl("public,max-age=31536000,immutable")).toBe("public,max-age=31536000,immutable");
  });

  it("保存させない指示は弱めない", () => {
    const v = "private, no-cache, no-store, max-age=0, must-revalidate";
    expect(browserCacheControl(v)).toBe(v);
  });

  it("中身・状態・ほかのヘッダーは変えない", async () => {
    const res = withBrowserCache(new Response("本文", { status: 404, headers: { "cache-control": "s-maxage=60", "x-test": "1" } }));
    expect([res.status, res.headers.get("x-test"), res.headers.get("cache-control"), await res.text()]).toEqual([404, "1", FRESH, "本文"]);
  });
});
