// 画面の崩れを、スマホの幅で機械的に調べる（2026-12-07。運営者の指摘「文章が縦長になってはいけない」から）。
//
//   node scripts/layout-check.cjs <調べる先> [--width=375] [--only=/articles] [--limit=50]
//   例: pnpm layout:check http://localhost:3100            （開発サーバー）
//       pnpm layout:check https://www.tsugiraku.jp --width=320
//
// 調べること（開閉 <details> はすべて開いてから測る。閉じた中の崩れを見落とさないため）:
//   1. ページが横にはみ出していないか（中身の幅 > 調べる幅。スマホの表示は、はみ出すと画面のほうを広げて見せるので、調べる幅と比べる）
//   2. 文章が細い列に押し込まれていないか（1行に7文字ぶん未満の幅で、3行以上に折れている文章 ＝「細い」。失敗にする）
//      11文字ぶん未満で6行以上は「やや細い」（知らせるだけ。とても長い題名など）
// 調べるページ: サイトマップの全ページ＋入力が要る画面（4つの家族の状況で。流産・死産のあとを含む）。
// 入力は端末の中（localStorage）に入れるだけで、サーバーには何も送らない。
const { chromium } = require("playwright");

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
const APP_PATHS = ["/todo", "/hospitals", "/money", "/subsidies", "/print", "/share", "/junbi", "/navi", "/request"];
// サイトマップに無い公開ページ（検索に出していない相談の受付。5言語）
const EXTRA_PATHS = ["/request?step=jp.s09&region=13103", "/en/request?step=jp.s09&region=13103", "/zh/request", "/ko/request", "/ru/request"];
const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
const stateOf = (s) => ({
  region_code: s.region_code, region_name: s.region_name, due_date: day(s.due_offset_days), due_date_basis: "known", confirmation_date: day(s.due_offset_days - 230),
  birth_date: s.born_offset_days != null ? day(s.born_offset_days) : null, ...(s.loss ? { loss: true } : {}), preferences: s.preferences, held_documents: s.held_documents, progress: s.progress,
  consent_survey: false, consent_sensitive: false, surveys_closed: s.progress.map((p) => p.step_id), stuck: [],
});

/** ページの中で測る（ブラウザの中で動く）。width = 調べる幅（--width） */
async function measure(width) {
  document.querySelectorAll("main details").forEach((d) => (d.open = true));
  await new Promise((r) => setTimeout(r, 150));
  const inline = (el) => { const d = getComputedStyle(el).display; return d.startsWith("inline") || d === "contents"; };
  const found = [];
  for (const el of document.querySelectorAll("main *")) {
    if (inline(el)) continue;
    const kids = [...el.childNodes];
    if (!kids.length || !kids.every((k) => k.nodeType === 3 || (k.nodeType === 1 && (inline(k) || k.tagName === "BR")))) continue;
    // 読み上げ専用の文字（sr-only）は見えないので数えない
    const clone = el.cloneNode(true);
    clone.querySelectorAll(".sr-only").forEach((n) => n.remove());
    const text = (clone.textContent || "").replace(/\s+/g, "");
    if (text.length < 12) continue;
    const cs = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    if (rect.height === 0 || cs.visibility === "hidden") continue;
    const size = parseFloat(cs.fontSize);
    const width = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const lineHeight = cs.lineHeight === "normal" ? size * 1.6 : parseFloat(cs.lineHeight);
    const lines = Math.round((rect.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) / lineHeight);
    const tier = width / size < 7 && lines >= 3 ? "細い" : width / size < 11 && lines >= 6 ? "やや細い" : null;
    if (!tier) continue;
    const chain = [];
    for (let x = el, i = 0; x && i < 3; x = x.parentElement, i++) chain.push(`${x.tagName.toLowerCase()}.${String(x.className).split(" ").slice(0, 2).join(".")}`);
    found.push({ tier, text: `${Math.round((width / size) * 10) / 10}文字ぶん×${lines}行 「${text.slice(0, 20)}」 ${chain.join(" < ")}` });
  }
  // はみ出し: 中身の幅が、調べる幅より広い。スマホの表示では、はみ出すと画面のほうが広がって（全体を縮めて）見せるので、
  // window.innerWidth も一緒に広がる。innerWidth と比べると見落とすので、調べる幅と比べる（2026-12-07 に見落としを見つけた）
  const actual = Math.max(document.documentElement.scrollWidth, window.innerWidth);
  // どこがはみ出しているか。①部品（右端が調べる幅を越えている、いちばん内側の部品）②無ければ文字（長いURLなど、切れない文字列）。
  // 画面に固定した帯（下のタブ）の中は数えない（はみ出すと画面が広がり、帯も一緒に広がるだけなので）
  let who = "";
  if (actual > width + 1) {
    const inFixed = (el) => { for (let x = el; x && x !== document.body; x = x.parentElement) if (getComputedStyle(x).position === "fixed") return true; return false; };
    const name = (el) => { const chain = []; for (let x = el, i = 0; x && x !== document.body && i < 3; x = x.parentElement, i++) chain.push(`${x.tagName.toLowerCase()}.${String(x.className.baseVal ?? x.className).split(" ").slice(0, 2).join(".")}`); return chain.join(" < "); };
    const over = [...document.querySelectorAll("body *")].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right > width + 1 && !inFixed(el); });
    const leaf = over.find((el) => ![...el.children].some((c) => over.includes(c)));
    if (leaf) who = `部品 ${name(leaf)}`;
    else {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (!n.nodeValue.trim() || inFixed(n.parentElement)) continue;
        const range = document.createRange(); range.selectNodeContents(n);
        if (Math.max(0, ...[...range.getClientRects()].map((x) => x.right)) > width + 1) { who = `文字「${n.nodeValue.trim().slice(0, 30)}…」 ${name(n.parentElement)}`; break; }
      }
    }
  }
  return { overflow: actual > width + 1 ? actual : 0, who, found };
}

(async () => {
  const args = process.argv.slice(2);
  const base = (args.find((a) => /^https?:\/\//.test(a)) || "").replace(/\/$/, "");
  if (!base) { console.error("調べる先を書いてください。例: node scripts/layout-check.cjs http://localhost:3100"); process.exit(2); }
  const opt = (name, fallback) => (args.find((a) => a.startsWith(`--${name}=`)) || "").split("=")[1] || fallback;
  const width = Number(opt("width", "375"));
  const only = opt("only", "");
  const limit = Number(opt("limit", "0"));

  const xml = await (await fetch(`${base}/sitemap.xml`)).text();
  let publicPaths = [...xml.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => (m[1] || "/").replaceAll("&amp;", "&"));
  publicPaths.push(...EXTRA_PATHS);
  if (only) publicPaths = publicPaths.filter((p) => p.startsWith(only));
  if (limit) publicPaths = publicPaths.slice(0, limit);
  const appPaths = only ? APP_PATHS.filter((p) => p.startsWith(only)) : APP_PATHS;
  const jobs = [
    ...publicPaths.map((path) => ({ path, label: "", state: STATES["港区・妊娠中"] })),
    ...Object.entries(STATES).flatMap(([label, state]) => appPaths.map((path) => ({ path, label, state }))),
  ];

  const browser = await chromium.launch();
  let pages = 0, strict = 0, mild = 0, overflow = 0, notOk = 0;
  for (const [label, state] of [["", STATES["港区・妊娠中"]], ...Object.entries(STATES)]) {
    const mine = jobs.filter((j) => j.label === label);
    if (!mine.length) continue;
    const ctx = await browser.newContext({ viewport: { width, height: 812 }, isMobile: true, hasTouch: true, locale: "ja-JP" });
    await ctx.addInitScript((s) => { try { localStorage.setItem("ninshin-navi:v1", JSON.stringify(s)); } catch {} }, stateOf(state));
    const page = await ctx.newPage();
    for (const job of mine) {
      const res = await page.goto(base + job.path, { waitUntil: "networkidle" }).catch(() => null);
      await page.waitForTimeout(350);
      if (!res || res.status() !== 200) { notOk++; console.log(`開けない（${res ? res.status() : "応答なし"}） ${job.path}`); continue; }
      pages++;
      const r = await page.evaluate(measure, width);
      const lines = [...new Set(r.found.map((f) => `  [${f.tier}] ${f.text}`))];
      strict += r.found.filter((f) => f.tier === "細い").length;
      mild += r.found.filter((f) => f.tier === "やや細い").length;
      if (r.overflow) overflow++;
      if (r.overflow || lines.length) {
        console.log(`\n${job.path}${job.label ? `（${job.label}）` : ""}`);
        if (r.overflow) console.log(`  [はみ出し] ページの幅が ${r.overflow}px（画面は ${width}px） ${r.who}`);
        for (const l of lines.slice(0, 8)) console.log(l);
      }
    }
    await ctx.close();
  }
  await browser.close();
  console.log(`\n調べたページ ${pages}（幅 ${width}px）: はみ出し ${overflow}／細い ${strict}／やや細い ${mild}／開けない ${notOk}`);
  process.exit(overflow || strict || notOk ? 1 : 0);
})();
