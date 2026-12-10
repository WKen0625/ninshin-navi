"use client";

import { IconTile, type IconName, type Tone } from "./Icon";
import Link from "./LangLink";
import { useT } from "./UiLang";

/**
 * まだ入力がない人に出す画面（東京アプリの型: 大きな印・2行の言葉・ボタン1つ）。
 * ホーム・病院・お金・助成で同じ形にする。何が出るかを1行で言い、入力へ案内する。
 * title・body は、呼ぶ側で訳した文を渡す（t("…")）
 */
export function EmptyState({ title, body, icon, tone = "indigo" }: { title: string; body: string; icon: IconName; tone?: Tone }) {
  const t = useT();
  return (
    <div className="card space-y-4 px-5 py-8 text-center">
      <div className="flex justify-center">
        <IconTile name={icon} tone={tone} size="size-16" />
      </div>
      <h1 className="text-xl font-bold text-ink">{title}</h1>
      <p className="text-base text-slate-600">{body}</p>
      <Link href="/navi" className="btn btn-primary w-full">{t("はじめる（約1分）")}</Link>
      <p className="text-base text-slate-500">{t("名前もログインも要りません。")}</p>
    </div>
  );
}
