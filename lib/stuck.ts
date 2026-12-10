// 「わからない」の理由（選択式）。画面と API と集計で共通。値は supabase/migrations/0007 の check と同じ。
// 名前（label）は日本語。画面では t(label) で訳す。
import { tk } from "./ui-i18n";

export const STUCK_REASONS = [
  { value: "where", label: tk("どこ（窓口・ページ）に行けばよいかわからない") },
  { value: "documents", label: tk("必要な紙・持ち物がわからない") },
  { value: "deadline", label: tk("いつまでにやればよいかわからない") },
  { value: "eligibility", label: tk("自分が対象かどうかわからない") },
  { value: "wording", label: tk("言葉の意味がわからない") },
  { value: "other", label: tk("その他") },
] as const;

export type StuckReason = (typeof STUCK_REASONS)[number]["value"];
export const isStuckReason = (v: unknown): v is StuckReason => STUCK_REASONS.some((r) => r.value === v);
export const stuckLabel = (v: StuckReason) => STUCK_REASONS.find((r) => r.value === v)?.label ?? v;

/** 「自分は該当しない」の理由（選択式）。値は supabase/migrations/0013 の check と同じ */
export const NA_REASONS = [
  { value: "na_not_employee", label: tk("会社員・公務員ではない（勤務先・健康保険の手続きがない）") },
  { value: "na_single", label: tk("配偶者・パートナーがいない（ひとり親）") },
  { value: "na_already", label: tk("別の方法ですでに済ませた") },
  { value: "na_not_eligible", label: tk("窓口や案内で「対象外」と確認した") },
  { value: "na_unsure", label: tk("たぶん違うと思う（確認はしていない）") },
  { value: "na_other", label: tk("その他") },
] as const;
export type NaReason = (typeof NA_REASONS)[number]["value"];
export const isNaReason = (v: unknown): v is NaReason => NA_REASONS.some((r) => r.value === v);
export const naLabel = (v: NaReason) => NA_REASONS.find((r) => r.value === v)?.label ?? v;
