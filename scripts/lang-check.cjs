// ページの中に、ほかの言語が混ざっていないかを機械的に調べる（2026-12-07。運営者の指摘
// 「日本語のページに英語のボタンが出ている。各言語で、言語を変えるボタン（これだけは英語）以外は、すべて同じ言語に」から）。
//
//   node scripts/lang-check.cjs <調べる先> [--only=/articles] [--lang=ja,en] [--tokens]
//   例: pnpm lang:check http://localhost:3100
//       pnpm lang:check https://www.tsugiraku.jp --lang=zh
//
// 決まり（CLAUDE.md §6）: 1ページ＝1言語。ページの言語は URL で決まり、ブラウザの言語では変わらない。
//   例外は ①右上の言語ボタン（"Language"。英語）と、その中の言語の名前 ②ブランド名・固有名詞（下の ALLOW）
//   ③外国語の記事の中の、日本語の正式な名前（窓口や用紙で探すための名前。下の OFFICIAL_JA）だけ。
// 調べ方: ブラウザの言語を、ページの言語と「わざと違うもの」にして開く（日本語のページは英語のブラウザ、外国語のページは日本語のブラウザ）。
//   ブラウザの言語で文言を変える部品があれば、ここで見つかる。開閉 <details> はすべて開いてから調べる。
//   見えている文字・読み上げ用の文字（aria-label・alt・title・placeholder）・ページの題名と説明を調べる。
// 調べるページ: サイトマップの全ページ＋相談の受付（5言語）＋外国語のコンタクト＋入力が要る画面（4つの家族の状況）。
// 入力は端末の中（localStorage）に入れるだけで、サーバーには何も送らない。
const { chromium } = require("playwright");

const { LANGS, FOREIGN, foreignIn, langOfPath, strip, LATIN_WORD } = require("./lang-rules.cjs");

const STATES = {
  "港区・妊娠中": { region_code: "13103", region_name: "港区", due_offset_days: 140, preferences: { epidural: "undecided", distance: "30min" }, held_documents: [], progress: [] },
  "世田谷区・国民年金・手続きが進んだ人": {
    region_code: "13112", region_name: "世田谷区", due_offset_days: 140, preferences: { epidural: "no", distance: "30min", insurance: "national", work: "self_employed", children: 1 },
    held_documents: [{ document_id: "setagaya.hoken_bag", held_at: "2026-10-01" }],
    progress: ["jp.s01", "tokyo.s01", "jp.s02", "setagaya.s03", "setagaya.s03b", "jp.s04", "setagaya.s05"].map((step_id) => ({ step_id, status: "done", at: "2026-11-01" })),
  },
  "世田谷区・流産や死産のあと": { region_code: "13112", region_name: "世田谷区", due_offset_days: 140, born_offset_days: -7, loss: true, preferences: { epidural: "undecided", distance: "30min", insurance: "employer", work: "employee", children: 1 }, held_documents: [], progress: [] },
  "新宿区・出産後": { region_code: "13104", region_name: "新宿区", due_offset_days: -20, born_offset_days: -12, preferences: { epidural: "no", distance: "30min", insurance: "employer", work: "employee", children: 2 }, held_documents: [], progress: [] },
};
const APP_PATHS = ["/todo", "/hospitals", "/money", "/subsidies", "/print", "/share", "/junbi", "/navi", "/request", "/privacy", "/notify"];
// サイトマップに無いページ（検索に出していない相談の受付・コンタクト）
const EXTRA_PATHS = ["/request?step=jp.s09&region=13103", "/contact", "/about", "/terms", "/policy", ...FOREIGN.flatMap((l) => [`/${l}/request`, `/${l}/request?step=jp.s09&region=13103`, `/${l}/request?about=booking&region=13103`, `/${l}/contact`])];
// わざと無いページを開く（「ページが見つかりません」が、その言語で出るか）。404 が正しい
const MISSING_PATHS = ["/this-page-does-not-exist", "/articles/this-article-does-not-exist", ...FOREIGN.flatMap((l) => [`/${l}/this-page-does-not-exist`, `/articles/this-article-does-not-exist?lang=${l}`])];
const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
const stateOf = (s) => ({
  region_code: s.region_code, region_name: s.region_name, due_date: day(s.due_offset_days), due_date_basis: "known", confirmation_date: day(s.due_offset_days - 230),
  birth_date: s.born_offset_days != null ? day(s.born_offset_days) : null, ...(s.loss ? { loss: true } : {}), preferences: s.preferences, held_documents: s.held_documents, progress: s.progress,
  consent_survey: false, consent_sensitive: false, surveys_closed: s.progress.map((p) => p.step_id), stuck: [],
});

/** ページの中の文字を集める（ブラウザの中で動く）。言語ボタン（data-lang-switch）の中は集めない */
async function collect() {
  document.querySelectorAll("details").forEach((d) => { if (!d.closest("[data-lang-switch]")) d.open = true; });
  await new Promise((r) => setTimeout(r, 150));
  const out = [];
  const where = (el) => {
    const chain = [];
    for (let x = el, i = 0; x && x !== document.body && i < 3; x = x.parentElement, i++) chain.push(`${x.tagName.toLowerCase()}${x.className && typeof x.className === "string" ? `.${x.className.split(" ").slice(0, 2).join(".")}` : ""}`);
    return chain.join(" < ");
  };
  const skip = (el) => !el || el.closest("[data-lang-switch], script, style, noscript, template");
  // 商品の名前（商品ボックス・商品の並び・A8 の広告素材）と、施設の名前の一覧（data-names。「One and Only」のような英字の名前がある）は、表記のまま出す
  const isProduct = (el) => Boolean(el.closest("[data-offer], [data-names], .a8-banner, .a8-text"));
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (skip(el)) continue;
    const text = (n.nodeValue || "").replace(/\s+/g, " ").trim();
    if (!text) continue;
    out.push({ kind: "文字", text, where: where(el), product: isProduct(el), article: Boolean(el.closest("article")) });
  }
  for (const el of document.querySelectorAll("[aria-label], [title], [alt], [placeholder]")) {
    if (skip(el)) continue;
    for (const attr of ["aria-label", "title", "alt", "placeholder"]) {
      const text = (el.getAttribute(attr) || "").trim();
      if (text) out.push({ kind: attr, text, where: where(el), product: isProduct(el), article: Boolean(el.closest("article")) });
    }
  }
  const inArticle = Boolean(document.querySelector("article[data-langs]"));
  out.push({ kind: "題名", text: document.title, where: "title", product: false, article: inArticle });
  const d = document.querySelector('meta[name="description"]');
  if (d) out.push({ kind: "説明", text: d.getAttribute("content") || "", where: "meta description", product: false, article: inArticle });
  return { texts: out, htmlLang: document.documentElement.lang };
}

(async () => {
  const args = process.argv.slice(2);
  const base = (args.find((a) => /^https?:\/\//.test(a)) || "").replace(/\/$/, "");
  if (!base) { console.error("調べる先を書いてください。例: node scripts/lang-check.cjs http://localhost:3100"); process.exit(2); }
  const opt = (name, fallback) => (args.find((a) => a.startsWith(`--${name}=`)) || "").split("=")[1] || fallback;
  const only = opt("only", "");
  const langs = opt("lang", LANGS.join(",")).split(",");
  const showTokens = args.includes("--tokens");

  const xml = await (await fetch(`${base}/sitemap.xml`)).text();
  let publicPaths = [...new Set([...[...xml.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => (m[1] || "/").replaceAll("&amp;", "&")), ...EXTRA_PATHS])];
  publicPaths.push(...MISSING_PATHS);
  if (only) publicPaths = publicPaths.filter((p) => p.startsWith(only));
  const appPaths = only ? APP_PATHS.filter((p) => p.startsWith(only)) : APP_PATHS;
  const jobs = [
    ...publicPaths.map((path) => ({ path, label: "", lang: langOfPath(path) })),
    ...Object.keys(STATES).flatMap((label) => appPaths.map((path) => ({ path, label, lang: "ja" }))),
  ].filter((j) => langs.includes(j.lang));

  const browser = await chromium.launch();
  let pages = 0, mixed = 0, notOk = 0, skipped = 0;
  const tokens = new Map();
  for (const lang of LANGS) {
    for (const [label, state] of [["", STATES["港区・妊娠中"]], ...Object.entries(STATES)]) {
      const mine = jobs.filter((j) => j.lang === lang && j.label === label);
      if (!mine.length) continue;
      // ブラウザの言語は、ページの言語とわざと違うものにする
      const locale = lang === "ja" ? "en-US" : "ja-JP";
      const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, locale });
      await ctx.addInitScript((s) => { try { localStorage.setItem("ninshin-navi:v1", JSON.stringify(s)); } catch {} }, stateOf(state));
      const page = await ctx.newPage();
      for (const job of mine) {
        const res = await page.goto(base + job.path, { waitUntil: "networkidle" }).catch(() => null);
        await page.waitForTimeout(350);
        // 外国語のコンタクトなど、まだ無いページ（404）は「無い」と知らせるだけ
        if (res && res.status() === 404 && EXTRA_PATHS.includes(job.path)) { skipped++; console.log(`まだ無い（404） ${job.path}`); continue; }
        const missing = MISSING_PATHS.includes(job.path);
        if (!res || res.status() !== (missing ? 404 : 200)) { notOk++; console.log(`${missing ? "404 のはずが" : "開けない"}（${res ? res.status() : "応答なし"}） ${job.path}`); continue; }
        pages++;
        const r = await page.evaluate(collect);
        const lines = [];
        if (r.htmlLang !== lang) lines.push(`  [html lang] ${r.htmlLang}（${lang} のはず）`);
        for (const item of r.texts) {
          const bad = foreignIn(item.text, lang, item);
          if (showTokens && lang !== "en") for (const w of strip(item.text).match(LATIN_WORD) || []) tokens.set(`${lang}:${w}`, (tokens.get(`${lang}:${w}`) || 0) + 1);
          if (bad.length) lines.push(`  [${item.kind}] ${[...new Set(bad)].slice(0, 4).join(" ")} ← 「${item.text.slice(0, 70)}」 ${item.where}`);
        }
        const uniq = [...new Set(lines)];
        if (uniq.length) {
          mixed++;
          console.log(`\n${job.path}（${lang}${job.label ? `・${job.label}` : ""}）`);
          for (const l of uniq.slice(0, 12)) console.log(l);
          if (uniq.length > 12) console.log(`  …ほか ${uniq.length - 12} 件`);
        }
      }
      await ctx.close();
    }
  }
  await browser.close();
  if (showTokens) {
    console.log("\n出てきた英字（言語:単語 回数）");
    for (const [k, v] of [...tokens].sort((a, b) => b[1] - a[1])) console.log(`  ${k} ${v}`);
  }
  console.log(`\n調べたページ ${pages}: ほかの言語が混ざっているページ ${mixed}／開けない ${notOk}／まだ無い ${skipped}`);
  process.exit(mixed || notOk ? 1 : 0);
})();
