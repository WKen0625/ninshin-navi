// 1ページ＝1言語（2026-12-07 運営者の指示「各言語で、言語を変えるボタン（これだけは英語）以外は、すべて同じ言語に」）。
// きっかけ: 日本語の画面の相談ボタンが、ブラウザの言語で「Ask the Tsugiraku team」と英語になっていた。
// ここでは、画面の文言の表（lib/i18n.ts・lib/request-i18n.ts・lib/contact-i18n.ts）と記事（content/articles）に、
// ほかの言語の文字が混ざっていないことを確かめる。画面そのものは pnpm lang:check（scripts/lang-check.cjs）で調べる。
// 見分け方（文字の種類）と例外の一覧は、道具と同じもの（scripts/lang-rules.cjs・scripts/lang-allow.json）を使う。

import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { getArticle, validateArticles } from "../lib/articles";
import { CONTACT } from "../lib/contact-i18n";
import { ABOUT_ARTICLE, ARTICLE, articleOf, columnsOf, contactOf, ENGLISH_HINT, FOOTER, FOREIGN_LANGS, HEADER, HOME, homeOf, LANG_NAME, LANG_SWITCH, LANGS, LIST, pageTitle, PROGRAM_TEXT, STAGE_LABEL, SYSTEM, type Lang } from "../lib/i18n";
import { langTarget } from "../lib/lang-target";
import { blockTexts } from "../lib/markdown";
import { REQUEST_TEXT } from "../lib/request-i18n";
import { wardNameIn, WARDS } from "../lib/wards";

const rules = createRequire(import.meta.url)("../scripts/lang-rules.cjs") as {
  foreignIn: (text: string, lang: string, o?: { product?: boolean; article?: boolean }) => string[];
  langOfPath: (path: string) => string;
};

const CONTACT_ADDRESS = "info@tsugiraku.jp";
/** 表の中の文字をぜんぶ集める。関数（メールの件名・対応地域の文・運営の文）は、例の値で呼ぶ。{contact} は連絡先に置き換える */
function stringsIn(value: unknown, lang: Lang, key = ""): string[] {
  if (typeof value === "string") return [value.replaceAll("{contact}", CONTACT_ADDRESS)];
  if (typeof value === "function") {
    const f = value as (...a: unknown[]) => string;
    if (key === "subject") return [f(null, wardNameIn("13103", lang) ?? ""), f(null, "")];
    if (key === "coverageBody") return [f(23, CONTACT_ADDRESS)];
    if (key === "operatorBody") return [f(CONTACT_ADDRESS)];
    throw new Error(`文言の表に、呼び方の分からない関数があります: ${key}（tests/i18n.test.ts の stringsIn に足す）`);
  }
  if (Array.isArray(value)) return value.flatMap((v) => stringsIn(v, lang, key));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => stringsIn(v, lang, k));
  return [];
}
/** その言語の画面の文言（共通の表） */
const tablesOf = (lang: Lang): Record<string, unknown> => ({
  HEADER: HEADER[lang], FOOTER: FOOTER[lang], STAGE_LABEL: STAGE_LABEL[lang], LIST: LIST[lang], ARTICLE: ARTICLE[lang], PROGRAM_TEXT: PROGRAM_TEXT[lang], REQUEST_TEXT: REQUEST_TEXT[lang], SYSTEM: SYSTEM[lang],
  ...(lang === "ja" ? {} : { ENGLISH_HINT: ENGLISH_HINT[lang] ?? "", HOME: HOME[lang], CONTACT: CONTACT[lang], pageTitle: pageTitle(lang, LIST[lang].title) }),
});

describe("言語ボタン（これだけが英語）", () => {
  it("ボタンの名前は、どの言語のページでも英語の Language", () => {
    expect(LANG_SWITCH).toBe("Language");
  });
  it("中の言語の名前は、その言語の文字で書く", () => {
    for (const lang of LANGS) expect(rules.foreignIn(LANG_NAME[lang], lang), lang).toEqual([]);
    expect(rules.foreignIn(LANG_NAME.ja, "en").length).toBeGreaterThan(0);
  });
});

describe("画面の文言", () => {
  it.each(LANGS.map((l) => [l]))("%s の文言に、ほかの言語の文字と記号が混ざっていない", (lang) => {
    const found: string[] = [];
    for (const [name, table] of Object.entries(tablesOf(lang))) {
      for (const s of stringsIn(table, lang)) {
        const bad = rules.foreignIn(s, lang);
        if (bad.length) found.push(`${name}: ${bad.join(" ")} ← ${s.slice(0, 50)}`);
      }
    }
    expect(found).toEqual([]);
  });
  it("見分け方が働いている（混ざった文を、混ざっていると判定する）", () => {
    expect(rules.foreignIn("Ask the Tsugiraku team", "ja")).not.toEqual([]);
    expect(rules.foreignIn("English guide", "ja")).not.toEqual([]);
    expect(rules.foreignIn("Tsugirakuチームに相談する", "ja")).toEqual([]);
    expect(rules.foreignIn("Tsugiraku Navi", "ja")).toEqual([]);
    expect(rules.foreignIn("Amazonで見る", "ja")).toEqual([]);
    expect(rules.foreignIn("児童手当を申請する", "en")).not.toEqual([]);
    expect(rules.foreignIn("更详细的内容请看英文页面（English）。", "zh")).not.toEqual([]);
    expect(rules.foreignIn("分娩・住院", "zh")).not.toEqual([]);
    expect(rules.foreignIn("임신 초기（〜15주）", "ko")).not.toEqual([]);
    expect(rules.foreignIn("港区", "ru")).not.toEqual([]);
    // 外国語の記事の中の、日本語の正式な名前（かっこ書き）は、記事の本文でだけ通す
    expect(rules.foreignIn("the child allowance (児童手当)", "en", { article: true })).toEqual([]);
    expect(rules.foreignIn("the child allowance (児童手当)", "en")).not.toEqual([]);
  });
  it("外国語の文言は、5言語で同じ形にそろっている（上の部分・コンタクト）", () => {
    for (const lang of LANGS) for (const v of Object.values(HEADER[lang])) expect(v.trim().length, lang).toBeGreaterThan(0);
    for (const lang of FOREIGN_LANGS) {
      const t = CONTACT[lang];
      expect(Object.keys(t).sort(), lang).toEqual(Object.keys(CONTACT.en).sort());
      expect(t.subjects.length, lang).toBe(3);
      expect(t.faq.length, lang).toBe(3);
      for (const s of stringsIn({ ...t, subjects: t.subjects.map((x) => x.label) }, lang)) expect(s.trim().length, lang).toBeGreaterThan(0);
    }
  });
  it("題名の区切りは、その言語の記号（日本語と中国語は全角、ほかは半角）", () => {
    expect(pageTitle("ja", "コンタクト")).toBe("コンタクト｜Tsugiraku");
    expect(pageTitle("zh", "联系")).toBe("联系｜Tsugiraku");
    expect(pageTitle("en", "Contact")).toBe("Contact | Tsugiraku");
    expect(pageTitle("ko", "문의")).toBe("문의 | Tsugiraku");
  });
});

describe("外国語のページから、日本語のページへ黙って送らない", () => {
  it("「このサイトについて」は、その言語のコラムへ送る（4つの言語にある）", () => {
    for (const lang of FOREIGN_LANGS) expect(getArticle(ABOUT_ARTICLE, lang)?.lang, lang).toBe(lang);
  });
  it("コンタクトは、その言語のページがある", () => {
    expect(contactOf("ja")).toBe("/contact");
    expect(contactOf("ko")).toBe("/ko/contact");
    expect(existsSync("app/[lang]/contact/page.tsx")).toBe(true);
  });
  it("日本語だけのページ（区の一覧・記録と同意・規約・Navi）へのリンクには、その言語で「日本語」と書いてある", () => {
    const word: Record<Exclude<Lang, "ja">, string> = { en: "Japanese", zh: "日语", ko: "일본어", ru: "японском" };
    for (const lang of FOREIGN_LANGS) {
      for (const s of [FOOTER[lang].wards, FOOTER[lang].privacy, FOOTER[lang].draft, HOME[lang].navi, HOME[lang].terms, HOME[lang].policy, REQUEST_TEXT[lang].policy, ARTICLE[lang].navi]) expect(s, `${lang}: ${s}`).toContain(word[lang]);
    }
  });
  it("外国語の記事の中のリンクも同じ: 日本語だけのページへ送るリンクのある文には、その言語で「日本語」と書いてある", () => {
    const word: Record<Exclude<Lang, "ja">, RegExp> = { en: /Japanese/, zh: /日语|日文/, ko: /일본어/, ru: /японск/ };
    const found: string[] = [];
    for (const { slug, lang } of validateArticles()) {
      if (lang === "ja") continue;
      const a = getArticle(slug, lang);
      for (const text of a?.blocks.flatMap(blockTexts) ?? []) {
        for (const m of text.matchAll(/\[([^\]]+)\]\((\/[^)\s]*)\)/g)) {
          const href = m[2];
          // その言語のページ: /<lang>…、?lang=<lang> の付いたコラム
          const same = href === `/${lang}` || href.startsWith(`/${lang}/`) || new RegExp(`[?&]lang=${lang}(&|$)`).test(href);
          if (!same && !word[lang].test(text)) found.push(`${slug}/${lang}: ${m[0]}`);
        }
      }
    }
    expect(found).toEqual([]);
  });
});

describe("言語が変わるリンクは、ページを読み込み直す", () => {
  // コラムの一覧どうし（?lang= だけが違う）を <Link> で移ると、ブラウザのタブの題名が前の言語のまま残る（公開中のサイトで確認）
  it("言語ボタンの中と、英語のページへの案内は <a>（<Link> にしない）", () => {
    const header = readFileSync("components/SiteHeader.tsx", "utf8");
    // 説明のコメント（{/* … */}）は除いて見る
    const menu = header.slice(header.indexOf("{LANGS.map((l) => ("), header.indexOf("</ul>")).replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
    expect(menu).toContain("<a\n");
    expect(menu).not.toContain("<Link");
    for (const file of ["app/articles/page.tsx", "app/[lang]/page.tsx"]) {
      const src = readFileSync(file, "utf8");
      const line = src.split("\n").find((l) => l.includes("{ENGLISH_HINT[lang]}")) ?? "";
      expect(line, file).toContain("<a href=");
      expect(line, file).not.toContain("<Link");
    }
  });
});

describe("ページが見つからないとき・うまく表示できなかったとき", () => {
  // 用意しないと、Next.js の英語の文（This page could not be found.）が、日本語のページにも出る
  it("自前の画面があり、5言語の文言がそろっている", () => {
    expect(existsSync("app/not-found.tsx")).toBe(true);
    expect(existsSync("app/error.tsx")).toBe(true);
    for (const lang of LANGS) {
      expect(Object.keys(SYSTEM[lang]).sort(), lang).toEqual(Object.keys(SYSTEM.ja).sort());
      for (const v of Object.values(SYSTEM[lang])) expect(v.trim().length, lang).toBeGreaterThan(0);
    }
  });
});

describe("言語を変えたときの行き先（右上の言語ボタン）", () => {
  it("同じページの、その言語の版へ。無ければ、その言語のトップへ", () => {
    // トップ・Navi の画面・区のページ（日本語だけ）
    expect(langTarget("en", "/", "", null)).toBe(homeOf("en"));
    expect(langTarget("ja", "/zh", "", null)).toBe("/");
    expect(langTarget("ko", "/todo", "", null)).toBe("/ko");
    expect(langTarget("ru", "/tokyo/minato", "", null)).toBe("/ru");
    // コラムの一覧
    expect(langTarget("zh", "/articles", "lang=en", null)).toBe(columnsOf("zh"));
    // 記事: その言語の版があれば同じ記事、無ければ一覧
    expect(langTarget("en", "/articles/hospital-bag", "", ["ja", "en", "zh"])).toBe(articleOf("hospital-bag", "en"));
    expect(langTarget("ja", "/articles/hospital-bag", "lang=en", ["ja", "en"])).toBe("/articles/hospital-bag");
    expect(langTarget("ko", "/articles/baby-carrier-basics", "", ["ja"])).toBe(columnsOf("ko"));
    expect(langTarget("ko", "/articles/baby-carrier-basics", "", null)).toBe(columnsOf("ko"));
    // 相談: 手続きの id と区のコードを持っていく（形の合わないものは捨てる）
    expect(langTarget("en", "/request", "step=jp.s09&region=13103", null)).toBe("/en/request?step=jp.s09&region=13103");
    expect(langTarget("ja", "/en/request", "about=booking&region=13103", null)).toBe("/request?about=booking&region=13103");
    expect(langTarget("ru", "/request", "step=<script>&region=abc", null)).toBe("/ru/request");
    // コンタクト
    expect(langTarget("zh", "/contact", "", null)).toBe("/zh/contact");
    expect(langTarget("ja", "/ko/contact", "", null)).toBe("/contact");
  });
});

describe("区の名前（外国語の相談のメールに入れる）", () => {
  it("23区ぶん、4つの言語でそろっていて、その言語の文字で書いてある", () => {
    for (const lang of FOREIGN_LANGS) {
      const names = WARDS.map((w) => wardNameIn(w.code, lang));
      expect(names.every((n) => typeof n === "string" && n.length > 0), lang).toBe(true);
      expect(new Set(names).size, lang).toBe(WARDS.length);
      for (const n of names) expect(rules.foreignIn(n ?? "", lang).filter((b) => !b.startsWith("英字")), `${lang}: ${n}`).toEqual([]);
    }
    // 英語は、区のページの英字（slug）と同じつづり
    for (const w of WARDS) expect(wardNameIn(w.code, "en")?.toLowerCase(), w.name).toBe(w.slug);
    expect(wardNameIn("13103", "ja")).toBe("港区");
    expect(wardNameIn("13103", "ko")).toBe("미나토구");
    expect(wardNameIn("13112", "ru")).toBe("Сэтагая");
    expect(wardNameIn("13113", "zh")).toBe("涩谷区");
    expect(wardNameIn("99999", "en")).toBeNull();
  });
});

describe("記事（content/articles）", () => {
  it("どの言語の記事にも、ほかの言語の文字が混ざっていない（外国語の記事の、日本語の正式な名前のかっこ書きだけは通す）", () => {
    const found: string[] = [];
    for (const { slug, lang } of validateArticles()) {
      const a = getArticle(slug, lang);
      if (!a) continue;
      const texts = [a.title, a.description, ...a.sources.map((s) => s.label), ...a.blocks.flatMap(blockTexts)];
      for (const raw of texts) {
        // リンクの行き先（URL）は文字として数えない。リンクの文字は数える
        const text = raw.replace(/\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g, "]");
        const bad = rules.foreignIn(text, lang, { article: true });
        if (bad.length) found.push(`${slug}/${lang}: ${[...new Set(bad)].slice(0, 3).join(" ")} ← ${text.slice(0, 60)}`);
      }
    }
    expect(found).toEqual([]);
  });
});

describe("ページの言語は URL で決まる", () => {
  it("/en… はその言語、コラムは ?lang=、ほかは日本語", () => {
    expect(rules.langOfPath("/")).toBe("ja");
    expect(rules.langOfPath("/todo")).toBe("ja");
    expect(rules.langOfPath("/en")).toBe("en");
    expect(rules.langOfPath("/zh/request?step=jp.s09")).toBe("zh");
    expect(rules.langOfPath("/ko/contact")).toBe("ko");
    expect(rules.langOfPath("/articles?lang=ru")).toBe("ru");
    expect(rules.langOfPath("/articles/hospital-bag?lang=en")).toBe("en");
    expect(rules.langOfPath("/articles/hospital-bag")).toBe("ja");
    // 日本語だけのページに ?lang= を付けても、日本語のまま
    expect(rules.langOfPath("/tokyo/minato?lang=en")).toBe("ja");
  });
});
