// 「Tsugirakuチームに依頼する」（書類づくりの手伝いの受付）。2026-12-07 運営者の指示で用意した。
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
export type RequestMode = "support_only" | "partner" | "licensed";
export type Professional = { kind: "行政書士" | "社会保険労務士"; name: string; /** 登録番号（行政書士は日本行政書士会連合会、社会保険労務士は全国社会保険労務士会連合会の登録） */ registration: string };

export const REQUEST_SERVICE: { enabled: boolean; mode: RequestMode; professionals: Professional[] } = {
  /** true にすると、手続きのカード・助成金Navi に「Tsugirakuチームに依頼する」が出て、/request で受け付ける */
  enabled: false,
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
 * このボタンを出す手続きか。書類を出す手続き（申請・届・免除・登録…）だけ。
 * 医療機関が相手の手続き（受診・分娩予約など）には出さない（病院の情報のそばに、サービスの案内を置かない。設計原則8）。
 */
export function requestable(step: { title: string; deadline_base?: string | null }, targets: readonly string[]): boolean {
  if (step.deadline_base === "facility") return false;
  if (targets.length > 0 && targets.every((t) => t === "facility")) return false;
  return /申請|届|免除|減額|軽減|加入|登録|書類|請求/.test(step.title);
}

/** /request の場所（手続きの id と区のコードだけを渡す。題名は渡さない＝URLの文字をそのまま画面に出さない） */
export const requestHref = (stepId?: string | null, regionCode?: string | null) => {
  const q = new URLSearchParams({ ...(stepId ? { step: stepId } : {}), ...(regionCode ? { region: regionCode } : {}) }).toString();
  return `/request${q ? `?${q}` : ""}`;
};

/** 依頼のメール（件名と本文のひな形）。氏名・住所・マイナンバーの欄は作らない */
export function requestMailto(contact: string, o: { title?: string | null; regionName?: string | null }): string {
  const region = (o.regionName ?? "").replace(/^東京都/, "");
  const subject = `【依頼】${o.title ?? "手続きの書類づくり"}${region ? `（${region}）` : ""}`;
  const body = [
    "（わかる範囲で大丈夫です。このまま送っても届きます）",
    "",
    `■ 依頼したい手続き: ${o.title ?? ""}`,
    `■ お住まいの区: ${region}`,
    "■ 出産予定日（または出産した日）: ",
    "■ 困っていること・頼みたいこと: ",
    "",
    "※ 氏名・住所・マイナンバーは、まだ書かないでください。必要になったときに、送り方をご案内します。",
  ].join("\n");
  return `mailto:${contact}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
