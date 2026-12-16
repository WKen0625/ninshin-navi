"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "@/components/LangLink";
import { applyWindowOf } from "@/lib/apply-window";
import { classifyApplyTo, APPLY_TO_LABEL } from "@/lib/apply-to";
import { tx } from "@/lib/data-i18n-core";
import { toFamily } from "@/lib/family-state";
import type { Lang } from "@/lib/i18n";
import { journeyOf, PHASE_INFO, PHASES } from "@/lib/journey";
import { gateStatus, isLocked } from "@/lib/access";
import { expandHeldDocuments, regionChain, resolveNextActions } from "@/lib/next-actions";
import { apiUrl } from "@/lib/lang-href";
import type { Rules } from "@/lib/rules";
import { fmtDate } from "@/lib/ui-i18n";
import { wardNameIn } from "@/lib/wards";
import { suggestWho, WHO_LABEL } from "@/lib/who";
import { Icon } from "./Icon";
import { JourneyMap } from "./JourneyMap";
import { InviteGate } from "./InviteGate";
import { useAccess } from "./useAccess";
import { useLang, useT } from "./UiLang";
import { todayLocal, useFamilyState } from "./useFamilyState";

const fmt = (d: string, lang: Lang) => {
  if (lang !== "ja") return fmtDate(lang, d);
  const [y, m, day] = d.split("-").map(Number);
  return `${y}年${m}月${day}日`;
};

/**
 * 「あなたの全体マップ」を1枚（A4）に。冷蔵庫に貼る・パートナーに渡す・ママ友に見せる用。
 * 中身は「今週やること」と同じデータ（全段階の手続きを、段階ごとにチェック欄つきで並べる）。ブラウザの印刷でPDFにもできる。
 */
export function PrintSheet() {
  const t = useT();
  const lang = useLang();
  const { state, loaded } = useFamilyState();
  const { loaded: accessLoaded, unlocked, ended, redeem } = useAccess();
  const [rules, setRules] = useState<Rules | null>(null);
  const today = todayLocal();
  const region = state?.region_code;
  useEffect(() => {
    if (!region) return;
    fetch(apiUrl(`/api/rules?region=${region}`, lang)).then((r) => (r.ok ? r.json() : null)).then((r: Rules | null) => r && setRules(r)).catch(() => {});
  }, [region, lang]);

  const view = useMemo(() => {
    if (!state || !rules) return null;
    const family = toFamily(state);
    const expanded = { ...family, held_documents: expandHeldDocuments(family.held_documents, rules.documents) };
    const result = resolveNextActions({ family, today, ...rules });
    const journey = journeyOf({ steps: rules.steps, regions: rules.regions, family, progress: state.progress, actions: result.actions, current: result.current });
    const codes = new Set(regionChain(family.region_code, rules.regions).map((r) => r.code));
    const inScope = rules.steps.filter((s) => codes.has(s.region_code));
    const overridden = new Set(inScope.map((s) => s.overrides_step_id).filter((id): id is string => id != null));
    const flags = new Set(family.flags ?? []);
    const loss = flags.has("loss");
    const all = inScope
      .filter((s) => !overridden.has(s.id))
      .filter((s) => (loss ? s.requires === "loss" : s.requires !== "loss"))
      .filter((s) => s.requires == null || flags.has(s.requires))
      .sort((a, b) => a.sort_order - b.sort_order || (a.id < b.id ? -1 : 1));
    const done = new Map(state.progress.map((p) => [p.step_id, p.status]));
    const reason = new Map(result.actions.map((a) => [a.step.id, a.reason]));
    const rows = all.map((step) => ({ step, status: done.get(step.id) ?? null, reason: reason.get(step.id) ?? null, window: applyWindowOf(step, expanded, rules.documents, t) }));
    return { result, journey, rows };
  }, [state, rules, today, t]);

  if (!loaded) return <p className="text-base">{t("読み込み中…")}</p>;
  if (!state) {
    return (
      <div className="space-y-4">
        <p className="text-base">{t("まだ入力がありません。")}</p>
        <Link href="/navi" className="link">{t("最初の入力へ")}</Link>
      </div>
    );
  }
  if (!view || !accessLoaded) return <p className="text-base">{t("読み込み中…")}</p>;
  // 招待制（lib/access.ts）: 1枚の一覧には全部の手続きが出るので、招待コードを入れた端末だけ。流産・死産の手続きには鍵をかけない
  if (isLocked({ status: gateStatus(today), unlocked, loss: state.loss === true && state.birth_date != null })) {
    return (
      <div className="space-y-4">
        <InviteGate what="print" hidden={0} soon={0} regionCode={state.region_code} redeem={redeem} ended={ended} />
        <Link href="/todo" className="link">{t("今週やることへ戻る")}</Link>
      </div>
    );
  }
  const weekLabel = state.birth_date ? t("出産後") : t("妊娠{week}週", { week: view.result.gestational_week });
  // 区の名前は画面の言語で（日本語のページは入力のときの名前のまま）
  const regionName = lang === "ja" ? state.region_name : wardNameIn(state.region_code, lang) ?? state.region_name;

  return (
    <div className="space-y-5 print:space-y-3">
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <button type="button" onClick={() => window.print()} className="btn btn-primary"><Icon name="download" className="size-5" />{t("印刷・PDFに保存")}</button>
        <Link href="/todo" className="link">{t("今週やることへ戻る")}</Link>
        <p className="w-full text-base text-slate-600">{t("A4たて1〜2枚。冷蔵庫に貼る、パートナーに渡す、ママ友に見せる用です。名前は入っていません。")}</p>
      </div>

      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-ink">{t("あなたの全体マップ")}</h1>
        <p className="text-base text-slate-700">
          {regionName}・{state.birth_date ? t("出産日 {date}", { date: fmt(state.birth_date, lang) }) : t("予定日 {date}", { date: fmt(state.due_date, lang) })}・{weekLabel}・{t("{date}時点", { date: fmt(today, lang) })}
        </p>
      </header>

      <JourneyMap journey={view.journey} weekLabel={weekLabel} />

      {PHASES.map((phase) => {
        const list = view.rows.filter((r) => r.step.phase === phase);
        if (list.length === 0) return null;
        const info = PHASE_INFO[phase];
        return (
          <section key={phase} className="break-inside-avoid space-y-1">
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink"><Icon name={info.icon} className="size-5 text-indigo-600" />{t(info.name)}<span className="text-base font-normal text-slate-500">{t(info.hint)}</span></h2>
            <ul className="divide-y divide-slate-200 rounded-xl border-2 border-slate-200 bg-white">
              {list.map(({ step, status, reason, window }) => {
                const targets = classifyApplyTo(step.channel, step.region_code);
                return (
                  <li key={step.id} className="flex items-start gap-2 px-3 py-1.5 text-base">
                    <span aria-hidden="true" className={`mt-1 grid size-5 shrink-0 place-items-center rounded border-2 ${status === "done" ? "border-emerald-600 bg-emerald-600 text-white" : status === "not_applicable" ? "border-slate-300 bg-slate-200" : "border-slate-400"}`}>
                      {status === "done" ? <Icon name="check" className="size-4" /> : status === "not_applicable" ? "–" : ""}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={status ? "text-slate-500 line-through decoration-slate-400" : "text-ink"}>{tx(step, "title")}</span>
                      <span className="block text-sm text-slate-600">
                        {targets.map((k) => t(APPLY_TO_LABEL[k])).join("・")}・{t(WHO_LABEL[suggestWho(step)])}
                        {window.until?.date
                          ? `・${window.until.estimated ? t("期限 {date}（推定）", { date: fmt(window.until.date, lang) }) : t("期限 {date}", { date: fmt(window.until.date, lang) })}`
                          : window.until?.text ? `・${window.until.text}` : window.from?.text ? `・${window.from.text}` : ""}
                        {reason === "overdue" ? `・${t("期限切れ")}` : reason === "deadline_soon" ? `・${t("30日以内")}` : ""}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <p className="text-sm text-slate-600">
        {t("Tsugiraku Navi（www.tsugiraku.jp）。すべての期限と金額に出典と確認日があります。最終確認は窓口・医療機関へ。この紙は名前や住所を含みません。")}
      </p>
    </div>
  );
}
