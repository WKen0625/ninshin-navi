// 申請ガイド（助成金Navi）: 「どこに・何を出すか・用紙はどこでもらうか」の構造化データ。steps と subsidies の両方が持つ。
// 画面はこれを選択式の答えとして出す。無い行は、従来の文章（channel / apply_via）と出典リンクで代用する。

import type { EligibilityKey } from "./eligibility";
import { tk } from "./ui-i18n";

/** 書類を誰が用意するか（画面では t(DOCUMENT_FROM_LABEL[from]) で訳す） */
export type DocumentFrom = "hospital" | "ward" | "employer" | "insurer" | "self" | "download" | "mailed";
export const DOCUMENT_FROM_LABEL: Record<DocumentFrom, string> = {
  hospital: tk("病院が書く・渡す"),
  ward: tk("区役所でもらう"),
  employer: tk("勤務先が用意"),
  insurer: tk("健康保険から届く"),
  self: tk("自分で用意"),
  download: tk("ダウンロード"),
  mailed: tk("郵送で届く"),
};

/** 申請の用紙をどこで手に入れるか（画面では t(FORM_FROM_LABEL[from]) で訳す） */
export type FormFrom = "window" | "download" | "mailed" | "hospital" | "employer" | "online" | "none";
export const FORM_FROM_LABEL: Record<FormFrom, string> = {
  window: tk("窓口でもらう"),
  download: tk("ダウンロードして印刷"),
  mailed: tk("郵送で届く（区・健康保険から）"),
  hospital: tk("病院でもらう"),
  employer: tk("勤務先からもらう"),
  online: tk("電子申請（用紙は要らない）"),
  none: tk("用紙は要らない"),
};

export type ApplyGuide = {
  eligibility?: EligibilityKey[];
  submit_to?: string | null;
  online_url?: string | null;
  by_mail?: boolean | null;
  documents?: { name: string; from: DocumentFrom; url?: string | null; note?: string | null }[];
  form?: { from: FormFrom; url?: string | null; note?: string | null } | null;
  how_to?: string | null;
};
