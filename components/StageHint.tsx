"use client";

import Link from "next/link";
import { columnsOf, STAGE_LABEL, type Stage } from "@/lib/i18n";
import { gestationalWeek } from "@/lib/next-actions";
import { Icon, IconTile } from "./Icon";
import { todayLocal, useFamilyState } from "./useFamilyState";

/**
 * コラムの一覧の上に出す「いまの時期のコラム」への近道（東京アプリの「あなたへのお知らせ」の型）。
 * Navi に予定日が入っている人にだけ出す。端末の中の入力から週数を計算するだけで、サーバーには何も送らない。
 */
export function StageHint() {
  const { state, loaded } = useFamilyState();
  if (!loaded || !state || state.loss) return null;
  const week = state.birth_date ? null : gestationalWeek(state.due_date, todayLocal());
  const stage: Stage = week == null ? "postpartum" : week <= 15 ? "early" : week <= 27 ? "mid" : "late";
  return (
    <Link href={columnsOf("ja", stage)} className="card card-hero flex items-center gap-3 p-4">
      <IconTile name="flag" tone="hero" size="size-11" />
      <span className="min-w-0 flex-1">
        <span className="block text-base text-slate-600">{week == null ? "出産後のあなたへ" : `いま妊娠${week}週`}</span>
        <span className="block text-base leading-snug font-bold text-ink">{STAGE_LABEL.ja[stage]}のコラムを見る</span>
      </span>
      <Icon name="chevron" className="size-5 shrink-0 text-slate-400" />
    </Link>
  );
}
