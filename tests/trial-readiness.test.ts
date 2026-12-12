// 試用に向けた仕上げ: 投稿の回数制限、まちがいの知らせの表、下書きの文書。

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseMarkdown } from "../lib/markdown";
import { createTestDb, ROOT } from "./helpers/db";

describe("投稿の回数制限（本物のスキーマ）", () => {
  it("同じ鍵・同じ1時間の区切りなら数が増え、区切りが変われば1から数え直す", async () => {
    const { db } = await createTestDb();
    const hit = async (key: string, window: string) => (await db.query("select rate_limit_hit($1, $2) as n", [key, window])).rows[0].n;
    const now = new Date();
    now.setUTCMinutes(0, 0, 0);
    const next = new Date(now.getTime() + 3_600_000);
    expect(await hit("reports:abc", now.toISOString())).toBe(1);
    expect(await hit("reports:abc", now.toISOString())).toBe(2);
    expect(await hit("reports:zzz", now.toISOString())).toBe(1);
    expect(await hit("reports:abc", next.toISOString())).toBe(1);
  });

  it("1日より前の行は、次に数えるときに消える（IPのハッシュを長く持たない）", async () => {
    const { db } = await createTestDb();
    await db.query("insert into rate_limits (key, window_start, count) values ('old', now() - interval '2 days', 9)");
    await db.query("select rate_limit_hit('new', date_trunc('hour', now()))");
    const { rows } = await db.query("select key from rate_limits order by 1");
    expect(rows.map((r) => r.key)).toEqual(["new"]);
  });

  it("rate_limits と feedback は RLS が有効でポリシーなし。回数制限の関数は公開の役割から呼べない", async () => {
    const { db } = await createTestDb();
    for (const table of ["rate_limits", "feedback"]) {
      const rls = await db.query("select relrowsecurity from pg_class where relname = $1", [table]);
      const policies = await db.query("select count(*)::int as n from pg_policies where tablename = $1", [table]);
      expect(rls.rows[0].relrowsecurity, table).toBe(true);
      expect(policies.rows[0].n, table).toBe(0);
    }
    const acl = await db.query("select has_function_privilege('anon', 'rate_limit_hit(text, timestamptz)', 'execute') as anon, has_function_privilege('authenticated', 'rate_limit_hit(text, timestamptz)', 'execute') as auth");
    expect(acl.rows[0]).toEqual({ anon: false, auth: false });
  });
});

describe("利用規約・プライバシーポリシー", () => {
  const read = (f: string) => readFileSync(join(ROOT, "content", "legal", f), "utf8");

  it("見出し・箇条書き・段落に分けられる", () => {
    expect(parseMarkdown("# 題\n\n本文1\n本文2\n\n- あ\n- い\n\n## 次\n終わり")).toEqual([
      { type: "h1", text: "題" },
      { type: "p", text: "本文1\n本文2" },
      { type: "ul", items: ["あ", "い"] },
      { type: "h2", text: "次" },
      { type: "p", text: "終わり" },
    ]);
  });

  it("運営者と問い合わせ先を書いてある。どちらも公開版で、下書き・【要確認】は残さない（プライバシーポリシーは 2026-12-10 運営者の指示「公開してOK」、利用規約は 2026-12-13 弁護士と協議した版）", () => {
    for (const f of ["terms.md", "privacy.md"]) {
      expect(read(f)).toContain("Tsugiraku事務局");
      expect(read(f)).toContain("info@tsugiraku.jp");
      expect(read(f)).not.toContain("【運営者名】");
    }
    for (const f of ["terms.md", "terms.en.md", "terms.zh.md", "terms.ko.md", "terms.ru.md"]) {
      expect(read(f), f).not.toMatch(/下書き|【要確認】|（案）|\(draft\)|草稿|草案|초안|черновик|To be confirmed|需确认|확인 필요|Требует уточнения/);
    }
    for (const f of ["privacy.md", "privacy.en.md", "privacy.zh.md", "privacy.ko.md", "privacy.ru.md"]) {
      expect(read(f), f).not.toMatch(/下書き|【要確認】|\(draft\)|草稿|초안|черновик|To be confirmed|需确认|확인 필요|Требует уточнения/);
      for (const w of ["A8.net", "Amazon", f === "privacy.md" ? "楽天" : "Rakuten", "Cloudflare Web Analytics"]) expect(read(f), `${f} ${w}`).toContain(w);
    }
  });

  it("プライバシーポリシーは、サーバーに保存するもの（実装している5種類）と、利用している外部の事業者をすべて挙げている", () => {
    const p = read("privacy.md");
    for (const word of ["一覧にない紙", "記録（任意の1問", "メール通知", "まちがいの知らせ", "回数制限", "Cloudflare", "Supabase", "Resend", "Anthropic", "localStorage"]) expect(p, word).toContain(word);
  });

  it("利用規約は、設計原則の約束（医療判断をしない・最新の情報は窓口へ・謝礼なし・施設の画面に広告なし）を書いている", () => {
    const t = read("terms.md");
    for (const word of ["医療上の判断や助言を行わず", "最新の情報を確認してください", "回答に対する謝礼はありません", "広告又は商品紹介を掲載せず", "施設から掲載料を受け取りません"]) expect(t, word).toContain(word);
  });

  it("有料サービスの規約はまだ出さない（2026-12-13 運営者の指示。docs/legal/terms-paid*.md に保管）。相談は support_only のまま", async () => {
    const t = read("terms.md");
    expect(t).not.toContain("有料サービス利用規約\n");
    expect(t).not.toMatch(/^## .*有料/m);
    const paid = readFileSync(join(ROOT, "docs", "legal", "terms-paid.md"), "utf8");
    expect(paid).toContain("資格、登録又は許可等を有する者に限り行うことができる業務は、運営者の受託対象としません");
    const { REQUEST_SERVICE } = await import("../lib/request-service");
    expect(REQUEST_SERVICE.mode).toBe("support_only");
    for (const f of ["terms.en.md", "terms.zh.md", "terms.ko.md", "terms.ru.md"]) expect(read(f).split("\n").filter((l) => /^#|^>/.test(l)).length, f).toBe(t.split("\n").filter((l) => /^#|^>/.test(l)).length);
  });
});

describe("対象地域（data/service-area.yaml）", () => {
  it("いまは東京23区と横浜市（2026-12-10 追加）。どの市区町村コードも総務省の一覧にあり、問い合わせ先が書いてある", async () => {
    const { parse } = await import("yaml");
    const area = parse(readFileSync(join(ROOT, "data", "service-area.yaml"), "utf8")) as { contact: string; municipalities: string[] };
    const master = JSON.parse(readFileSync(join(ROOT, "data", "reference", "municipalities.json"), "utf8")) as { prefectures: { code: string; municipalities: { code: string; name: string }[] }[] };
    const tokyo = new Map(master.prefectures.find((p) => p.code === "13")!.municipalities.map((m) => [m.code, m.name]));
    const kanagawa = new Map(master.prefectures.find((p) => p.code === "14")!.municipalities.map((m) => [m.code, m.name]));
    expect(area.municipalities).toHaveLength(24);
    expect(new Set(area.municipalities).size).toBe(24);
    for (const code of area.municipalities.filter((c) => c.startsWith("13"))) expect(tokyo.get(code), code).toMatch(/区$/);
    expect(kanagawa.get("14100")).toBe("横浜市");
    expect(area.municipalities).toContain("14100");
    expect(area.municipalities).toContain("13112"); // 世田谷区
    expect(area.municipalities).toContain("13103"); // 港区
    expect(area.contact).toBe("info@tsugiraku.jp");
  });

  it("制度データのある市区町村は、すべて対象地域に入っている（選べないのにデータだけある、をつくらない）", async () => {
    const { parse } = await import("yaml");
    const { readdirSync } = await import("node:fs");
    const area = parse(readFileSync(join(ROOT, "data", "service-area.yaml"), "utf8")) as { municipalities: string[] };
    for (const file of readdirSync(join(ROOT, "data", "municipalities"))) expect(area.municipalities, file).toContain(file.replace(".yaml", ""));
  });
});
