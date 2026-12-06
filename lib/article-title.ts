// コラムの一覧に出す短い題名。
// 題名は検索で見つけてもらうために長い（「…？〜の見方【2026年版】」）。一覧では、最初の区切りまでを見せる（文字を減らす。2026-12-07）。
// 区切り: 「？」（残す）／「: 」「：」／「 — 」／「（」／「【」。短くなりすぎる（6文字未満）ときは、次の区切りまで。

const STOPS = /[?？]|[:：]|\s[—–-]\s|[（(【]/g;

/** 一覧に見せる部分と、残り（読み上げ・検索エンジン向けに、見えない形で続けて出す） */
export function splitTitle(title: string): { short: string; rest: string } {
  for (const m of title.matchAll(STOPS)) {
    const keep = /[?？]/.test(m[0]) ? m.index! + m[0].length : m.index!;
    const short = title.slice(0, keep).trim();
    if (short.length >= 6) return { short, rest: title.slice(keep).trim() };
  }
  return { short: title, rest: "" };
}
