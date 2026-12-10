// 公開ページの題名と説明文（検索結果に出る文）。決定的。
// t・lang はページの言語（既定は日本語）。区の名前は wardNameIn、話題の名前は t(topic.label)、制度データの文は tx()。
import { tx } from "./data-i18n-core";
import { LANGS, type Lang } from "./i18n";
import { localizeHref } from "./lang-href";
import { windowText, ym, type PublicModel, type PublicStep } from "./public-model";
import { jaT, type T } from "./ui-i18n";
import { wardNameIn } from "./wards";

/** 題名・説明のほかのメタデータ: canonical はこの言語の版、languages は5つの言語の版（同じ URL の形。/tokyo → /en/tokyo） */
export const alternatesOf = (path: string, lang: Lang) => ({ canonical: localizeHref(path, lang), languages: Object.fromEntries(LANGS.map((l) => [l, localizeHref(path, l)])) });

export const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1)}…`);
/** 英語・ロシア語は同じ内容でも文字数が多いので、切る長さを倍に */
const clipIn = (lang: Lang, s: string, n: number) => clip(s, lang === "en" || lang === "ru" ? n * 2 : n);

/** 手続き1件のページの題名に使う名前: 題名に区の名前があれば題名、なければ「区名の話題」 */
export function stepHeadline(p: PublicStep, t: T = jaT, lang: Lang = "ja"): string {
  const base = p.topic ? t(p.topic.headline ?? p.topic.label) : clipIn(lang, tx(p.step, "title"), 28);
  // 23区共通の手続きは「東京23区の出生届」のように地域を先に置く（「東京都 出生届 やり方」で探す人向け。区のページの「港区の出生届」と同じ形）
  if (!p.ward) return t("東京23区の{topic}", { topic: base });
  if (p.step.title.includes(p.ward.name)) {
    return lang === "ja" ? clip(p.step.title.replace(/を申請する$|を受ける$|を受け取る$/, ""), 30) : clipIn(lang, tx(p.step, "title"), 30);
  }
  return t("{ward}の{topic}", { ward: wardNameIn(p.ward.code, lang) ?? p.ward.name, topic: base });
}

/** 検索結果の題名。「東京都 <手続き> やり方」で探す人に合わせ、「やり方」を含める。先頭30文字ほどしか出ないので、地域と手続きを先に */
export function stepTitle(p: PublicStep, t: T = jaT, lang: Lang = "ja"): string {
  return t("{headline}｜やり方・期限・窓口・持ち物【{month}確認】｜Tsugiraku", { headline: stepHeadline(p, t, lang), month: ym(p.step.verified_at, lang) });
}

export function stepDescription(p: PublicStep, m: PublicModel, t: T = jaT, lang: Lang = "ja"): string {
  const w = windowText(p.step, m.data.documents, t);
  const place = p.ward?.code === "14100" ? t("神奈川県横浜市") : p.ward ? t("東京都{ward}", { ward: wardNameIn(p.ward.code, lang) ?? p.ward.name }) : t("東京23区");
  const channel = tx(p.step, "channel");
  const parts = [
    t("{place}の「{title}」のやり方・期限・窓口・持ち物。", { place, title: tx(p.step, "title") }),
    w.from ? t("時期: {from}。", { from: w.from }) : "",
    w.until ? t("期限: {until}。", { until: w.until }) : "",
    channel ? t("窓口: {channel}。", { channel }) : "",
    t("公式ページをもとに{month}に確認。", { month: ym(p.step.verified_at, lang) }),
  ];
  return clipIn(lang, parts.join(""), 140);
}
