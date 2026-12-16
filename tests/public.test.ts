// 公開ページ（/tokyo 以下）とサイトマップ。URL が変わらないこと・重複しないこと・入力が要る画面を検索に出さないこと。
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { beforeAll, describe, expect, it } from "vitest";
import robots from "../app/robots";
import sitemap from "../app/sitemap";
import { amountText, subsidyForStep, windowText, type PublicModel } from "../lib/public-model";
import { getPublicModel } from "../lib/rules";
import { topicOf } from "../lib/topics";
import { AREAS, WARDS } from "../lib/wards";
import { ROOT } from "./helpers/db";

let m: PublicModel;
beforeAll(async () => {
  m = await getPublicModel();
});

describe("23区の英字の名前", () => {
  it("対象地域の区と1対1で、区のファイルの名前・id の頭と一致する", () => {
    const area = parse(readFileSync(join(ROOT, "data", "service-area.yaml"), "utf8")) as { municipalities: string[] };
    expect(AREAS.map((w) => w.code)).toEqual(area.municipalities);
    expect(new Set(WARDS.map((w) => w.slug)).size).toBe(23);
    for (const f of readdirSync(join(ROOT, "data", "municipalities"))) {
      const d = parse(readFileSync(join(ROOT, "data", "municipalities", f), "utf8")) as { region: { code: string; name: string }; steps: { id: string }[] };
      const w = AREAS.find((x) => x.code === d.region.code)!;
      expect(w.name).toBe(d.region.name);
      for (const s of d.steps) expect(s.id.split(".")[0], s.id).toBe(w.slug);
    }
  });
});

describe("話題と URL（変わると検索の評価を失うので固定）", () => {
  it("23区の主な手続きは、どの区でも同じ話題になる", () => {
    const expected: Record<string, string> = { s03: "ninshin-todoke", s03b: "mensetsu", s05: "kyufu-1kaime", s08: "kyufu-2kaime", s05c: "shika", s06d: "kokuho-menjo", s08b: "sanpu-kenshin" };
    for (const w of WARDS) {
      const list = m.wardSteps.get(w.code)!;
      for (const [suffix, slug] of Object.entries(expected)) {
        const p = list.find((x) => x.step.id === `${w.slug}.${suffix}`);
        expect(p, `${w.slug}.${suffix}`).toBeDefined();
        expect(p!.slug, `${w.slug}.${suffix} ${p!.step.title}`).toBe(slug);
        expect(p!.url).toBe(`/tokyo/${w.slug}/${slug}`);
      }
    }
  });
  it("話題の判定の例（先に当てる話題が優先）", () => {
    expect(topicOf("出生通知票をオンラインで出し、目黒区の新生児誕生祝金（1人につき2万円）を受け取る")?.slug).toBe("shussan-josei");
    expect(topicOf("ねりママ出産応援金〈妊婦支援給付金・1回目・5万円〉を電子申請する")?.slug).toBe("kyufu-1kaime");
    expect(topicOf("妊婦のための支援給付（妊娠届のあとの給付）は、流産・死産のあとも対象。区の窓口に確認する")?.slug).toBe("kyufu-ryuzan-shizan");
    expect(topicOf("妊婦支援給付金（出産後・子ども1人あたり5万円）を申請する")?.slug).toBe("kyufu-2kaime");
    expect(topicOf("（双子以上）産前休業を出産予定日の14週間前から請求できることを、勤務先に伝える")?.slug).toBe("sanzen-kyugyo-tatai");
  });
  it("URL はすべて別々。区の中の手続き、23区共通の手続きも重ならない", () => {
    const all = [...[...m.wardSteps.values()].flat(), ...m.sharedSteps];
    expect(new Set(all.map((p) => p.url)).size).toBe(all.length);
    expect(m.byUrl.size).toBe(all.length);
    for (const w of WARDS) expect(m.wardSteps.get(w.code)!.length, w.name).toBeGreaterThanOrEqual(8);
  });
  it("23区共通のページ: 出生届はある。全区が区の手続きで置き換えている妊娠届（国）は作らない", () => {
    expect(m.byUrl.get("/tokyo/common/shussei-todoke")?.step.id).toBe("jp.s07");
    expect(m.sharedSteps.some((p) => p.step.id === "jp.s03")).toBe(false);
    // 港区の一覧には、区の妊娠届が入り、国の妊娠届は入らない
    const minato = m.chainOf("13103").map((p) => p.step.id);
    expect(minato).toContain("minato.s03");
    expect(minato).not.toContain("jp.s03");
    expect(minato).toContain("jp.s07");
  });
  it("比較ページは10以上の話題で、どれも5区以上", () => {
    expect(m.compare.length).toBeGreaterThanOrEqual(10);
    for (const c of m.compare) expect(new Set(c.items.map((p) => p.ward!.code)).size, c.topic.slug).toBeGreaterThanOrEqual(5);
    expect(m.compare.map((c) => c.topic.slug)).toEqual(expect.arrayContaining(["ninshin-todoke", "mensetsu", "kyufu-1kaime", "kyufu-2kaime", "shussan-josei"]));
  });
});

describe("ページの中身", () => {
  it("題名: 区の手続きは「区名の話題」、23区共通は「東京23区の話題」。やり方・期限・窓口・持ち物と確認月を含む", async () => {
    const { stepTitle, stepDescription } = await import("../lib/public-meta");
    expect(stepTitle(m.byUrl.get("/tokyo/minato/ninshin-todoke")!)).toMatch(/^港区の妊娠届と母子手帳の受け取り｜やり方・期限・窓口・持ち物【\d{4}年\d{1,2}月確認】｜Tsugiraku$/);
    expect(stepTitle(m.byUrl.get("/tokyo/common/shussei-todoke")!)).toMatch(/^東京23区の出生届｜/);
    expect(stepDescription(m.byUrl.get("/tokyo/minato/ninshin-todoke")!, m)).toMatch(/^東京都港区の「.+」のやり方・期限・窓口・持ち物。/);
  });
  it("予定日を使わない「いつから・いつまで」の文章", () => {
    const w = windowText(m.byUrl.get("/tokyo/common/shussei-todoke")!.step, m.data.documents);
    expect(w.until).toMatch(/14日以内/);
  });
  it("金額の文章: 上限・毎月・費用で決まるもの", () => {
    const sub = (id: string) => m.data.subsidies.find((s) => s.id === id)!;
    expect(amountText(sub("tokyo.epidural"))).toBe("最大100,000円");
    expect(amountText(sub("tokyo.018support"))).toBe("5,000円（毎月）");
    expect(amountText(sub("minato.shussanhi"))).toBeNull();
  });
  it("手続きと助成を名前で結びつける（区の出産費用助成・都の無痛分娩助成）", () => {
    expect(subsidyForStep(m.data.steps.find((s) => s.id === "minato.s07b")!, "13103", m.data)?.id).toBe("minato.shussanhi");
    expect(subsidyForStep(m.data.steps.find((s) => s.id === "tokyo.s02")!, null, m.data)?.id).toBe("tokyo.epidural");
  });
});

describe("サイトマップと robots.txt", () => {
  it("公開ページとコラムを絶対URLで並べ、入力が要る画面は入れない。重複なし", async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);
    expect(new Set(urls).size).toBe(urls.length);
    for (const u of urls) expect(u.startsWith("https://www.tsugiraku.jp/"), u).toBe(true);
    for (const path of ["/", "/en", "/navi", "/tokyo", "/tokyo/minato", "/tokyo/minato/ninshin-todoke", "/tokyo/common/shussei-todoke", "/tokyo/compare/mensetsu", "/articles", "/articles/hospital-bag", "/articles/hospital-bag?lang=en", "/en/navi", "/zh/tokyo/minato/ninshin-todoke", "/ru/tokyo/common/shussei-todoke"]) {
      expect(urls, path).toContain(`https://www.tsugiraku.jp${path === "/" ? "/" : path}`);
    }
    for (const bad of ["/todo", "/hospitals", "/money", "/subsidies", "/print", "/share", "/privacy", "/notify", "/api/"]) {
      expect(urls.some((u) => new URL(u).pathname.replace(/^\/(en|zh|ko|ru)(?=\/)/, "").startsWith(bad)), bad).toBe(false);
    }
    // 企業・団体向けの案内は日本語だけ（外国語の版は無い）
    expect(urls).toContain("https://www.tsugiraku.jp/for-companies");
    expect(urls.some((u) => /\/(en|zh|ko|ru)\/for-companies/.test(u))).toBe(false);
    // 区の手続きの数だけページがある（5言語。2026-12-10 から外国語の版もある）
    const wardPages = [...m.wardSteps.values()].flat().length;
    expect(urls.filter((u) => /^(\/(en|zh|ko|ru))?\/tokyo\/(?!common|compare)[a-z]+\/[^/]+$/.test(new URL(u).pathname)).length).toBe(wardPages * 5);
    // 更新日は出典の確認日
    const p = entries.find((e) => e.url.endsWith("/tokyo/minato/ninshin-todoke"))!;
    expect(p.lastModified).toBeInstanceOf(Date);
  });
  it("robots.txt は API だけ止め、サイトマップの場所を書く", () => {
    const r = robots();
    expect(r.sitemap).toBe("https://www.tsugiraku.jp/sitemap.xml");
    expect(JSON.stringify(r.rules)).toContain("/api/");
  });
});

describe("横浜市の公開ページ（/yokohama・/yokohama/<区>・/yokohama/city/<話題>）", () => {
  it("18区それぞれに窓口があり、お産ができる施設は1つの区にだけ入る（港南区を南区と取り違えない）", async () => {
    const { getYokohamaModel } = await import("../lib/rules");
    const { YOKOHAMA_WARDS } = await import("../lib/wards");
    const { facilitiesIn, wardContactOf, cityContactsOf } = await import("../lib/yokohama-page");
    const y = await getYokohamaModel();
    expect(YOKOHAMA_WARDS).toHaveLength(18);
    expect(new Set(YOKOHAMA_WARDS.map((w) => w.slug)).size).toBe(18);
    for (const w of YOKOHAMA_WARDS) expect(wardContactOf(y.data.contacts, w), w.name).not.toBeNull();
    const all = y.data.facilities.filter((f) => f.region_code === "14100");
    const counted = YOKOHAMA_WARDS.flatMap((w) => facilitiesIn(y.data.facilities, w).map((f) => f.id));
    expect(new Set(counted).size).toBe(counted.length);
    expect(counted.length).toBe(all.length);
    expect(cityContactsOf(y.data.contacts, YOKOHAMA_WARDS.map((w) => w.slug)).some((c) => c.id.startsWith("yokohama.c_tsurumi"))).toBe(false);
  });
  it("手続き1件のページは /yokohama/city/<話題>。市・神奈川県・国の手続きで、市が上書きした国の手続きは出さない。URL は重ならない", async () => {
    const { getYokohamaModel } = await import("../lib/rules");
    const y = await getYokohamaModel();
    const urls = [...y.byUrl.keys()];
    expect(urls.every((u) => /^\/yokohama\/city\/[a-z0-9-]+$/.test(u))).toBe(true);
    expect(new Set(urls).size).toBe(urls.length);
    const ids = [...y.byUrl.values()].map((p) => p.step.id);
    const over = y.data.steps.filter((s) => s.region_code === "14100" && s.overrides_step_id).map((s) => s.overrides_step_id!);
    for (const id of over) expect(ids, id).not.toContain(id);
    expect(ids.some((id) => id.startsWith("tokyo."))).toBe(false);
  });
});

describe("アクセス解析に送る URL", () => {
  it("パートナーに送るリンク（?d=）などの入力は消し、utm と記事の言語だけ残す", async () => {
    const { stripUrl } = await import("../components/SiteAnalytics");
    expect(stripUrl("https://www.tsugiraku.jp/share?d=SECRET&utm_source=line")).toBe("https://www.tsugiraku.jp/share?utm_source=line");
    expect(stripUrl("https://www.tsugiraku.jp/request?step=jp.s09&region=13103")).toBe("https://www.tsugiraku.jp/request");
    expect(stripUrl("https://www.tsugiraku.jp/articles/x?lang=en#top")).toBe("https://www.tsugiraku.jp/articles/x?lang=en");
  });
});

describe("手続きページの「よくある質問」", () => {
  it("答えは、ページに出しているデータの文と同じ（新しい事実を足さない）", async () => {
    const { stepFaq } = await import("../lib/public-meta");
    const p = m.byUrl.get("/tokyo/nakano/mensetsu")!;
    const faq = stepFaq(p, m);
    const w = windowText(p.step, m.data.documents);
    expect(faq.map((f) => f.q)).toEqual([
      "中野区のかんがるー面接（妊婦面談）は、いつまでに？",
      "中野区のかんがるー面接（妊婦面談）は、どこで手続きする？",
      "中野区のかんがるー面接（妊婦面談）には、何を持っていく？",
    ]);
    expect(faq[0].a).toContain(w.until!);
    expect(faq[1].a).toBe(p.step.channel);
    for (const d of p.step.apply_guide!.documents!) expect(faq[2].a).toContain(d.name);
  });

  it("データに無い問いは出さない", async () => {
    const { stepFaq } = await import("../lib/public-meta");
    for (const p of [...m.wardSteps.values()].flat()) {
      const faq = stepFaq(p, m);
      for (const f of faq) expect(f.a.trim(), `${p.url} ${f.q}`).not.toBe("");
      if (!windowText(p.step, m.data.documents).until) expect(faq.some((f) => f.q.endsWith("いつまでに？")), p.url).toBe(false);
    }
  });
});
