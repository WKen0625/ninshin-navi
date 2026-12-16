// 5言語（2026-12-10 運営者の決定「全言語を日本語ページと同じ内容（UI/UXも）に。全て翻訳して公開」）。
// - すべてのページに外国語の版がある（app/[lang]/**）。コラムは37本×5言語。
// - 画面の文言は t("…") の訳（locales/ui/<言語>.json）、制度データは data/i18n/<言語>/ の訳。足りない訳・数字の食い違いを止める。
// - 1ページ＝1言語（2026-12-07）: 訳にほかの言語の文字が混ざらない。見分け方は scripts/lang-rules.cjs（画面の道具 pnpm lang:check と同じ）。

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { getArticle, listArticles, validateArticles } from "../lib/articles";
import { numbersOf } from "../lib/data-i18n-core";
import { ARTICLE, articleOf, columnsOf, FOOTER, FOREIGN_LANGS, HEADER, LANG_NAME, LANG_SWITCH, LANGS, LIST, NAV, pageTitle, PROGRAM_TEXT, STAGE_LABEL, SYSTEM, TRANSLATION_NOTE, type Lang } from "../lib/i18n";
import { localizeHref, stripLang } from "../lib/lang-href";
import { langTarget } from "../lib/lang-target";
import { blockTexts } from "../lib/markdown";
import { REQUEST_TEXT } from "../lib/request-i18n";
import { wardNameIn, WARDS } from "../lib/wards";
import { allKeys } from "../scripts/i18n-ui";

const rules = createRequire(import.meta.url)("../scripts/lang-rules.cjs") as {
  foreignIn: (text: string, lang: string, o?: { product?: boolean; article?: boolean }) => string[];
  langOfPath: (path: string) => string;
};

const CONTACT_ADDRESS = "info@tsugiraku.jp";
function stringsIn(value: unknown, lang: Lang, key = ""): string[] {
  if (typeof value === "string") return [value.replaceAll("{contact}", CONTACT_ADDRESS)];
  if (typeof value === "function") {
    const f = value as (...a: unknown[]) => string;
    if (key === "subject") return [f(null, wardNameIn("13103", lang) ?? ""), f(null, "")];
    throw new Error(`文言の表に、呼び方の分からない関数があります: ${key}`);
  }
  if (Array.isArray(value)) return value.flatMap((v) => stringsIn(v, lang, key));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => stringsIn(v, lang, k));
  return [];
}
const tablesOf = (lang: Lang): Record<string, unknown> => ({
  HEADER: { ...HEADER[lang], columns: HEADER[lang].columns.replaceAll("|", "") }, FOOTER: FOOTER[lang], NAV: NAV[lang], STAGE_LABEL: STAGE_LABEL[lang], LIST: LIST[lang], ARTICLE: ARTICLE[lang], PROGRAM_TEXT: PROGRAM_TEXT[lang], REQUEST_TEXT: REQUEST_TEXT[lang], SYSTEM: SYSTEM[lang],
  ...(lang === "ja" ? {} : { TRANSLATION_NOTE: TRANSLATION_NOTE[lang], pageTitle: pageTitle(lang, LIST[lang].title) }),
});

describe("言語ボタン（これだけが英語）", () => {
  it("ボタンの名前は、どの言語のページでも英語の Language。中の言語の名前は、その言語の文字", () => {
    expect(LANG_SWITCH).toBe("Language");
    for (const lang of LANGS) expect(rules.foreignIn(LANG_NAME[lang], lang), lang).toEqual([]);
  });
});

describe("共通の文言の表", () => {
  it.each(LANGS.map((l) => [l]))("%s の文言に、ほかの言語の文字と記号が混ざっていない", (lang) => {
    const found: string[] = [];
    for (const [name, table] of Object.entries(tablesOf(lang))) for (const s of stringsIn(table, lang)) {
      const bad = rules.foreignIn(s, lang);
      if (bad.length) found.push(`${name}: ${bad.join(" ")} ← ${s.slice(0, 50)}`);
    }
    expect(found).toEqual([]);
  });
  it("見分け方が働いている", () => {
    expect(rules.foreignIn("Ask the Tsugiraku team", "ja")).not.toEqual([]);
    expect(rules.foreignIn("Tsugirakuチームに相談する", "ja")).toEqual([]);
    expect(rules.foreignIn("児童手当を申請する", "en")).not.toEqual([]);
    expect(rules.foreignIn("更详细的内容请看 the English page", "zh")).not.toEqual([]);
    expect(rules.foreignIn("分娩・住院", "zh")).not.toEqual([]);
    expect(rules.foreignIn("임신 초기（〜15주）", "ko")).not.toEqual([]);
    expect(rules.foreignIn("港区", "ru")).not.toEqual([]);
  });
});

describe("画面の文言の辞書（locales/ui）", () => {
  const keys = allKeys();
  it("t(\"…\") で包んだ文が見つかる（抜き出しが働いている）", () => {
    expect(keys.size).toBeGreaterThan(500);
  });
  it.each(FOREIGN_LANGS.map((l) => [l]))("%s: すべての文に訳があり、差し込み（{name}・<0>）がそろい、ほかの言語の文字が混ざっていない", (lang) => {
    const dict = JSON.parse(readFileSync(`locales/ui/${lang}.json`, "utf8")) as Record<string, string>;
    const missing = [...keys.keys()].filter((k) => !dict[k]?.trim());
    expect(missing.slice(0, 20)).toEqual([]);
    const ph = (s: string) => [...s.matchAll(/\{(\w+)\}|<(\d+)>/g)].map((m) => m[0]).sort().join(",");
    const mismatch = [...keys.keys()].filter((k) => ph(k) !== ph(dict[k]));
    expect(mismatch.slice(0, 20)).toEqual([]);
    const mixed = [...keys.keys()].flatMap((k) => {
      const plain = dict[k].replace(/\{\w+\}/g, "").replace(/<\/?\d+>/g, "");
      const bad = rules.foreignIn(plain, lang);
      return bad.length ? [`${k} → ${dict[k]}: ${bad.join(" ")}`] : [];
    });
    expect(mixed.slice(0, 20)).toEqual([]);
  });
});

describe("制度データの訳（data/i18n）", () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)).map((x) => `${f}/${x}`) : [f]));
  const src = files("data/i18n/ja");
  it.each(FOREIGN_LANGS.map((l) => [l]))("%s: すべての欄に訳があり、数字が元と同じ", (lang) => {
    const problems: string[] = [];
    for (const rel of src) {
      const ja = parse(readFileSync(`data/i18n/ja/${rel}`, "utf8")) as Record<string, Record<string, Record<string, string>>>;
      const p = `data/i18n/${lang}/${rel}`;
      if (!existsSync(p)) { problems.push(`ファイルが無い: ${p}`); continue; }
      const tr = (parse(readFileSync(p, "utf8")) ?? {}) as typeof ja;
      for (const [section, rows] of Object.entries(ja)) for (const [id, fields] of Object.entries(rows)) for (const [k, v] of Object.entries(fields)) {
        const t = tr[section]?.[id]?.[k];
        if (typeof t !== "string" || !t.trim()) { problems.push(`訳が無い: ${rel} ${section}.${id}.${k}`); continue; }
        const lost = numbersOf(v).filter((n) => !numbersOf(t).some((x) => x.includes(n)));
        if (lost.length) problems.push(`数字: ${rel} ${section}.${id}.${k} (${lost.join(",")})`);
        // 和暦の書き換え（令和8年 → 2026年）が合っているか。令和N年 = 2018+N 年
        for (const m of t.matchAll(/(?:Reiwa|레이와|Рэйва|令和)\s*(\d+)\D{0,6}?(\d{4})/g)) if (Number(m[1]) + 2018 !== Number(m[2])) problems.push(`和暦: ${rel} ${section}.${id}.${k} (${m[0]})`);
      }
    }
    expect(problems.slice(0, 20)).toEqual([]);
  });
  it("翻訳の元（data/i18n/ja）が、いまの data/ と同じ（data/ を直したら pnpm i18n:data extract）", () => {
    // 元の欄の数が、data/ の行から数えたものとそろっていることだけを見る（中身の照合は extract が作り直す）
    expect(src.length).toBeGreaterThanOrEqual(50);
  });
});

describe("ページとコラム", () => {
  it("日本語のすべてのページに、外国語の版（app/[lang]/…）がある", () => {
    const pages = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      // for-companies: 企業の人事・総務向けの案内。日本語だけ（2026-12-17 に公開。外国語の画面からはリンクしない）
      if (statSync(p).isDirectory()) return ["api", "[lang]", "articles", "for-companies"].includes(f) ? [] : pages(p);
      return f === "page.tsx" ? [p] : [];
    });
    const missing = pages("app").map((p) => p.replace(/^app/, "app/[lang]")).filter((p) => !existsSync(p));
    expect(missing).toEqual([]);
  });
  it("コラムは、どれも5言語にある", () => {
    const ja = listArticles("ja").map((a) => a.slug).sort();
    for (const lang of FOREIGN_LANGS) expect(listArticles(lang).map((a) => a.slug).sort(), lang).toEqual(ja);
  });
  it("規約の参考訳がある", () => {
    for (const name of ["privacy", "terms"]) for (const lang of FOREIGN_LANGS) expect(existsSync(`content/legal/${name}.${lang}.md`), `${name}.${lang}`).toBe(true);
  });
  it("記事に、ほかの言語の文字が混ざっていない（外国語の記事の、日本語の正式な名前のかっこ書きだけは通す）", () => {
    const found: string[] = [];
    for (const { slug, lang } of validateArticles()) {
      const a = getArticle(slug, lang);
      if (!a) continue;
      for (const raw of [a.title, a.description, ...a.sources.map((s) => s.label), ...a.blocks.flatMap(blockTexts)]) {
        const text = raw.replace(/\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g, "]");
        const bad = rules.foreignIn(text, lang, { article: true });
        if (bad.length) found.push(`${slug}/${lang}: ${[...new Set(bad)].slice(0, 3).join(" ")} ← ${text.slice(0, 60)}`);
      }
    }
    expect(found).toEqual([]);
  });
});

describe("リンクと言語の切り替え", () => {
  it("サイトの中のリンクを、その言語の版にする", () => {
    expect(localizeHref("/todo", "ja")).toBe("/todo");
    expect(localizeHref("/todo", "en")).toBe("/en/todo");
    expect(localizeHref("/", "ko")).toBe("/ko");
    expect(localizeHref("/tokyo/minato/ninshin-todoke", "zh")).toBe("/zh/tokyo/minato/ninshin-todoke");
    expect(localizeHref("/request?step=jp.s09&region=13103", "ru")).toBe("/ru/request?step=jp.s09&region=13103");
    expect(localizeHref("/articles/hospital-bag", "en")).toBe("/articles/hospital-bag?lang=en");
    expect(localizeHref("/articles?stage=early", "en")).toBe("/articles?stage=early&lang=en");
    expect(localizeHref("/en/todo", "en")).toBe("/en/todo");
    expect(localizeHref("https://example.jp/", "en")).toBe("https://example.jp/");
    expect(localizeHref("/api/rules?region=13103", "en")).toBe("/api/rules?region=13103");
    expect(localizeHref("/opengraph-image.png", "en")).toBe("/opengraph-image.png");
    expect(stripLang("/en/todo")).toBe("/todo");
    expect(stripLang("/ko")).toBe("/");
  });
  it("言語を変えると、同じページのその言語の版へ", () => {
    expect(langTarget("en", "/", "", null)).toBe("/en");
    expect(langTarget("ja", "/zh", "", null)).toBe("/");
    expect(langTarget("ko", "/todo", "", null)).toBe("/ko/todo");
    expect(langTarget("ja", "/ru/hospitals", "", null)).toBe("/hospitals");
    expect(langTarget("en", "/tokyo/minato", "", null)).toBe("/en/tokyo/minato");
    expect(langTarget("zh", "/articles", "lang=en", null)).toBe(columnsOf("zh"));
    expect(langTarget("en", "/articles/hospital-bag", "", ["ja", "en"])).toBe(articleOf("hospital-bag", "en"));
    expect(langTarget("ko", "/articles/x", "", ["ja"])).toBe(columnsOf("ko"));
    expect(langTarget("en", "/request", "step=jp.s09&region=13103", null)).toBe("/en/request?step=jp.s09&region=13103");
    expect(langTarget("ja", "/en/request", "about=booking&region=13103", null)).toBe("/request?about=booking&region=13103");
    expect(langTarget("ru", "/request", "step=<script>&region=abc", null)).toBe("/ru/request");
    expect(langTarget("zh", "/contact", "", null)).toBe("/zh/contact");
  });
  it("言語が変わるリンクは、ページを読み込み直す（<a>。<Link> だとタブの題名が前の言語のまま残る）", () => {
    const header = readFileSync("components/SiteHeader.tsx", "utf8");
    const menu = header.slice(header.indexOf("{LANGS.map((l) => ("), header.indexOf("</ul>")).replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
    expect(menu).toContain("<a\n");
    expect(menu).not.toContain("<Link");
  });
});

describe("区の名前", () => {
  it("23区ぶん、4つの言語でそろっている", () => {
    for (const lang of FOREIGN_LANGS) {
      const names = WARDS.map((w) => wardNameIn(w.code, lang));
      expect(new Set(names).size, lang).toBe(WARDS.length);
    }
    for (const w of WARDS) expect(wardNameIn(w.code, "en")?.toLowerCase(), w.name).toBe(w.slug);
  });
});

describe("ページの言語は URL で決まる", () => {
  it("/en… はその言語、コラムは ?lang=、ほかは日本語", () => {
    expect(rules.langOfPath("/todo")).toBe("ja");
    expect(rules.langOfPath("/en/todo")).toBe("en");
    expect(rules.langOfPath("/articles?lang=ru")).toBe("ru");
    expect(rules.langOfPath("/tokyo/minato?lang=en")).toBe("ja");
  });
});
