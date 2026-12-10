import "server-only";
// 画面の文言の辞書を読む（サーバー専用）。locales/ui/<言語>.json。
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Lang } from "./i18n";
import { translate, type Dict, type T } from "./ui-i18n";

const cache = new Map<Lang, Dict>();

export function loadDict(lang: Lang): Dict {
  if (lang === "ja") return {};
  const hit = cache.get(lang);
  if (hit && process.env.NODE_ENV === "production") return hit;
  const path = join(process.cwd(), "locales", "ui", `${lang}.json`);
  const dict = existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as Dict) : {};
  cache.set(lang, dict);
  return dict;
}

/** サーバーの部品・ページで使う t（言語を決めて作る） */
export function getT(lang: Lang): T {
  const dict = loadDict(lang);
  return (ja, vars) => translate(dict, ja, vars);
}
