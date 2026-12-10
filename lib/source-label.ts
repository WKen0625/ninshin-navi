// 出典リンクの表記「出典・◯◯のページへ飛ぶ」。URLのホストから、誰のページかを出す。
// 表示のためだけの表（解決ロジックは使わない）。無い場合は「出典のページへ飛ぶ」。
// 名前は日本語（sourceOwner は日本語を返す）。sourceLabel に t を渡すと、画面の言語の文にする。
import { jaT, tk, type T } from "./ui-i18n";

const HOSTS: [RegExp, string][] = [
  [/(^|\.)city\.chiyoda\.lg\.jp$/, tk("千代田区")],
  [/(^|\.)city\.chuo\.lg\.jp$/, tk("中央区")],
  [/(^|\.)city\.minato\.tokyo\.jp$/, tk("港区")],
  [/(^|\.)city\.shinjuku\.lg\.jp$/, tk("新宿区")],
  [/(^|\.)city\.bunkyo\.lg\.jp$/, tk("文京区")],
  [/(^|\.)city\.taito\.lg\.jp$/, tk("台東区")],
  [/(^|\.)city\.sumida\.lg\.jp$/, tk("墨田区")],
  [/(^|\.)city\.koto\.lg\.jp$/, tk("江東区")],
  [/(^|\.)city\.shinagawa\.tokyo\.jp$/, tk("品川区")],
  [/(^|\.)city\.meguro\.tokyo\.jp$/, tk("目黒区")],
  [/(^|\.)city\.ota\.tokyo\.jp$/, tk("大田区")],
  [/(^|\.)city\.setagaya\.lg\.jp$/, tk("世田谷区")],
  [/(^|\.)city\.shibuya\.tokyo\.jp$/, tk("渋谷区")],
  [/(^|\.)city\.tokyo-nakano\.lg\.jp$/, tk("中野区")],
  [/(^|\.)city\.suginami\.tokyo\.jp$/, tk("杉並区")],
  [/(^|\.)city\.toshima\.lg\.jp$/, tk("豊島区")],
  [/(^|\.)city\.kita\.lg\.jp$/, tk("北区")],
  [/(^|\.)city\.arakawa\.tokyo\.jp$/, tk("荒川区")],
  [/(^|\.)city\.itabashi\.tokyo\.jp$/, tk("板橋区")],
  [/(^|\.)city\.nerima\.tokyo\.jp$/, tk("練馬区")],
  [/(^|\.)city\.adachi\.tokyo\.jp$/, tk("足立区")],
  [/(^|\.)city\.katsushika\.lg\.jp$/, tk("葛飾区")],
  [/(^|\.)city\.edogawa\.tokyo\.jp$/, tk("江戸川区")],
  [/(^|\.)metro\.tokyo\.lg\.jp$/, tk("東京都")],
  [/(^|\.)tmhp\.jp$/, tk("東京都立病院機構")],
  [/^birth-navi\.mhlw\.go\.jp$/, tk("出産なび（厚生労働省）")],
  [/(^|\.)mhlw\.go\.jp$/, tk("厚生労働省")],
  [/(^|\.)cfa\.go\.jp$/, tk("こども家庭庁")],
  [/(^|\.)nenkin\.go\.jp$/, tk("日本年金機構")],
  [/(^|\.)moj\.go\.jp$/, tk("法務省")],
  [/(^|\.)e-gov\.go\.jp$/, tk("e-Gov 法令検索")],
  [/(^|\.)kyoukaikenpo\.or\.jp$/, tk("協会けんぽ")],
];

export function sourceOwner(url: string | null | undefined): string | null {
  if (!url) return null;
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
  for (const [re, name] of HOSTS) if (re.test(host)) return name;
  return null;
}

/** リンクの文字。owner が無ければ「施設」など呼び方を渡せる。t: 画面の言語の訳（省略で日本語） */
export function sourceLabel(url: string | null | undefined, fallback = "出典", t: T = jaT): string {
  const owner = sourceOwner(url);
  if (owner) return t("出典・{owner}のページへ飛ぶ", { owner: t(owner) });
  if (fallback === "出典") return t("出典のページへ飛ぶ");
  if (fallback === "出典・施設") return t("出典・施設のページへ飛ぶ");
  return t("{name}のページへ飛ぶ", { name: fallback });
}
