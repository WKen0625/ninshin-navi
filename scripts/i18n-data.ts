// 手続きデータ（data/）の翻訳の元を作る・確かめる（2026-12-10 運営者の決定「全言語を日本語ページと同じ内容に。全て翻訳して公開」）。
//
//   pnpm i18n:data extract   … data/ から、画面に出る文章の欄だけを抜き出して data/i18n/ja/ に書く（翻訳の元）
//   pnpm i18n:data check     … data/i18n/<lang>/ が、元とそろっているかを調べる（欄の欠け・数字の食い違い）
//
// 翻訳は data/i18n/<lang>/<同じ場所>.yaml。形は元と同じ:  <区分>: { <行の id>: { <欄>: 訳 } }
// 欄の名前の「.」は入れ子（apply_guide.documents.0.name）。画面は、元の日本語の欄を計算に使い、表示だけ訳に替える（lib/data-i18n.ts）。
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parse, stringify } from "yaml";
import { DATA_FIELDS, extractRow, numbersOf, TR_LANGS } from "../lib/data-i18n-core";

const DATA = join(process.cwd(), "data");
const OUT = join(DATA, "i18n");

/** 翻訳の元になるファイル（data/ からの相対パス） */
function sourceFiles(): string[] {
  const out = ["national.yaml", "prefectures/13.yaml", "surveys.yaml"];
  for (const dir of ["municipalities", "facilities"]) for (const f of readdirSync(join(DATA, dir)).filter((x) => x.endsWith(".yaml")).sort()) out.push(`${dir}/${f}`);
  return out;
}

type Extracted = Record<string, Record<string, Record<string, string>>>;

function extractFile(rel: string): Extracted {
  const doc = parse(readFileSync(join(DATA, rel), "utf8")) as Record<string, unknown>;
  const out: Extracted = {};
  if (rel === "surveys.yaml") {
    const surveys = (doc.surveys ?? []) as Record<string, unknown>[];
    out.surveys = {};
    for (const s of surveys) {
      const row: Record<string, string> = {};
      if (typeof s.title === "string") row.title = s.title;
      if (typeof s.reward_text === "string") row.reward_text = s.reward_text;
      for (const [i, f] of ((s.fields ?? []) as Record<string, unknown>[]).entries()) {
        if (typeof f.label === "string") row[`fields.${i}.label`] = f.label;
        if (typeof f.option_suffix === "string") row[`fields.${i}.option_suffix`] = f.option_suffix;
        for (const [j, o] of ((f.options ?? []) as unknown[]).entries()) if (o && typeof o === "object" && typeof (o as { label?: unknown }).label === "string") row[`fields.${i}.options.${j}.label`] = (o as { label: string }).label;
      }
      out.surveys[String(s.id)] = row;
    }
    return out;
  }
  if (doc.region && typeof doc.region === "object") {
    const r = doc.region as { code: string; name: string };
    out.region = { [r.code]: { name: r.name } };
  }
  for (const section of Object.keys(DATA_FIELDS) as (keyof typeof DATA_FIELDS)[]) {
    const rows = doc[section];
    if (!Array.isArray(rows)) continue;
    const m: Record<string, Record<string, string>> = {};
    for (const row of rows as Record<string, unknown>[]) {
      const e = extractRow(section, row);
      if (Object.keys(e).length) m[String(row.id)] = e;
    }
    if (Object.keys(m).length) out[section] = m;
  }
  return out;
}

/** 駅の名前と路線の名前（病院の画面の「最寄り駅の目安」） */
function extractStations(): Extracted {
  const s = JSON.parse(readFileSync(join(DATA, "reference", "stations-13.json"), "utf8")) as { stations: [string, string, number, number][] };
  const names: Record<string, string> = {};
  const lines: Record<string, string> = {};
  for (const [name, line] of s.stations) { names[name] = name; lines[line] = line; }
  return { stations: { names, lines } } as unknown as Extracted;
}

const cmd = process.argv[2];
if (cmd === "extract") {
  for (const rel of sourceFiles()) {
    const path = join(OUT, "ja", rel);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `# 翻訳の元（pnpm i18n:data extract が data/${rel} から作る。手で直さない）\n${stringify(extractFile(rel), { lineWidth: 0 })}`);
  }
  mkdirSync(join(OUT, "ja", "reference"), { recursive: true });
  writeFileSync(join(OUT, "ja", "reference", "stations.yaml"), `# 翻訳の元（駅と路線の名前。キーが日本語の名前、値も日本語。訳は値だけを替える）\n${stringify(extractStations(), { lineWidth: 0 })}`);
  console.log("書きました:", sourceFiles().length + 1, "ファイル");
} else if (cmd === "check") {
  // pnpm i18n:data check [言語] [ファイル…]  例: pnpm i18n:data check en municipalities/13103.yaml
  const onlyLang = process.argv[3];
  const onlyFiles = process.argv.slice(4);
  const files = onlyFiles.length ? onlyFiles : [...sourceFiles(), "reference/stations.yaml"];
  let problems = 0;
  for (const lang of TR_LANGS.filter((l) => !onlyLang || l === onlyLang)) {
    let missing = 0, numberIssues = 0, absent = 0;
    for (const rel of files) {
      const src = parse(readFileSync(join(OUT, "ja", rel), "utf8")) as Extracted;
      const p = join(OUT, lang, rel);
      if (!existsSync(p)) { absent++; continue; }
      let tr: Extracted;
      try { tr = (parse(readFileSync(p, "utf8")) ?? {}) as Extracted; } catch (e) { problems++; console.log(`  [${lang}] YAML として読めない: ${rel}: ${String(e).slice(0, 200)}`); continue; }
      // 日本語の文字（かな）が残っていないか。中国語は漢字を使うので、かなだけを見る。ほかの言語は漢字も
      const cjk = lang === "zh" ? /[\u3040-\u30ff]/ : /[\u3040-\u30ff\u3400-\u9fff]/;
      for (const [section, rows] of Object.entries(src)) for (const [id, fields] of Object.entries(rows)) for (const [k, ja] of Object.entries(fields)) {
        const t = tr[section]?.[id]?.[k];
        if (typeof t !== "string" || !t.trim()) { missing++; if (onlyLang || missing <= 5) console.log(`  [${lang}] 訳が無い: ${rel} ${section}.${id}.${k}`); continue; }
        if (cjk.test(t)) { numberIssues++; console.log(`  [${lang}] 日本語の文字が残っている: ${rel} ${section}.${id}.${k}: ${t.slice(0, 60)}`); }
        const lost = numbersOf(ja).filter((n) => !numbersOf(t).some((x) => x.includes(n)));
        if (lost.length) { numberIssues++; if (onlyLang || numberIssues <= 8) console.log(`  [${lang}] 数字が合わない ${lost.join(",")}: ${rel} ${section}.${id}.${k}`); }
      }
    }
    console.log(`${lang}: ファイルが無い ${absent}／訳が無い欄 ${missing}／数字が合わない欄 ${numberIssues}`);
    problems += absent + missing + numberIssues;
  }
  process.exit(problems ? 1 : 0);
} else {
  console.error("使い方: pnpm i18n:data extract | check");
  process.exit(2);
}
