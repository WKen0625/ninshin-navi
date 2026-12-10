import "server-only";
// 制度データに訳を添える（サーバー専用）。訳は data/i18n/<言語>/…yaml（scripts/i18n-data.ts、決まりは lib/data-i18n-core.ts）。
// 行は日本語のまま返し、`tr` に訳を添える（計算は日本語の欄、表示は tx()）。
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import type { Lang } from "./i18n";

type TrMap = Map<string, Map<string, Record<string, string>>>;
const cache = new Map<Lang, TrMap>();

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : f.endsWith(".yaml") ? [p] : [];
  });
}

/** その言語の訳を、区分 → 行の id → 欄 の形で読む */
export function loadTr(lang: Lang): TrMap {
  const hit = cache.get(lang);
  if (hit && process.env.NODE_ENV === "production") return hit;
  const map: TrMap = new Map();
  if (lang !== "ja") {
    for (const file of walk(join(process.cwd(), "data", "i18n", lang))) {
      const doc = (parse(readFileSync(file, "utf8")) ?? {}) as Record<string, Record<string, Record<string, string>>>;
      for (const [section, rows] of Object.entries(doc)) {
        if (!rows || typeof rows !== "object") continue;
        const m = map.get(section) ?? new Map<string, Record<string, string>>();
        for (const [id, fields] of Object.entries(rows)) if (fields && typeof fields === "object") m.set(id, { ...(m.get(id) ?? {}), ...fields });
        map.set(section, m);
      }
    }
  }
  cache.set(lang, map);
  return map;
}

/** 行に訳を添える（id で引く。region は code で引く） */
export function attach<T extends object>(rows: T[], section: string, lang: Lang, key: (r: T) => string = (r) => String((r as { id?: unknown }).id)): (T & { tr?: Record<string, string> })[] {
  if (lang === "ja") return rows;
  const m = loadTr(lang).get(section);
  if (!m) return rows;
  return rows.map((r) => {
    const tr = m.get(key(r));
    return tr ? { ...r, tr } : r;
  });
}

/** 駅と路線の名前を、その言語に（駅の表は名前を画面に出すだけなので、置き換える） */
export function stationName(lang: Lang, name: string, kind: "names" | "lines"): string {
  if (lang === "ja") return name;
  return loadTr(lang).get("stations")?.get(kind)?.[name] ?? name;
}

type Rules = { regions: { code: string }[]; documents: { id: string }[]; steps: { id: string }[]; contacts: { id: string }[] };
/** 「今週やること」などの制度データに訳を添える */
export function localizeRules<R extends Rules>(r: R, lang: Lang): R {
  if (lang === "ja") return r;
  return { ...r, regions: attach(r.regions, "region", lang, (x) => x.code), documents: attach(r.documents, "documents", lang), steps: attach(r.steps, "steps", lang), contacts: attach(r.contacts, "contacts", lang) };
}
/** 「お金」の助成と施設に訳を添える */
export function localizeMoney<M extends { subsidies: { id: string }[]; facilities: { id: string }[] }>(m: M, lang: Lang): M {
  if (lang === "ja") return m;
  return { ...m, subsidies: attach(m.subsidies, "subsidies", lang), facilities: attach(m.facilities, "facilities", lang) };
}
/** 「病院と締切」の施設に訳を添える */
export function localizeHospitals<H extends { facilities: { id: string }[] }>(h: H, lang: Lang): H {
  if (lang === "ja") return h;
  return { ...h, facilities: attach(h.facilities, "facilities", lang) };
}
/** 公開ページ用の、すべての地域のデータに訳を添える */
export function localizeAll<A extends Rules & { subsidies: { id: string }[]; facilities: { id: string }[] }>(a: A, lang: Lang): A {
  if (lang === "ja") return a;
  return { ...localizeRules(a, lang), subsidies: attach(a.subsidies, "subsidies", lang), facilities: attach(a.facilities, "facilities", lang) };
}
