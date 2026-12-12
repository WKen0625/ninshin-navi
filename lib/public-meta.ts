// 公開ページの題名と説明文（検索結果に出る文）。決定的。
// t・lang はページの言語（既定は日本語）。区の名前は wardNameIn、話題の名前は t(topic.label)、制度データの文は tx()。
import { tx } from "./data-i18n-core";
import { LANGS, type Lang } from "./i18n";
import { localizeHref } from "./lang-href";
import { subsidyForStep, windowText, ym, type PublicModel, type PublicStep } from "./public-model";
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
  // 区が独自の名前で呼んでいる手続きは、その名前も入れる（「カンガルー面接 中野区」のように、区の呼び名で探す人がいるため。2026-12-12）
  //   例: 中野区の「かんがるー面接を受ける（妊娠20週以降）」→「中野区のかんがるー面接（妊婦面談）」
  const local = lang === "ja" ? localName(p.step.title) : null;
  if (local && p.topic) {
    // 「妊婦支援給付金（1回目）」→ 一般の名前「妊婦支援給付金」と、回数「1回目」
    const m = base.match(/^(.*)（([^）]*)）$/);
    const general = m ? m[1] : base;
    const extra = m && /\d/.test(m[2]) ? `・${m[2]}` : "";
    // 一般の名前とほぼ同じ呼び名（「妊婦面接」と「妊婦面談」など。最初の2文字が同じ）は足さない
    if (local.slice(0, 2) !== general.slice(0, 2) && !local.includes(general) && !general.includes(local)) return `${p.ward.name}の${local}（${general}${extra}）`;
  }
  return t("{ward}の{topic}", { ward: wardNameIn(p.ward.code, lang) ?? p.ward.name, topic: base });
}

/** 手続きの題名から、区の呼び名を取り出す（「ままぱぱ面談（妊婦の全数面談）を受ける」→「ままぱぱ面談」）。短い名前のときだけ */
export function localName(title: string): string | null {
  const m = title.match(/^([^、。（）「」()]{2,12}?)(?:（[^）]*）)?を(?:受ける|申請する|受け取る|届け出る|出す)/);
  return m ? m[1] : null;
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

/**
 * 手続きページの「よくある質問」（いつまで・どこで・何を持っていく）。画面と構造化データ（FAQPage）の両方に使う。
 * 答えは、ページに出している出典つきのデータの文をそのまま使う（新しい事実は足さない）。データに無い問いは出さない。2026-12-13
 */
export function stepFaq(p: PublicStep, m: PublicModel, t: T = jaT, lang: Lang = "ja"): { q: string; a: string }[] {
  const { step } = p;
  const name = stepHeadline(p, t, lang);
  const out: { q: string; a: string }[] = [];
  const w = windowText(step, m.data.documents, t);
  if (w.until) {
    out.push({
      q: t("{name}は、いつまでに？", { name }),
      a: [w.from ? t("いつから: {from}", { from: w.from }) : "", t("いつまで: {until}", { until: w.until })].filter(Boolean).join("\n"),
    });
  }
  const channel = step.channel ? tx(step, "channel") : "";
  if (channel) out.push({ q: t("{name}は、どこで手続きする？", { name }), a: channel });
  const subsidy = subsidyForStep(step, p.ward?.code ?? null, m.data);
  const guide = step.apply_guide ?? subsidy?.apply_guide ?? null;
  const guideRow = step.apply_guide ? step : subsidy;
  const docs = (guide?.documents ?? []).map((d, i) => (guideRow ? tx(guideRow, `apply_guide.documents.${i}.name`) : "") || d.name);
  if (docs.length > 0) out.push({ q: t("{name}には、何を持っていく？", { name }), a: docs.join(lang === "ja" || lang === "zh" ? "、" : ", ") });
  return out;
}
