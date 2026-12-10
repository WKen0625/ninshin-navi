// 画面の文言の翻訳（英語・中国語・韓国語・ロシア語）。2026-12-10 運営者の決定「全言語を日本語ページと同じ内容（UI/UXも）に」。
//
// ■ 書き方
// - 画面の日本語は、そのまま t("…") で包む。訳は locales/ui/<言語>.json（キー＝日本語の文）。日本語のページは包んだ文がそのまま出る。
//   例: t("今週やることを見る")、t("いま妊娠{week}週", { week })。{名前} は差し込み。
// - 定数の表などで、あとから t() に渡す文は tk("…") で印を付ける（抜き出しの道具が見つけるため。tk は何もしない）。
// - 文の中にリンクや太字があるときは rich(t("くわしくは<0>保存するもの</0>へ。"), [(s) => <Link>{s}</Link>])。
// - 日付は fmtDate(lang, "2026-11-09")、金額は yen(lang, 12000)。言語ごとの書き方で出す。
// - 制度データ（手続き・書類・窓口・助成・施設）の文は t() ではなく tx(row, "title")（lib/data-i18n-core.ts）。
// 抜き出しと確かめ: pnpm i18n:ui（scripts/i18n-ui.ts）。足りない訳はテストが止める（tests/i18n.test.ts）。

import type { Lang } from "./i18n";

export type Vars = Record<string, string | number>;
export type Dict = Record<string, string>;
/** 翻訳の関数（画面・lib の関数が受け取る形）。日本語は jaT */
export type T = (ja: string, vars?: Vars) => string;

/** {名前} を差し込む */
export function fill(s: string, vars?: Vars): string {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** 訳す。辞書に無い文は日本語のまま（テストが、訳の欠けを止める） */
export function translate(dict: Dict | null | undefined, ja: string, vars?: Vars): string {
  return fill((dict && dict[ja]) || ja, vars);
}

/** 日本語のまま（訳さない）。lib の関数の既定値 */
export const jaT: T = (ja, vars) => fill(ja, vars);

/** 抜き出しの印。あとで t() に渡す文に付ける（何もしない） */
export const tk = (ja: string) => ja;

/** 文の中の <0>…</0> を、渡した部品で包む（リンク・太字を、訳の語順のまま置くため） */
export function rich<R>(text: string, parts: ((inner: string) => R)[]): (string | R)[] {
  const out: (string | R)[] = [];
  const re = /<(\d+)>([\s\S]*?)<\/\1>/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    const f = parts[Number(m[1])];
    out.push(f ? f(m[2]) : m[2]);
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const LOCALE: Record<Lang, string> = { ja: "ja-JP", en: "en-US", zh: "zh-CN", ko: "ko-KR", ru: "ru-RU" };

/** 日付（"2026-11-09"）を、その言語の書き方で。日本語「2026年11月9日」、中国語「2026年11月9日」、韓国語「2026년 11월 9일」、英語「November 9, 2026」、ロシア語「9 ноября 2026 г.」。year=false で年を省く、weekday で曜日を添える */
export function fmtDate(lang: Lang, iso: string, opts: { year?: boolean; weekday?: boolean } = {}): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d, 3));
  const wd = opts.weekday ? new Intl.DateTimeFormat(LOCALE[lang], { weekday: "short", timeZone: "UTC" }).format(date) : "";
  const withYear = opts.year !== false;
  if (lang === "ja" || lang === "zh") return `${withYear ? `${y}年` : ""}${mo}月${d}日${wd ? `（${wd.replace(/^周/, "周")}）` : ""}`;
  if (lang === "ko") return `${withYear ? `${y}년 ` : ""}${mo}월 ${d}일${wd ? ` (${wd})` : ""}`;
  const s = new Intl.DateTimeFormat(LOCALE[lang], { timeZone: "UTC", ...(withYear ? { year: "numeric" } : {}), month: "long", day: "numeric" }).format(date);
  return wd ? `${s} (${wd})` : s;
}

/** 金額。日本語「12,000円」、英語「12,000 yen」、中国語「12,000日元」、韓国語「12,000엔」、ロシア語「12,000 иен」（桁区切りは「,」で統一） */
export function yen(lang: Lang, n: number): string {
  const s = Math.round(n).toLocaleString("en-US");
  return lang === "ja" ? `${s}円` : lang === "en" ? `${s} yen` : lang === "zh" ? `${s}日元` : lang === "ko" ? `${s}엔` : `${s} иен`;
}

export const localeOf = (lang: Lang) => LOCALE[lang];
