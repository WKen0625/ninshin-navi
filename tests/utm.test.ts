import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { recordUtm, tag, utmHit } from "../cloudflare/utm.mjs";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";
const html = (status = 200) => new Response("<html></html>", { status, headers: { "content-type": "text/html; charset=utf-8" } });
const open = (path: string, headers: Record<string, string> = {}) => new Request(`https://www.tsugiraku.jp${path}`, { headers: { "user-agent": IPHONE, ...headers } });

describe("宣伝のリンク（utm）を数える", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("印の付いたリンクを開いたら数える", () => {
    expect(utmHit(open("/en?utm_source=Instagram&utm_medium=social&utm_campaign=intro&utm_content=story1"), html())).toEqual({
      p_source: "instagram", p_medium: "social", p_campaign: "intro", p_content: "story1", p_path: "/en",
    });
  });

  it("印が無ければ数えない", () => {
    expect(utmHit(open("/"), html())).toBeNull();
    expect(utmHit(open("/?utm_medium=social"), html())).toBeNull();
  });

  it("? より後ろの入力（パートナーに送るリンクの d）は残さない", () => {
    const hit = utmHit(open("/share?d=HIMITSU&utm_source=line"), html());
    expect(hit?.p_path).toBe("/share");
    expect(JSON.stringify(hit)).not.toContain("HIMITSU");
  });

  it("ページ以外・開けなかったページ・先読みは数えない", () => {
    const p = "/?utm_source=x";
    expect(utmHit(open(p), html(404))).toBeNull();
    expect(utmHit(open(p), new Response("{}", { headers: { "content-type": "application/json" } }))).toBeNull();
    expect(utmHit(open(p, { rsc: "1" }), html())).toBeNull();
    expect(utmHit(open(p, { "sec-purpose": "prefetch" }), html())).toBeNull();
    expect(utmHit(open(p, { "sec-fetch-dest": "iframe" }), html())).toBeNull();
  });

  it("リンクの下見や巡回は数えない", () => {
    for (const ua of ["facebookexternalhit/1.1", "Twitterbot/1.0", "WhatsApp/2.23.20.0", "Mozilla/5.0 (compatible; Googlebot/2.1)", "Slackbot-LinkExpanding 1.0", "LinkedInBot/1.0", "curl/8.0"]) {
      expect(utmHit(open("/?utm_source=x", { "user-agent": ua }), html()), ua).toBeNull();
    }
  });

  it("アプリの中のブラウザ（LINE・Instagram）から開いた人は数える", () => {
    for (const ua of [`${IPHONE} Line/14.0.0`, `${IPHONE} Instagram 300.0.0`, `${IPHONE} [FBAN/FBIOS;FBAV/440.0]`]) {
      expect(utmHit(open("/?utm_source=x", { "user-agent": ua }), html()), ua).not.toBeNull();
    }
  });

  it("印は短くそろえる", () => {
    expect(tag("  Mama Cafe / 12月 ")).toBe("mama-cafe-12月");
    expect(tag("a".repeat(100))).toHaveLength(40);
    expect(tag(null)).toBe("");
  });

  it("数えられなくても、ページの表示は止めない", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    await expect(recordUtm({ p_source: "x", p_medium: "", p_campaign: "", p_content: "", p_path: "/" }, { NEXT_PUBLIC_SUPABASE_URL: "https://x", SUPABASE_SERVICE_ROLE_KEY: "k" })).resolves.toBeUndefined();
  });

  it("表には、だれが開いたかがわかる列を持たない", () => {
    const sql = readFileSync("supabase/migrations/0015_utm_visits.sql", "utf8");
    const columns = sql.split("create table utm_visits (")[1].split(");")[0];
    expect(columns).not.toMatch(/\b(ip|user_agent|hash|email|device|referrer)/);
    expect(sql).toContain("enable row level security");
  });
});
