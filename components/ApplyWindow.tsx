"use client";

import type { ApplyWindow } from "@/lib/apply-window";
import { APPLY_TO_LABEL, type ApplyTo } from "@/lib/apply-to";
import type { Lang } from "@/lib/i18n";
import { fmtDate } from "@/lib/ui-i18n";
import { useLang, useT } from "./UiLang";

// サーバーの部品（公開ページ）からも使う。"use client" の部品として、言葉を画面の言語に訳す

const fmt = (d: string, lang: Lang) => {
  if (lang !== "ja") return fmtDate(lang, d);
  const [y, m, day] = d.split("-").map(Number);
  return `${y}年${m}月${day}日`;
};

/** 申請期間を目立たせて出す: いつから申請できて、いつまでに終えるか */
/** 申請ではない手続き（健診を受ける・面接を受ける）は「できる時期／期限」と書く。title は日本語の題名（訳ではなく）を渡す */
export const isApplication = (title: string) => /申請|届|免除|減額|軽減|加入|登録|書類|予約/.test(title);

export function ApplyWindowBox({ window, today, label = "申請" }: { window: ApplyWindow; today: string; /** "申請" なら「申請可能な時期／申請期限」、"" なら「可能な時期／期限」 */ label?: string }) {
  const t = useT();
  const lang = useLang();
  const { from, until } = window;
  if (!from && !until) return null;
  const overdue = until?.date != null && until.date < today;
  const fromHead = label === "申請" ? t("申請可能な時期") : label === "" ? t("可能な時期") : t("{label}可能な時期", { label });
  const untilHead = label === "申請" ? t("申請期限") : label === "" ? t("期限") : t("{label}期限", { label });
  // 見出しと日付は濃い琥珀色で太く、詳細（根拠の文章）は灰色で細く。色で読み分けられるようにする
  const detail = "block text-base font-normal text-slate-600";
  // 見出しの下に文章を置く（横に並べない）。横に並べると、スマホでは文章の列が細くなり、1行に数文字ずつの縦長になる（2026-12-07 運営者の指摘）
  // 左の印（notice-warn）も付けない。開閉の中に入るので、幅を文章に使う
  return (
    <dl className="notice space-y-3 bg-amber-50 text-amber-900">
      {from ? (
        <div>
          <dt className="font-bold text-amber-900">{fromHead}</dt>
          <dd>
            {from.date ? <span className="block text-lg font-bold text-amber-900">{t("{date}から", { date: fmt(from.date, lang) })}</span> : null}
            {from.text ? <span className={from.date ? detail : "block font-bold text-amber-900"}>{from.text}</span> : null}
          </dd>
        </div>
      ) : null}
      {until ? (
        <div>
          <dt className="font-bold text-amber-900">{untilHead}</dt>
          <dd>
            {until.date ? (
              <span className="block text-xl font-bold text-amber-900">
                {until.estimated ? t("{date}まで（推定）", { date: fmt(until.date, lang) }) : t("{date}まで", { date: fmt(until.date, lang) })}
              </span>
            ) : (
              <span className="block font-bold text-amber-900">{t("決まった日付はない")}</span>
            )}
            {until.text ? <span className={detail}>{until.text}</span> : null}
            {overdue ? <span className="block font-bold text-amber-900">{t("期限を過ぎています。早めに窓口へ相談してください。")}</span> : null}
            {until.estimated ? <span className={detail}>{t("心拍を確認した日が未入力のため、予定日から推定しています。")}</span> : null}
          </dd>
        </div>
      ) : null}
    </dl>
  );
}

const CHIP: Record<ApplyTo, string> = {
  ward: "bg-blue-50 text-blue-800 border-blue-200",
  tokyo: "bg-violet-50 text-violet-800 border-violet-200",
  national: "bg-slate-100 text-slate-800 border-slate-300",
  employer: "bg-emerald-50 text-emerald-800 border-emerald-200",
  facility: "bg-sky-50 text-sky-800 border-sky-200",
};

/** 窓口の分別の印: 区役所／東京都／国／勤務先・健康保険／医療機関。detail は画面に出す文（訳: tx(step, "channel")） */
export function ApplyToChips({ targets, detail }: { targets: ApplyTo[]; detail?: string | null }) {
  const t = useT();
  // 印と同じ言葉なら、詳しい文は重ねて出さない（日本語の名前・訳した名前のどちらとも比べる）
  const same = (k: ApplyTo) => {
    if (!detail) return false;
    const ja = APPLY_TO_LABEL[k];
    const tr = t(ja);
    return ja === detail || ja.startsWith(detail) || tr === detail || tr.startsWith(detail);
  };
  return (
    <p className="flex flex-wrap items-center gap-2 text-base">
      <span className="text-gray-600">{t("窓口:")}</span>
      {targets.map((k) => (
        <span key={k} className={`rounded-md border px-2 py-0.5 text-sm font-bold ${CHIP[k]}`}>{t(APPLY_TO_LABEL[k])}</span>
      ))}
      {detail && !targets.some(same) ? <span className="min-w-0 text-gray-700 [overflow-wrap:anywhere]">{detail}</span> : null}
    </p>
  );
}
