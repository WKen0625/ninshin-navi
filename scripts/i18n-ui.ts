// 画面の文言（t("…")・tk("…")）を抜き出し、辞書（locales/ui/<言語>.json）とそろっているかを調べる。
//
//   pnpm i18n:ui keys       … 抜き出して locales/ui/_keys.json に書く（翻訳の元）
//   pnpm i18n:ui check      … 各言語の辞書に、足りない訳・差し込み（{name}）の食い違い・使われていない訳がないか
//   pnpm i18n:ui unwrapped  … t() で包んでいない日本語の文字列が残っていないか（コメント・正規表現は除く。目安）
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const DIRS = ["app", "components", "lib"];
const LANGS = ["en", "zh", "ko", "ru"];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return f === "api" && dir.endsWith("app") ? [] : files(p);
    return /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
}

/** 文字列の中身を取り出す（\" や \n をほどく） */
const unescape = (s: string, q: string) => (q === "`" ? s : JSON.parse(`"${s.replace(/\\'/g, "'").replace(/(?<!\\)"/g, '\\"')}"`));

export function extractKeys(src: string): string[] {
  const out: string[] = [];
  const re = /\b(?:t|tk)\(\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|`((?:\\.|[^`\\$])*)`)/g;
  for (const m of src.matchAll(re)) {
    const [, d, s1, b] = m;
    if (d != null) out.push(unescape(d, '"'));
    else if (s1 != null) out.push(unescape(s1, "'"));
    else if (b != null) out.push(b);
  }
  return out;
}

export function allKeys(): Map<string, string[]> {
  const keys = new Map<string, string[]>();
  for (const d of DIRS) for (const f of files(join(ROOT, d))) {
    for (const k of extractKeys(readFileSync(f, "utf8"))) {
      if (!/[ぁ-んァ-ヶ一-龥]/.test(k)) continue; // 日本語を含まない t("…") は訳さない
      keys.set(k, [...(keys.get(k) ?? []), relative(ROOT, f)]);
    }
  }
  return keys;
}

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
const richTags = (s: string) => [...s.matchAll(/<(\d+)>/g)].map((m) => m[1]).sort().join(",");

const cmd = /i18n-ui\.ts$/.test(process.argv[1] ?? "") ? process.argv[2] : null;
if (cmd === null) {
  // テストから読み込んだとき（extractKeys・allKeys だけを使う）
} else if (cmd === "keys") {
  const keys = allKeys();
  writeFileSync(join(ROOT, "locales", "ui", "_keys.json"), JSON.stringify([...keys.keys()].sort(), null, 1) + "\n");
  console.log(`文言 ${keys.size} 件を locales/ui/_keys.json に書きました`);
} else if (cmd === "check") {
  const keys = allKeys();
  let bad = 0;
  for (const lang of LANGS) {
    const p = join(ROOT, "locales", "ui", `${lang}.json`);
    const dict = existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as Record<string, string>) : {};
    const missing = [...keys.keys()].filter((k) => !dict[k]?.trim());
    const mismatch = [...keys.keys()].filter((k) => dict[k] && (placeholders(k) !== placeholders(dict[k]) || richTags(k) !== richTags(dict[k])));
    const stale = Object.keys(dict).filter((k) => !keys.has(k));
    console.log(`${lang}: 訳が無い ${missing.length}／差し込みが合わない ${mismatch.length}／使われていない ${stale.length}`);
    for (const k of missing.slice(0, 5)) console.log(`   訳が無い: ${k}`);
    for (const k of mismatch.slice(0, 5)) console.log(`   差し込みが合わない: ${k} → ${dict[k]}`);
    bad += missing.length + mismatch.length;
  }
  process.exit(bad ? 1 : 0);
} else if (cmd === "unwrapped") {
  let n = 0;
  for (const d of DIRS) for (const f of files(join(ROOT, d))) {
    const rel = relative(ROOT, f);
    const lines = readFileSync(f, "utf8").split("\n");
    lines.forEach((line, i) => {
      const code = line.replace(/\/\/.*$/, "").replace(/\{\/\*.*?\*\/\}/g, "").replace(/\/\*.*?\*\//g, "");
      if (/^\s*\*/.test(line) || !/[ぁ-んァ-ヶ一-龥]/.test(code)) return;
      // 包んだ文字列・正規表現を除いて、まだ日本語が残っているか
      const rest = code
        .replace(/\b(?:t|tk)\(\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)/g, "")
        .replace(/\/(?:\\.|[^/\n])+\/[gimsuy]*/g, "");
      if (/[ぁ-んァ-ヶ一-龥]/.test(rest)) {
        n++;
        if (process.argv.includes("--all") || n <= 300) console.log(`${rel}:${i + 1}: ${line.trim().slice(0, 120)}`);
      }
    });
  }
  console.log(`包んでいない日本語のある行: ${n}`);
} else {
  console.error("使い方: pnpm i18n:ui keys | check | unwrapped");
  process.exit(2);
}
