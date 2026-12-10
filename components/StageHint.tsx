"use client";

import { columnsOf, STAGE_LABEL, type Stage } from "@/lib/i18n";
import { gestationalWeek } from "@/lib/next-actions";
import { Icon, IconTile } from "./Icon";
import Link from "./LangLink";
import { useLang, useT } from "./UiLang";
import { todayLocal, useFamilyState } from "./useFamilyState";

/**
 * コラムの一覧の上に出す「いまの時期のコラム」への近道（東京アプリの「あなたへのお知らせ」の型）。
 * Navi に予定日が入っている人にだけ出す。端末の中の入力から週数を計算するだけで、サーバーには何も送らない。
 * どの言語の一覧にも出す（言語はページの言語。app/articles/page.tsx が UiLangProvider で渡す）。
 */
export function StageHint() {
  const t = useT();
  const lang = useLang();
  const { state, loaded } = useFamilyState();
  if (!loaded || !state || state.loss) return null;
  const week = state.birth_date ? null : gestationalWeek(state.due_date, todayLocal());
  const stage: Stage = week == null ? "postpartum" : week <= 15 ? "early" : week <= 27 ? "mid" : "late";
  return (
    <Link href={columnsOf(lang, stage)} className="card card-hero flex items-center gap-3 p-4">
      <IconTile name="flag" tone="hero" size="size-11" />
      <span className="min-w-0 flex-1">
        <span className="block text-base text-slate-600">{week == null ? t("出産後のあなたへ") : t("いま妊娠{week}週", { week })}</span>
        <span className="block text-base leading-snug font-bold text-ink">{t("{stage}のコラムを見る", { stage: STAGE_LABEL[lang][stage] })}</span>
      </span>
      <Icon name="chevron" className="size-5 shrink-0 text-slate-400" />
    </Link>
  );
}
