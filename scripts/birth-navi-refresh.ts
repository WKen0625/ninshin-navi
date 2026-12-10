// 分娩施設の費用と無痛分娩の欄を、出産なび（厚生労働省）の最新の値で確かめ直す（2026-12-10）。
//   pnpm tsx scripts/birth-navi-refresh.ts [--write] [市区町村コード…]
// - data/facilities/<コード>.yaml の施設を、birth_navi_url の施設番号で出産なびと突き合わせる。
// - 費用（costs）: 出産なびの値で1件に置き換え、verified_at を今日にする（値が同じでも、今日確かめたので今日）。
// - 無痛分娩（has_epidural・epidural_24h）: YAML が空（null）のときだけ出産なびの値で埋める。値が違うときは、施設のサイトで確かめた値が
//   あるかもしれないので書き換えず、一覧に出す（人が見る）。
// - 施設の行の verified_at は、出典（source_url）が出産なびで、名前と住所が出産なびと同じなら今日にする。
// --write を付けないと、変わる所を出すだけ。取り方は docs/research/birth-navi-api.md。
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isMap, isSeq, parseDocument, YAMLMap, YAMLSeq } from "yaml";

const TODAY = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
const write = process.argv.includes("--write");
const only = process.argv.slice(2).filter((a) => /^\d{5}$/.test(a));
const dir = join(process.cwd(), "data", "facilities");
const files = readdirSync(dir).filter((f) => f.endsWith(".yaml") && (!only.length || only.includes(f.slice(0, 5))));

type Api = { id: number; url: string; name: string; address: string; has_epidural: boolean | null; epidural_24h: boolean | null; costs: Record<string, unknown> | null };
const norm = (s: string) => s.normalize("NFKC").replace(/\s+/g, "");
const review: string[] = [];
let changedFiles = 0;

for (const f of files) {
  const code = f.slice(0, 5);
  const api = JSON.parse(execFileSync("npx", ["tsx", "scripts/birth-navi.ts", code, "--json"], { encoding: "utf8", maxBuffer: 20e6 })) as Api[];
  const byId = new Map(api.map((a) => [String(a.id), a]));
  const path = join(dir, f);
  const doc = parseDocument(readFileSync(path, "utf8"));
  const list = doc.get("facilities") as YAMLSeq | undefined;
  if (!isSeq(list)) continue;
  let n = 0;
  for (const item of list.items) {
    if (!isMap(item)) continue;
    const m = item as YAMLMap;
    const url = String(m.get("birth_navi_url") ?? "");
    const id = /facilities\/(\d+)/.exec(url)?.[1];
    const a = id ? byId.get(id) : undefined;
    const name = String(m.get("name"));
    if (!a) { review.push(`${code} ${name}: 出産なびで見つからない（${url || "birth_navi_url なし"}）`); continue; }
    // 費用
    if (a.costs) {
      const cost = { ...a.costs, source_url: a.url, verified_at: TODAY };
      m.set("costs", doc.createNode([cost]));
      n++;
    }
    // 無痛分娩
    for (const k of ["has_epidural", "epidural_24h"] as const) {
      const cur = m.get(k);
      const next = a[k];
      if ((cur == null) && next != null) { m.set(k, next); n++; }
      else if (cur != null && next != null && cur !== next) review.push(`${code} ${name}: ${k} は YAML ${cur}／出産なび ${next}（施設のサイトで確かめて）`);
    }
    // 行の確認日
    if (String(m.get("source_url") ?? "").includes("birth-navi.mhlw.go.jp") && norm(name) === norm(a.name) && norm(String(m.get("address") ?? "")) === norm(a.address)) {
      m.set("verified_at", TODAY);
    } else if (norm(name) !== norm(a.name)) review.push(`${code} ${name}: 名前が出産なびと違う（${a.name}）`);
  }
  console.log(`${f}: 施設 ${list.items.length}／出産なび ${api.length}／更新 ${n}`);
  if (write) { writeFileSync(path, doc.toString({ lineWidth: 0 })); changedFiles++; }
}
console.log(`\n人が見る所（${review.length}）:`);
for (const r of review) console.log("  " + r);
if (!write) console.log("\n（--write を付けると書き込みます）");
