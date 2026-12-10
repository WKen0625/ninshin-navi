// 「Tsugirakuチームに相談する」（手続きの相談の受付。書類を作る形にしたときは「依頼する」）。2026-12-07 運営者の指示で用意した。
// 文言は lib/request-i18n.ts（5言語）。
//
// ■ 法律の決まり（公開する前に、必ず確かめる）
// - 役所（区・都・国）に出す書類を、報酬を得て代わりに作れるのは行政書士だけ（行政書士法 第19条）。
//   2026年1月1日施行の改正で「いかなる名目によるかを問わず報酬を得て」と明記された。
//   「相談料」「サポート料」「会費」の名目でも、中身が書類の作成なら同じ扱いになる。
// - 健康保険・年金・雇用保険などの申請書の作成と提出の代行は、社会保険労務士だけ（社会保険労務士法 第27条）。
//   国民年金・児童手当など、区役所に出す書類でもこちらに入るものがある。窓口の種類では決まらない。
// - 税の申告書の作成と税務相談は、税理士だけ（税理士法 第52条）。医療費控除の相談は受けない。
// だから「誰が書類を作るか」を mode で決め、資格のある人の記載が無いまま「書類を作ります」と公開できないようにしてある
// （tests/request.test.ts）。有料にする前に、弁護士か行政書士会に確かめる（CLAUDE.md §5「決済・紹介は弁護士確認後」）。
//
// ■ 個人情報（設計原則5）
// - 受付はメール（mailto）だけ。新しいフォームは作らない。サイトには何も保存しない。
// - メールの本文のひな形には、氏名・住所・マイナンバーを書く欄を作らない（必要になったら、送り方を別に案内する）。

/**
 * 誰が書類を作るか。
 * - support_only: 書類は作らない。必要な書類の洗い出し・入手先・書き方の案内・提出先と期限の確認だけ（本人が書く）
 * - partner: 提携する行政書士・社会保険労務士が作る。Tsugirakuチームは受付と段取りの案内
 * - licensed: 運営者（チーム）自身が有資格者。資格の範囲の書類だけ
 */
import type { Lang } from "./i18n";
import { REQUEST_TEXT } from "./request-i18n";

export type RequestMode = "support_only" | "partner" | "licensed";
export type Professional = { kind: "行政書士" | "社会保険労務士"; name: string; /** 登録番号（行政書士は日本行政書士会連合会、社会保険労務士は全国社会保険労務士会連合会の登録） */ registration: string };

export const REQUEST_SERVICE: { enabled: boolean; mode: RequestMode; professionals: Professional[] } = {
  /** true にすると、手続きのカード・助成金Navi に「Tsugirakuチームに依頼する」が出て、/request で受け付ける */
  // 2026-12-07 運営者の決定: 「案内だけ」（support_only）で公開する。書類は作らない。料金は「いまは無料」。
  // 書類を作る形（partner・licensed）に変えるときは、上の「法律の決まり」を確かめ、professionals に資格のある人を書く
  enabled: true,
  mode: "support_only",
  /** mode が partner・licensed のときは必須（名前と登録番号）。画面に出す */
  professionals: [],
};

/** 設定が、公開してよい形か。書類を作る（partner・licensed）なら、資格のある人が1人以上書いてあること */
export function requestServiceProblem(s: typeof REQUEST_SERVICE = REQUEST_SERVICE): string | null {
  if (s.mode !== "support_only" && s.professionals.length === 0) return "書類を作る形（partner・licensed）にするには、資格のある人（名前と登録番号）を professionals に書く";
  for (const p of s.professionals) if (!p.name.trim() || !/\d/.test(p.registration)) return `professionals の「${p.name || p.kind}」に、名前と登録番号を書く`;
  return null;
}

/**
 * このボタンを出す手続きか。
 * - 案内だけ（support_only）のとき: 手続きのあるところすべて（2026-12-07 運営者の指示「アクションが必要なところ全てに置いて」）。
 *   日本語が難しい人は、受診や面接の予約でも手が止まる。病院のおすすめはしない（/request の「できないこと」に書いてある）。
 * - 書類を作る形（partner・licensed）のとき: 書類を出す手続き（申請・届・免除・登録…）だけ。医療機関が相手の手続きには出さない。
 * 「病院と締切」の画面（/hospitals）と、流産・死産のときの画面には、案内だけ（無料）のあいだだけ出す（requestShown の freeOnly）。
 * 2026-12-07 運営者の指示「病院と締切のボタンの間にも相談ボタンを置いて。すべて反映して」。
 * 相談は運営自身の無料の案内で、広告・製品ではない（設計原則8の「病院情報の画面に広告・製品を置かない」は変えない。病院のおすすめもしない）。
 * 有料の形（partner・licensed）に変えたら、この2か所からは自動で消える。
 */
export function requestable(step: { title: string; deadline_base?: string | null }, targets: readonly string[], mode: RequestMode = REQUEST_SERVICE.mode): boolean {
  if (mode === "support_only") return true;
  if (step.deadline_base === "facility") return false;
  if (targets.length > 0 && targets.every((t) => t === "facility")) return false;
  return /申請|届|免除|減額|軽減|加入|登録|書類|請求/.test(step.title);
}

/** 無料のあいだだけ出す場所（病院と締切の画面・流産や死産のときの画面）か、いつも出す場所か */
export const requestShown = (o: { freeOnly?: boolean }, s: { enabled: boolean; mode: RequestMode } = REQUEST_SERVICE) => s.enabled && (!o.freeOnly || s.mode === "support_only");

/**
 * 受付の画面の場所。日本語は /request、ほかの言語は /<lang>/request。
 * 言語はページの言語で決める（日本語の画面からは、いつも日本語の受付。ブラウザの言語では変えない。lib/i18n.ts）。
 * 手続きの id と区のコードだけを渡す（題名は渡さない＝URLの文字をそのまま画面に出さない）。
 * about = "booking": 「病院と締切」の画面から。分娩予約の手続き（期限が施設ごとの手続き）の相談として開く
 */
export const requestHref = (stepId?: string | null, regionCode?: string | null, lang: Lang = "ja", about?: "booking" | null) => {
  const q = new URLSearchParams({ ...(stepId ? { step: stepId } : {}), ...(!stepId && about ? { about } : {}), ...(regionCode ? { region: regionCode } : {}) }).toString();
  return `${lang === "ja" ? "" : `/${lang}`}/request${q ? `?${q}` : ""}`;
};

/**
 * 「病院と締切」の画面からの相談（about=booking）が指す手続き: 分娩予約。
 * 期限が施設ごとの手続き（deadline_base = facility）は2つある（分娩予約と、一時金の直接支払制度の書類）ので、
 * 分娩予約の記録の質問（survey_question_id = booking_result）が付いている手続きで見分ける。無ければ、題名に「予約」がある施設ごとの手続き。
 * （2026-12-07 の公開直後は、先に並んでいた「直接支払制度の書類」を取り違えていた。tests/request.test.ts で全部の区を確かめる）
 */
export function bookingStepOf<T extends { title: string; deadline_base?: string | null; survey_question_id?: string | null }>(steps: readonly T[]): T | null {
  return steps.find((s) => s.survey_question_id === "booking_result") ?? steps.find((s) => s.deadline_base === "facility" && /予約/.test(s.title)) ?? null;
}

/**
 * 相談のメール（件名と本文のひな形。言語ごと）。氏名・住所・マイナンバーの欄は作らない。
 * - 日本語: 手続きの名前（title）と区の名前（regionName）を入れる。
 * - 外国語: 手続きの名前は日本語しか無いので入れない（1ページ＝1言語。lib/i18n.ts）。代わりに手続きの番号（[jp.s02]）を入れ、
 *   区はその言語の名前（regionName。lib/wards.ts の wardNameIn）と区のコード（[13103]）を入れる。番号とコードは、返事をする側が読むためのもの。
 * loss: 流産・死産のあとの手続きの相談。「出産予定日」をたずねる行は出さない（つらい人に、予定日を書かせない）
 */
export function requestMailto(contact: string, o: { title?: string | null; stepId?: string | null; regionName?: string | null; regionCode?: string | null; lang?: Lang; loss?: boolean }): string {
  const lang = o.lang ?? "ja";
  const m = REQUEST_TEXT[lang].mail;
  const region = (o.regionName ?? "").replace(/^東京都/, "");
  // 外国語: 手続きの名前は、その言語の訳（o.title に訳を渡す）。返事をする側のために、手続きの番号も添える
  const title = o.title ?? null;
  const procedure = lang === "ja" ? title ?? "" : [title, o.stepId ? `[${o.stepId}]` : ""].filter(Boolean).join(" ");
  const ward = lang === "ja" || !o.regionCode ? region : `${region} [${o.regionCode}]`.trim();
  const body = [m.intro, "", `${m.procedure}${procedure}`, `${m.ward}${ward}`, ...(o.loss ? [] : [m.due]), m.trouble, "", m.note].join("\n");
  return `mailto:${contact}?subject=${encodeURIComponent(m.subject(title, region))}&body=${encodeURIComponent(body)}`;
}

/** ボタンの名前。案内だけのときは「相談する」。書類を作る形（partner・licensed）の日本語は「依頼する」 */
export const requestButtonLabel = (lang: Lang, mode: RequestMode = REQUEST_SERVICE.mode) => (mode !== "support_only" && lang === "ja" ? "Tsugirakuチームに依頼する" : REQUEST_TEXT[lang].button);
