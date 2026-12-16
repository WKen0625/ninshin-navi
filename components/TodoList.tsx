"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "@/components/LangLink";
import { ACCESS_GATE, gateStatus, isLocked, splitLocked } from "@/lib/access";
import { applyWindowOf } from "@/lib/apply-window";
import { downloadIcs, eventOfStep, googleCalendarUrl, icsOf, reentryEvents } from "@/lib/calendar";
import { APPLY_TO_LABEL, classifyApplyTo, type ApplyTo } from "@/lib/apply-to";
import { assignStep, clearStep, markStep, markStuck, toFamily, type FamilyState } from "@/lib/family-state";
import { tx } from "@/lib/data-i18n-core";
import { BASIS_LABEL } from "@/lib/due-date";
import type { Lang } from "@/lib/i18n";
import { journeyOf } from "@/lib/journey";
import { apiUrl } from "@/lib/lang-href";
import { WHO_LABEL, whoOf } from "@/lib/who";
import { NA_REASONS, naLabel, STUCK_REASONS, stuckLabel, type NaReason, type StuckReason } from "@/lib/stuck";
import { expandHeldDocuments, resolveNextActions, type NextAction, type Step } from "@/lib/next-actions";
import type { Rules } from "@/lib/rules";
import type { Survey } from "@/lib/surveys";
import { fmtDate, rich } from "@/lib/ui-i18n";
import { wardNameIn } from "@/lib/wards";
import { EmptyState } from "./EmptyState";
import { ApplyToChips, ApplyWindowBox, isApplication } from "./ApplyWindow";
import { ContactBox, ContactList } from "./ContactBox";
import { Disclosure } from "./Disclosure";
import { Icon, IconTile, SectionHeading, type IconName, type Tone } from "./Icon";
import { InviteGate } from "./InviteGate";
import { JourneyMap } from "./JourneyMap";
import { TARGET_ICON } from "./CounterGrid";
import { DocumentGuide } from "./DocumentGuide";
import { FeedbackLink } from "./FeedbackLink";
import { requestHref, requestShown } from "@/lib/request-service";
import { RequestLink } from "./RequestLink";
import { SourceLink } from "./SourceLink";
import { StatusBadge } from "./StatusBadge";
import { SurveyCard } from "./SurveyCard";
import { useAccess } from "./useAccess";
import { useLang, useT } from "./UiLang";
import { getDeviceId, todayLocal, useFamilyState, useNotifyAvailable } from "./useFamilyState";

// 日付: 日本語のページは今までどおりの書き方、外国語のページはその言語の書き方（lib/ui-i18n.ts の fmtDate）
const fmt = (d: string, lang: Lang) => {
  if (lang !== "ja") return fmtDate(lang, d);
  const [y, m, day] = d.split("-").map(Number);
  return `${y}年${m}月${day}日`;
};
const fmtShort = (d: string, lang: Lang) => {
  if (lang !== "ja") return fmtDate(lang, d, { year: false });
  const [, m, day] = d.split("-").map(Number);
  return `${m}月${day}日`;
};
const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);

type StuckStat = { reason: StuckReason | NaReason; reports: number };



/**
 * 「わからない」。理由を1つ選んでもらい、同意があればサーバーに送る（どこでつまずくかの集計のため）。
 * 送るのは ステップid・区・理由・妊娠週数 と、端末を区別する記号だけ。送らなくても、この端末には「わからない」の印が残る。
 */
function StuckBox({ step, state, week, mode, onSave, onClose }: { step: Step; state: FamilyState; week: number | null; /** stuck = わからない ／ na = 自分は該当しない（理由を1つ） */ mode: "stuck" | "na"; onSave: (next: FamilyState) => void; onClose: () => void }) {
  const t = useT();
  const [reason, setReason] = useState<StuckReason | NaReason | "">("");
  const na = mode === "na";
  const reasons: readonly { value: StuckReason | NaReason; label: string }[] = na ? NA_REASONS : STUCK_REASONS;
  const label = (v: StuckReason | NaReason) => t(na ? naLabel(v as NaReason) : stuckLabel(v as StuckReason));
  const [agree, setAgree] = useState(state.consent_survey);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [stats, setStats] = useState<StuckStat[] | null>(null);
  const today = todayLocal();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) return setError(na ? t("いちばん近い理由を1つ選んでください。") : t("どこがわからないかを1つ選んでください。"));
    setError("");
    const withConsent = { ...state, consent_survey: state.consent_survey || agree };
    const next = na ? markStep(withConsent, step, "not_applicable", today, reason as NaReason) : markStuck(withConsent, step.id, reason as StuckReason, today);
    if (!agree) {
      onSave(next);
      return onClose();
    }
    setSending(true);
    try {
      const res = await fetch("/api/stuck", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ device_id: getDeviceId(true), region_code: state.region_code, step_id: step.id, reason, gestational_week: week, consent: true }),
      });
      if (!res.ok) throw new Error();
      onSave(next);
      setStats(((await res.json()) as { stats: StuckStat[] }).stats);
    } catch {
      setError(t("送れませんでした。この端末には「わからない」の印だけ付けます。"));
      onSave(next);
    } finally {
      setSending(false);
    }
  }

  if (stats) {
    const total = stats.reduce((n, x) => n + Number(x.reports), 0);
    return (
      <div className="card card-ai space-y-2">
        <p className="text-base font-bold">{t("ありがとうございます。記録しました。")}</p>
        <p className="text-base">
          {na ? t("同じ区でこの手続きに「該当しない」を付けた人は、あなたを含めて{total}人です。", { total }) : t("同じ区でこの手続きに「わからない」を付けた人は、あなたを含めて{total}人です。", { total })}
          {total > 1 ? t("いちばん多い理由は「{reason}」。", { reason: label([...stats].sort((a, b) => Number(b.reports) - Number(a.reports))[0].reason as StuckReason) }) : ""}
          {na ? t("本当に対象外か不安なときは、窓口に一度聞くと安心です。") : t("運営が案内の書き方を直す材料にします。窓口に聞くときは、母子手帳と身分証を持っていくと早いです。")}
        </p>
        <button type="button" onClick={onClose} className="btn btn-quiet">{t("閉じる")}</button>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="card card-ai space-y-3">
      <p className="text-base font-bold">{na ? t("該当しない理由にいちばん近いもの（1つ）") : t("どこがわからないですか（1つ）")}</p>
      {na ? <p className="text-base text-slate-600">{t("理由を選ぶと「終わったもの」に入ります。あとから元に戻せます。")}</p> : null}
      <div className="space-y-1">
        {reasons.map((r) => (
          <label key={r.value} className="flex min-h-11 items-center gap-3 text-base">
            <input type="radio" name={`stuck-${step.id}`} className="check" checked={reason === r.value} onChange={() => setReason(r.value)} />
            {t(r.label)}
          </label>
        ))}
      </div>
      <label className="flex min-h-11 items-start gap-3 text-base">
        <input type="checkbox" className="check mt-1" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span>
          {t("この記録（手続きの名前・区・理由・妊娠週数）を運営に送ってよい。名前や連絡先は送りません。")}
          <Link href="/privacy" className="link-inline ml-1">{t("くわしく・取り消す方法")}</Link>
        </span>
      </label>
      {error ? <p role="alert" className="notice notice-warn">{error}</p> : null}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={sending} className="btn btn-primary">{sending ? t("送っています…") : na ? t("該当しないにする") : t("記録する")}</button>
        <button type="button" onClick={onClose} className="btn btn-quiet">{t("やめる")}</button>
      </div>
    </form>
  );
}

function ActionCard({ action, today, emphasized, regionCode, state, week, rules, onMark, onSave }: { action: NextAction; today: string; emphasized: boolean; regionCode: string; state: FamilyState; week: number | null; rules: Rules; onMark: (step: Step, status: "done" | "not_applicable") => void; onSave: (next: FamilyState) => void }) {
  const t = useT();
  const lang = useLang();
  const { step } = action;
  const family = toFamily(state);
  const window = applyWindowOf(step, { ...family, held_documents: expandHeldDocuments(family.held_documents, rules.documents) }, rules.documents, t);
  const targets = classifyApplyTo(step.channel, step.region_code);
  const [asking, setAsking] = useState<"stuck" | "na" | null>(null);
  const stuck = state.stuck.find((x) => x.step_id === step.id);
  const mark = TARGET_ICON[targets[0] ?? "ward"];
  const who = whoOf(step, state.assignments);
  // 区の名前は画面の言語で（日本語のページは入力のときの名前のまま）
  const regionName = lang === "ja" ? state.region_name : wardNameIn(state.region_code, lang) ?? state.region_name;
  const event = eventOfStep(step, window, regionName, t);
  // 申請の手続きか（日本語の題名で見分ける）
  const app = isApplication(step.title);
  const until = window.until?.date ? fmt(window.until.date, lang) : "";
  const untilLine = window.until?.estimated
    ? app ? t("申請期限: {date}まで（推定）", { date: until }) : t("期限: {date}まで（推定）", { date: until })
    : app ? t("申請期限: {date}まで", { date: until }) : t("期限: {date}まで", { date: until });
  // 東京アプリの型: 1枚のカードに 題名・期限の1行・主なボタン だけ。やり方・窓口・担当・カレンダーは「くわしく」の中
  return (
    <article id={`step-${step.id}`} className={`scroll-mt-4 ${emphasized ? "card card-hero space-y-4" : "card space-y-3"}`}>
      {emphasized || action.reason !== "flow" ? (
        <p className="flex flex-wrap items-center gap-2">
          {emphasized ? <span className="text-base font-bold text-indigo-800">{t("次にやること")}</span> : null}
          {action.reason !== "flow" ? <StatusBadge status={action.reason === "overdue" ? "overdue" : "soon"} /> : null}
        </p>
      ) : null}
      {/* 次にやること（大きいカード）は印を上に置き、題名を横幅いっぱいに（題名が長くても行数が増えすぎない） */}
      {emphasized ? (
        <div className="space-y-3">
          <IconTile name={mark.icon} tone={mark.tone} size="size-12" />
          <h3 className="text-[1.4rem] leading-snug font-bold text-ink">{tx(step, "title")}</h3>
        </div>
      ) : (
        <h3 className="flex items-center gap-3 text-lg leading-snug font-bold text-ink">
          <IconTile name={mark.icon} tone={mark.tone} size="size-10" />
          <span>{tx(step, "title")}</span>
        </h3>
      )}
      {window.until?.date ? (
        <p className="flex items-start gap-2 text-lg">
          <Icon name={window.until.date < today ? "alert" : "clock"} className="mt-1 size-6 shrink-0 text-amber-800" />
          <span>
            <span className="font-bold text-amber-900">{untilLine}</span>
            {window.until.date < today ? <span className="block font-normal text-slate-700">{t("過ぎても受け付けてもらえる手続きが多いです。窓口に相談してください。")}</span> : null}
          </span>
        </p>
      ) : window.from?.text ? (
        <p className="flex items-start gap-2 text-base text-slate-700">
          <Icon name="calendar" className="mt-1 size-6 shrink-0 text-slate-500" />
          <span>{app ? t("申請できる時期: {text}", { text: window.from.text }) : t("できる時期: {text}", { text: window.from.text })}</span>
        </p>
      ) : null}
      <Disclosure flush summary={t("やり方・窓口を見る")}>
        {step.detail ? <p className="text-base">{tx(step, "detail")}</p> : null}
        <ApplyToChips targets={targets} detail={step.channel ? tx(step, "channel") : step.channel} />
        <ApplyWindowBox window={window} today={today} label={app ? "申請" : ""} />
        {step.action_url ? (
          <a href={step.action_url} target="_blank" rel="noopener noreferrer" className="link">
            {t("手続きのページを開く")}
          </a>
        ) : null}
        {step.deadline_base === "facility" ? (
          <Link href="/hospitals" className="link">
            {t("病院と締切を見る")}
          </Link>
        ) : null}
        <ContactBox contact={step.contact_id ? rules.contacts.find((c) => c.id === step.contact_id) ?? null : null} fallback={rules.contacts.filter((c) => c.region_code === state.region_code).slice(0, 1)} />
        {/* 担当: パートナーと分担するための目安。押して付け替えられる */}
        <p className="flex flex-wrap items-center gap-2 text-base">
          <span className="font-bold">{t("担当:")}</span>
          <span>{t(WHO_LABEL[who.who])}{who.assigned ? "" : t("（目安）")}</span>
          <button type="button" onClick={() => onSave(assignStep(state, step.id, who.who === "partner" ? "mother" : "partner"))} className="link min-h-9">
            {who.who === "partner" ? t("本人がやるにする") : t("パートナーがやるにする")}
          </button>
        </p>
        {event ? (
          <a href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer" className="link">
            <Icon name="calendar" className="mr-1.5 size-5" />
            {t("Googleカレンダーに入れる（{date}）", { date: fmt(event.date, lang) })}
          </a>
        ) : null}
        <SourceLink url={step.source_url} verifiedAt={step.verified_at} needsReview={action.needs_review} />
        {emphasized ? <FeedbackLink target={`steps:${step.id}`} regionCode={regionCode} /> : null}
      </Disclosure>
      {stuck ? (
        <p className="notice notice-info">
          {t("「わからない」を付けています（{reason}）。窓口に聞くか、「まちがいを知らせる」から質問できます。", { reason: t(stuckLabel(stuck.reason)) })}
          <button type="button" onClick={() => onSave(clearStep(state, step.id))} className="link ml-2">{t("印を消す")}</button>
          <span className="block"><RequestLink step={step} targets={targets} regionCode={regionCode} lang={lang} freeOnly={state.loss === true} /></span>
        </p>
      ) : null}
      {asking ? (
        <StuckBox step={step} state={state} week={week} mode={asking} onSave={onSave} onClose={() => setAsking(null)} />
      ) : (
        <div className="space-y-2">
          <button type="button" onClick={() => onMark(step, "done")} className="btn btn-done w-full">
            <Icon name="check" className="size-5" />
            {t("完了した")}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setAsking("na")} className={`btn btn-quiet min-h-12 px-3 text-base ${stuck ? "col-span-2" : ""}`}>
              {t("該当しない")}
            </button>
            {!stuck ? (
              <button type="button" onClick={() => setAsking("stuck")} className="btn btn-quiet min-h-12 px-3 text-base">
                {t("わからない")}
              </button>
            ) : null}
          </div>
          {/* 手続きのあるところすべてに「Tsugirakuチームに相談する」（lib/request-service.ts）。次にやること＝ボタン、ほかのカード＝1行。
              流産・死産のときは、どのカードも控えめな1行にして、無料のあいだだけ出す（2026-12-07 運営者の指示「すべて反映して」） */}
          <RequestLink variant={emphasized && !state.loss ? "button" : "row"} step={step} targets={targets} regionCode={regionCode} lang={lang} freeOnly={state.loss === true} />
        </div>
      )}
    </article>
  );
}

type Tile = { key: string; label: string; icon: IconName; tone: Tone; href?: string; panel?: "calendar" | "docs" | "contacts" };

/** 機能のタイル（東京アプリのホームの2列のタイルの型）。アイコンと短い名前だけ */
function TileGrid({ tiles, open, onOpen }: { tiles: Tile[]; open: Tile["panel"] | null; onOpen: (p: Tile["panel"] | null) => void }) {
  const cls = "flex min-h-[6.5rem] flex-col items-start justify-between gap-2 rounded-[1.25rem] border border-slate-200 bg-white p-4 text-left shadow-card transition hover:border-indigo-300";
  return (
    <ul className="grid grid-cols-2 gap-3">
      {tiles.map((t) => (
        <li key={t.key}>
          {t.href ? (
            <Link href={t.href} className={cls}>
              <IconTile name={t.icon} tone={t.tone} size="size-11" />
              <span className="text-base leading-snug font-bold text-ink">{t.label}</span>
            </Link>
          ) : (
            <button type="button" aria-expanded={open === t.panel} onClick={() => onOpen(open === t.panel ? null : t.panel!)} className={`${cls} w-full ${open === t.panel ? "border-indigo-400 ring-2 ring-indigo-200" : ""}`}>
              <IconTile name={t.icon} tone={t.tone} size="size-11" />
              <span className="text-base leading-snug font-bold text-ink">{t.label}</span>
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

/** タイルで開く中身（カレンダー・紙の調べ方・窓口）。閉じるボタンつき */
function Panel({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const t = useT();
  return (
    <section className="card space-y-3" aria-label={title}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        <button type="button" onClick={onClose} aria-label={t("閉じる")} className="grid size-11 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
      {children}
    </section>
  );
}

export function TodoList() {
  const t = useT();
  const lang = useLang();
  const { state, loaded, save } = useFamilyState();
  const [rules, setRules] = useState<Rules | null>(null);
  const [failed, setFailed] = useState(false);
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [applyTo, setApplyTo] = useState<ApplyTo | "all">("all");
  const [whoFilter, setWhoFilter] = useState<"all" | "partner" | "mother">("all");
  const [panel, setPanel] = useState<Tile["panel"] | null>(null);
  const notifyAvailable = useNotifyAvailable();
  const today = todayLocal();
  // 招待制（lib/access.ts）: 始まっていれば、3件目から先は招待コードを入れた端末だけ
  const gate = gateStatus(today);
  const { loaded: accessLoaded, unlocked, ended, redeem } = useAccess();

  useEffect(() => {
    fetch(apiUrl("/api/surveys", lang))
      .then((r) => (r.ok ? r.json() : []))
      .then(setSurveys)
      .catch(() => {});
  }, [lang]);
  const region = state?.region_code;

  useEffect(() => {
    if (!region) return;
    let stale = false;
    fetch(apiUrl(`/api/rules?region=${region}`, lang))
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((r: Rules) => !stale && setRules(r))
      .catch(() => !stale && setFailed(true));
    return () => {
      stale = true;
    };
  }, [region, lang]);

  const result = useMemo(
    () => (state && rules ? resolveNextActions({ family: toFamily(state), today, ...rules }) : null),
    [state, rules, today],
  );

  if (!loaded || (gate === "on" && !accessLoaded)) return <p className="text-base">{t("読み込み中…")}</p>;
  if (!state) {
    return <EmptyState icon="flag" title={t("次にやること")} body={t("住んでいる区と予定日を入れると、次にやる手続きが期限の日付つきで出ます。")} />;
  }
  if (failed) return <p className="notice notice-warn">{t("情報を読み込めませんでした。少し待ってから開き直してください。")}</p>;
  if (!result || !rules) return <p className="text-base">{t("読み込み中…")}</p>;

  const loss = state.loss === true && state.birth_date != null;
  // 鍵をかけるのは「次にやること」の1件を含めて FREE 件より先。流産・死産の手続きにはかけない
  const locked = isLocked({ status: gate, unlocked, loss });
  const { open: upcomingOpen, hidden: upcomingHidden } = splitLocked(result.upcoming, ACCESS_GATE.freeItems - (result.current ? 1 : 0), locked);
  const shownIds = new Set([...(result.current ? [result.current.step.id] : []), ...upcomingOpen.map((a) => a.step.id)]);
  const stepById = new Map(rules.steps.map((s) => [s.id, s]));
  // カレンダー: 日付のある手続きをまとめて .ics に（期限の7日前に通知の印）
  // 区の名前は画面の言語で（日本語のページは入力のときの名前のまま）
  const regionName = lang === "ja" ? state.region_name : wardNameIn(state.region_code, lang) ?? state.region_name;
  const familyNow = toFamily(state);
  const held = expandHeldDocuments(familyNow.held_documents, rules.documents);
  const windows = new Map(result.actions.map((a) => [a.step.id, applyWindowOf(a.step, { ...familyNow, held_documents: held }, rules.documents, t)]));
  const events = [
    ...result.actions.filter((a) => !locked || shownIds.has(a.step.id)).map((a) => eventOfStep(a.step, windows.get(a.step.id)!, regionName, t)).filter((e) => e != null),
    ...reentryEvents(state, typeof window === "undefined" ? undefined : window.location.origin, t, lang),
  ];
  const provisional = state.due_date_basis != null && state.due_date_basis !== "known";
  const journey = journeyOf({ steps: rules.steps, regions: rules.regions, family: familyNow, progress: state.progress, actions: result.actions, current: result.current });
  const weekLabel = state.birth_date ? (loss ? t("妊娠を終えた") : t("出産後")) : t("妊娠{week}週", { week: result.gestational_week });
  const finished = state.progress.filter((p) => stepById.has(p.step_id));
  const mark = (step: Step, status: "done" | "not_applicable") => save(markStep(state, step, status, today));
  // 期限が近いもの（東京アプリの「重要なお知らせ」の型）: 次にやること以外で、期限の日付があるものを近い順に3件
  const soon = upcomingOpen
    .map((a) => ({ a, until: windows.get(a.step.id)?.until?.date ?? null }))
    .filter((x): x is { a: NextAction; until: string } => x.until != null)
    .sort((x, y) => x.until.localeCompare(y.until))
    .slice(0, 3);
  // 鍵の先にある手続きのうち、期限が30日以内（過ぎたものも）の数。案内に出して、誰でも読める区のページへ送る
  const hiddenSoon = upcomingHidden.filter((a) => {
    const until = windows.get(a.step.id)?.until?.date;
    return until != null && daysBetween(today, until) <= 30;
  }).length;

  // 完了チェック直後に、任意で1問だけ（設計原則7）。「該当しない」のときは出さない。答えた／答えないと決めたら二度と出さない。
  const asking = state.progress
    .filter((p) => p.status === "done" && !state.surveys_closed.includes(p.step_id))
    .map((p) => ({ stepId: p.step_id, survey: surveys.find((s) => s.id === stepById.get(p.step_id)?.survey_question_id) }))
    .find((x) => x.survey != null);

  // 「Tsugirakuチームに相談する」のタイル（lib/request-service.ts）。「病院と締切」のすぐ隣に置く
  // （2026-12-07 運営者の指示「病院と締切ボタンの間にも相談ボタンを置いて」）。流産・死産のときは、無料のあいだだけ、最後に置く
  const requestTile: Tile[] = requestShown({ freeOnly: loss }) ? [{ key: "request", href: requestHref(null, state.region_code, lang), label: t("チームに相談"), icon: "mail", tone: "indigo" }] : [];
  const tiles: Tile[] = [
    ...(!loss ? [
      { key: "hospitals", href: "/hospitals", label: t("病院と締切"), icon: "hospital", tone: "sky" },
      ...requestTile,
      { key: "money", href: "/money", label: t("お金の見通し"), icon: "money", tone: "green" },
      { key: "subsidies", href: "/subsidies", label: t("助成金Navi"), icon: "document", tone: "violet" },
    ] as Tile[] : []),
    ...(!loss && (state.birth_date || result.gestational_week >= 16) ? [{ key: "junbi", href: "/junbi", label: t("出産準備リスト"), icon: "bag", tone: "amber" } as Tile] : []),
    ...(events.length > 0 ? [{ key: "calendar", panel: "calendar", label: t("カレンダー登録"), icon: "calendar", tone: "indigo" } as Tile] : []),
    { key: "share", href: "/share", label: t("家族と共有する"), icon: "share", tone: "blue" },
    { key: "print", href: "/print", label: t("1枚に印刷する"), icon: "print", tone: "slate" },
    ...(notifyAvailable && !loss ? [{ key: "notify", href: "/notify", label: t("期限をメールで"), icon: "bell", tone: "indigo" } as Tile] : []),
    ...(!loss ? [{ key: "docs", panel: "docs", label: t("紙の見分け方"), icon: "document", tone: "slate" } as Tile] : []),
    ...(loss ? requestTile : []),
    ...(rules.contacts.length > 0 && !loss ? [{ key: "contacts", panel: "contacts", label: t("困ったら聞く"), icon: "phone", tone: "blue" } as Tile] : []),
  ];

  const segment = (active: boolean) => `min-h-11 flex-1 rounded-full px-3 text-sm font-bold whitespace-nowrap transition ${active ? "bg-white text-indigo-800 shadow-sm" : "text-slate-600"}`;

  return (
    <div className="space-y-5">
      <h1 className="sr-only">{loss ? t("これからの手続き") : t("今週やること")}</h1>

      {/* 1. いまの状況（東京アプリのプロフィールのカードの型） */}
      <section aria-label={t("いまの状況")} className="card space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-2xl font-bold text-ink">{regionName}</p>
            <p className="text-base text-slate-600">
              {loss
                ? t("妊娠が終わった日 {date}", { date: fmt(state.birth_date!, lang) })
                : state.birth_date
                  ? t("出産日 {date}", { date: fmt(state.birth_date, lang) })
                  : provisional
                    ? t("予定日 {date}（仮）", { date: fmt(state.due_date, lang) })
                    : t("予定日 {date}", { date: fmt(state.due_date, lang) })}
            </p>
          </div>
          <Link href="/navi" className="btn btn-quiet min-h-11 shrink-0 px-4 text-base">{t("変更")}</Link>
        </div>
        {!loss ? (
          <dl className="grid grid-cols-3 rounded-2xl bg-slate-50 py-3 text-center">
            <div>
              <dt className="text-sm text-slate-500">{t("いま")}</dt>
              <dd className={`${lang === "ja" ? "text-xl" : "text-lg leading-tight"} font-bold text-ink`}>{state.birth_date ? t("産後") : t("{week}週", { week: result.gestational_week })}</dd>
            </div>
            <div className="border-x border-slate-200">
              <dt className="text-sm text-slate-500">{t("のこり")}</dt>
              <dd className={`${lang === "ja" ? "text-xl" : "text-lg leading-tight"} font-bold text-ink`}>{t("{n}件", { n: journey.totalRemaining })}</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-500">{t("済み")}</dt>
              <dd className={`${lang === "ja" ? "text-xl" : "text-lg leading-tight"} font-bold text-emerald-700`}>{t("{n}件", { n: journey.totalDone })}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-base text-slate-700">{t("ゆっくりで大丈夫です。必要なときに見てください。")}</p>
        )}
      </section>

      {gate === "announced" && !unlocked && !loss ? (
        <p className="notice notice-info">
          {t("{date}から、「今週やること」は{free}件までどなたでも、その先は招待制になります。区の手続きの一覧は、これまでどおりどなたでも読めます。", { date: fmt(ACCESS_GATE.startsOn!, lang), free: ACCESS_GATE.freeItems })}{" "}
          <Link href="/contact#invite" className="link-inline">{t("招待について問い合わせる")}</Link>
        </p>
      ) : null}
      {provisional && !state.birth_date ? (
        <p className="notice notice-info">{t("予定日は仮です（{basis}）。病院で予定日がわかったら「変更」から直してください。", { basis: t(BASIS_LABEL[state.due_date_basis!]) })}</p>
      ) : null}
      {result.region_unverified ? (
        <p className="notice notice-info">
          {result.regions.some((r) => r.code === state.region_code) ? t("この区の情報は確認中です。") : t("この区の情報はまだありません。国と都の共通の手続きだけを出しています。")}
        </p>
      ) : null}

      {loss && rules.contacts.length > 0 ? (
        <section className="space-y-3">
          <SectionHeading icon="phone" tone="blue">{t("話せるところ")}</SectionHeading>
          <ContactList
            contacts={rules.contacts.filter((c) => /流産|死産|亡くされた|妊娠相談/.test(`${c.name}${c.topics ?? ""}`))}
            regionCode={state.region_code}
            regionName={regionName}
            showAll
            intro={t("気持ちのことも、手続きのことも、話せるところです。番号を押すと電話がかかります。急がなくて大丈夫です。")}
          />
        </section>
      ) : null}

      {/* 2. 次にやること（いちばん大きく1件だけ） */}
      {result.current ? (
        <ActionCard action={result.current} today={today} emphasized regionCode={state.region_code} state={state} week={state.birth_date ? null : result.gestational_week} rules={rules} onMark={mark} onSave={save} />
      ) : (
        <p className="notice notice-done">
          {loss ? t("いま出せる手続きは、すべて終わっています。") : t("いま出せる手続きは、すべて終わっています。新しい紙を受け取ったら「変更」から足してください。")}
        </p>
      )}

      {asking?.survey && !loss ? (
        <SurveyCard
          key={asking.stepId}
          survey={asking.survey}
          state={state}
          onSave={save}
          onClose={() => save({ ...state, surveys_closed: [...state.surveys_closed, asking.stepId] })}
        />
      ) : null}

      {/* 3. 期限が近いもの（東京アプリの「重要なお知らせ」の型） */}
      {soon.length > 0 ? (
        <section aria-labelledby="soon" className="card space-y-1 px-2 py-3">
          <h2 id="soon" className="px-3 text-lg font-bold text-ink">{t("期限が近いもの")}</h2>
          <ul>
            {soon.map(({ a, until }) => {
              const days = daysBetween(today, until);
              const urgent = days <= 30;
              return (
                <li key={a.step.id}>
                  <a href={`#step-${a.step.id}`} className="flex min-h-14 items-center gap-3 rounded-2xl px-3 py-2 hover:bg-slate-50">
                    <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${urgent ? "bg-amber-500" : "bg-indigo-500"}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-base leading-snug font-bold text-ink">{tx(a.step, "title")}</span>
                      <span className={`block text-base ${urgent ? "font-bold text-amber-800" : "text-slate-600"}`}>
                        {days >= 0 ? t("{date}まで（あと{days}日）", { date: fmtShort(until, lang), days }) : t("{date}まで（過ぎています）", { date: fmtShort(until, lang) })}
                      </span>
                    </span>
                    <Icon name="chevron" className="size-5 shrink-0 text-slate-400" />
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {/* 4. 機能のタイル（2列） */}
      <section aria-label={t("できること")} className="space-y-3">
        <TileGrid tiles={tiles} open={panel} onOpen={setPanel} />
        {panel === "calendar" ? (
          <Panel title={t("期限をカレンダーに入れる")} onClose={() => setPanel(null)}>
            <p className="text-base text-slate-700">{t("{n}件。期限の7日前にお知らせします。", { n: events.length })}</p>
            <button type="button" onClick={() => downloadIcs(icsOf(events))} className="btn btn-primary w-full">
              <Icon name="download" className="size-6" />
              {t("まとめてカレンダーに入れる")}
            </button>
            <Disclosure summary={t("入れ方（Google・iPhone・Outlook）")}>
              <ul className="list-disc space-y-1 pl-5">
                <li>{rich(t("<0>iPhone</0>: 保存したファイルを開き「すべて追加」。Googleカレンダーを使っている人は、追加先にGoogleを選べます。"), [(x) => <b key="0">{x}</b>])}</li>
                <li>{rich(t("<0>Android・パソコンのGoogleカレンダー</0>: calendar.google.com → 設定 → 「インポート／エクスポート」でファイルを選びます。"), [(x) => <b key="0">{x}</b>])}</li>
                <li>{rich(t("<0>1件ずつ</0>: 各手続きの「やり方・窓口を見る」の中の「Googleカレンダーに入れる」から入れられます。"), [(x) => <b key="0">{x}</b>])}</li>
              </ul>
              <p className="text-base text-slate-600">{loss ? "" : state.birth_date ? t("出産後30日に「届いた紙を足す」の予定も入ります。") : t("出産予定日に「出産日を入れる」の予定も入ります。")}{t("カレンダーへはあなたの端末から直接渡します。Tsugirakuのサーバーには送りません。")}</p>
            </Disclosure>
          </Panel>
        ) : null}
        {panel === "docs" ? (
          <Panel title={t("もらった紙を調べる")} onClose={() => setPanel(null)}>
            <DocumentGuide documents={rules.documents} steps={rules.steps} regionCode={state.region_code} />
          </Panel>
        ) : null}
        {panel === "contacts" ? (
          <Panel title={t("困ったら、ここに聞く")} onClose={() => setPanel(null)}>
            <ContactList contacts={rules.contacts} regionCode={state.region_code} regionName={regionName} />
          </Panel>
        ) : null}
      </section>

      {/* 5. 全体マップ */}
      {!loss ? (
        <section aria-labelledby="map" className="space-y-3">
          <h2 id="map" className="h-section">{t("全体マップ")}</h2>
          <JourneyMap journey={journey} weekLabel={weekLabel} />
        </section>
      ) : null}

      {/* 6. このあとの手続き（全部） */}
      {result.upcoming.length > 0 ? (
        <section aria-labelledby="later" className="space-y-3">
          <h2 id="later" className="h-section">{t("このあとの手続き（{n}件）", { n: result.upcoming.length })}</h2>
          {/* 鍵がかかっているあいだは1件しか出ないので、絞り込みは出さない */}
          {locked ? null : (
          <div role="group" aria-label={t("担当で絞る")} className="flex gap-1 rounded-full bg-slate-200/70 p-1">
            {(["all", "partner", "mother"] as const).map((w) => (
              <button key={w} type="button" aria-pressed={whoFilter === w} onClick={() => setWhoFilter(w)} className={segment(whoFilter === w)}>
                {w === "all" ? t("全員") : w === "partner" ? t("パートナー") : t("本人")}
              </button>
            ))}
          </div>
          )}
          {(() => {
            const present = new Set(upcomingOpen.flatMap((a) => classifyApplyTo(a.step.channel, a.step.region_code)));
            if (present.size < 2) return null;
            const options: (ApplyTo | "all")[] = ["all", ...(["ward", "tokyo", "national", "employer", "facility"] as ApplyTo[]).filter((k) => present.has(k))];
            return (
              <label className="block text-base">
                <span className="sr-only">{t("窓口で絞る")}</span>
                <select className="field mt-0" value={applyTo} onChange={(e) => setApplyTo(e.target.value as ApplyTo | "all")}>
                  {options.map((k) => <option key={k} value={k}>{k === "all" ? t("すべての窓口") : t(APPLY_TO_LABEL[k])}</option>)}
                </select>
              </label>
            );
          })()}
          {upcomingOpen.filter((a) => applyTo === "all" || classifyApplyTo(a.step.channel, a.step.region_code).includes(applyTo)).filter((a) => whoFilter === "all" || whoOf(a.step, state.assignments).who === whoFilter || (whoFilter === "partner" && whoOf(a.step, state.assignments).who === "either")).map((a) => <ActionCard key={a.step.id} action={a} today={today} emphasized={false} regionCode={state.region_code} state={state} week={state.birth_date ? null : result.gestational_week} rules={rules} onMark={mark} onSave={save} />)}
          {locked && upcomingHidden.length > 0 ? <InviteGate hidden={upcomingHidden.length} soon={hiddenSoon} regionCode={state.region_code} redeem={redeem} ended={ended} /> : null}
        </section>
      ) : null}

      {/* 7. 終わったもの（開閉） */}
      {finished.length > 0 ? (
        <Disclosure summary={t("終わったもの（{n}件）", { n: finished.length })}>
          <ul className="space-y-2">
            {finished.map((p) => (
              <li key={p.step_id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 text-base last:border-0">
                <span className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={p.status === "done" ? "done" : "na"} />
                  <span>{tx(stepById.get(p.step_id)!, "title")}</span>{p.reason ? <span className="block text-slate-600">{t("理由: {reason}", { reason: t(naLabel(p.reason)) })}</span> : null}
                </span>
                <button type="button" onClick={() => save(clearStep(state, p.step_id))} className="btn btn-quiet min-h-11 text-base">
                  {t("元に戻す")}
                </button>
              </li>
            ))}
          </ul>
        </Disclosure>
      ) : null}
    </div>
  );
}
