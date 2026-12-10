// 手続きデータの翻訳の決まり（画面に出る文章の欄と、数字の照合）。サーバー・テスト・scripts/i18n-data.ts が使う。
//
// ■ 方針（2026-12-10 運営者の決定「全て翻訳して公開」）
// - データの行は日本語のまま計算に使う（窓口の分類・題名からの話題・期限の計算は日本語の欄を読む）。
//   翻訳は行の `tr`（{ 欄の名前: 訳 }）として添え、画面に出すときだけ使う（lib/data-i18n.ts の attach、画面は tx()）。
// - 翻訳は AI による。画面には「AIによる翻訳です。正式な内容は窓口で確かめてください」と出す（components/TranslationNote.tsx）。
// - 数字（金額・週・日数・電話番号）は、訳でも同じ数字が残っていることを確かめる（numbersOf）。

export const TR_LANGS = ["en", "zh", "ko", "ru"] as const;
export type TrLang = (typeof TR_LANGS)[number];

const GUIDE = ["apply_guide.submit_to", "apply_guide.how_to", "apply_guide.form.note", "apply_guide.documents.*.name", "apply_guide.documents.*.note"];

/** 区分ごとの、画面に出る文章の欄（`*` は配列のすべて） */
export const DATA_FIELDS = {
  documents: ["name", "description", "what_to_do"],
  contacts: ["name", "topics", "hours", "address", "note"],
  steps: ["title", "detail", "channel", "deadline_note", "apply_from_note", ...GUIDE],
  subsidies: ["name", "amount_note", "conditions", "apply_via", "apply_from_note", ...GUIDE],
  facilities: ["name", "address", "facility_type", "booking_policy", "costs.*.period"],
} as const;
export type DataSection = keyof typeof DATA_FIELDS;

/** 入れ子の値を取る（"apply_guide.documents.0.name"） */
export function getPath(obj: unknown, path: string): unknown {
  let cur: unknown = obj;
  for (const k of path.split(".")) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[k];
  }
  return cur;
}

/** 1行から、画面に出る文章の欄を抜き出す（{ "apply_guide.documents.0.name": "…" }） */
export function extractRow(section: DataSection, row: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (obj: unknown, parts: string[], prefix: string) => {
    if (!parts.length) {
      if (typeof obj === "string" && obj.trim()) out[prefix] = obj;
      return;
    }
    const [head, ...rest] = parts;
    if (obj == null || typeof obj !== "object") return;
    if (head === "*") {
      if (Array.isArray(obj)) obj.forEach((v, i) => walk(v, rest, `${prefix}.${i}`));
      return;
    }
    walk((obj as Record<string, unknown>)[head], rest, prefix ? `${prefix}.${head}` : head);
  };
  for (const f of DATA_FIELDS[section]) walk(row, f.split("."), "");
  return out;
}

/**
 * 文の中の、照合する数字（2けた以上。「◯月」の月は、言語によって言葉になるので除く）。全角は半角に、桁区切りの「,」は外す。
 * 訳の数字の中に、元の数字がそのまま含まれていることを確かめる（50万円 → 500,000 yen は「500000」に「50」が含まれる）
 */
export function numbersOf(text: string): string[] {
  const s = text.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/(\d),(?=\d{3})/g, "$1");
  const out: string[] = [];
  for (const m of s.matchAll(/\d{2,}(?!\d)(?!\s*月)/g)) out.push(m[0]);
  return out;
}

/** 訳を添えた行（lib/data-i18n.ts の attach が付ける。日本語のときは無い） */
export type WithTr = { tr?: Record<string, string> | null };

/** 制度データの欄を、画面に出す言語で（訳が無ければ日本語の欄） */
export function tx(row: WithTr | null | undefined, path: string): string {
  if (!row) return "";
  const t = row.tr?.[path];
  if (typeof t === "string" && t) return t;
  const v = getPath(row, path);
  return typeof v === "string" ? v : v == null ? "" : String(v);
}

/** 欄があるときだけ訳を返す（null なら null。表示の出し分けに使う） */
export function txn(row: WithTr | null | undefined, path: string): string | null {
  if (!row) return null;
  const v = getPath(row, path);
  if (v == null || v === "") return null;
  return tx(row, path);
}
