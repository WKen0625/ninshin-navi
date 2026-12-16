"use client";

import { gateStatus, isLocked } from "@/lib/access";
import { InviteGate } from "./InviteGate";
import { useAccess } from "./useAccess";
import { useEffect, useMemo, useState } from "react";
import { DOCUMENT_FROM_LABEL, FORM_FROM_LABEL, type ApplyGuide } from "@/lib/apply-guide";
import { applyWindowOf } from "@/lib/apply-window";
import { classifyApplyTo, type ApplyTo } from "@/lib/apply-to";
import { judgeItems, listBenefitSteps, type BenefitItem } from "@/lib/benefit";
import { tx, type WithTr } from "@/lib/data-i18n-core";
import { type Check, type EligibilityStatus } from "@/lib/eligibility";
import { toFamily, type FamilyState } from "@/lib/family-state";
import type { Lang } from "@/lib/i18n";
import { apiUrl } from "@/lib/lang-href";
import { amountOf } from "@/lib/money";
import { expandHeldDocuments } from "@/lib/next-actions";
import type { MoneyData, Rules } from "@/lib/rules";
import { fmtDate, rich, tk, yen, type T } from "@/lib/ui-i18n";
import { wardNameIn } from "@/lib/wards";
import { EmptyState } from "./EmptyState";
import Link from "./LangLink";
import { ApplyToChips, ApplyWindowBox, isApplication } from "./ApplyWindow";
import { CounterGrid } from "./CounterGrid";
import { Disclosure } from "./Disclosure";
import { Icon, IconTile, SectionHeading, type Tone } from "./Icon";
import { RequestLink } from "./RequestLink";
import { SourceLink } from "./SourceLink";
import { StatusBadge } from "./StatusBadge";
import { useLang, useT } from "./UiLang";
import { todayLocal, useFamilyState } from "./useFamilyState";

const STATUS_TONE: Record<EligibilityStatus, Tone> = { eligible: "green", check: "amber", not_eligible: "slate" };
const CHECK_MARK: Record<Check, string> = { yes: "✓", no: "✕", unknown: "？" };
const CHECK_CLASS: Record<Check, string> = { yes: "border-emerald-200 bg-emerald-50 text-emerald-800", no: "border-slate-300 bg-slate-100 text-slate-600", unknown: "border-amber-200 bg-amber-50 text-amber-800" };

/** 「あなたの答え」の短い表示（日本語の文。画面で t() に通す） */
function answersOf(p: FamilyState["preferences"]): string[] {
  const ins = { employer: tk("勤務先の健康保険"), national: tk("国民健康保険"), none: tk("健康保険なし"), unknown: tk("健康保険: わからない") }[p.insurance ?? "unknown"];
  const work = { employee: tk("会社員・公務員"), self_employed: tk("自営業・フリーランス"), not_working: tk("働いていない"), unknown: tk("働き方: わからない") }[p.work ?? "unknown"];
  const out = [ins, work];
  if (p.single_parent) out.push(tk("ひとり親"));
  if ((p.children ?? 1) >= 2) out.push(tk("双子以上"));
  if (p.epidural === "yes" || p.epidural === "yes_24h") out.push(tk("無痛分娩を希望"));
  if (p.satogaeri) out.push(tk("里帰り"));
  if (p.foreign_parent) out.push(tk("子は外国籍"));
  out.push({ under: tk("所得: 制限内の見込み"), over: tk("所得: 制限超の見込み"), unknown: tk("所得制限: わからない") }[p.income_limit ?? "unknown"]);
  return out;
}

/** 期限の日付。日本語は今までの書き方（「2026年11月09日」）のまま、外国語はその言語の書き方 */
const dateIn = (lang: Lang, d: string) => (lang === "ja" ? d.replace(/^(\d+)-(\d+)-(\d+)$/, "$1年$2月$3日") : fmtDate(lang, d));

/** 申請ガイドの行（助成か手続き）。訳は row の tr から読む */
type GuideRow = WithTr & { apply_guide?: ApplyGuide | null };

/** 申請ガイド（どこに・何を・用紙は）。無い項目は、従来の文章と出典で代用する */
function GuideBody({ owner, fallbackChannel, regionCode, sourceUrl }: { /** ガイドを持つ行（助成か手続き）。無ければ null */ owner: GuideRow | null; /** 従来の文章（日本語）と、その訳 */ fallbackChannel: { ja: string; shown: string } | null; regionCode: string; sourceUrl: string }) {
  const t = useT();
  const guide = owner?.apply_guide;
  const submit = guide?.submit_to ?? fallbackChannel?.ja ?? null;
  const submitShown = guide?.submit_to ? tx(owner, "apply_guide.submit_to") : (fallbackChannel?.shown ?? null);
  const targets = classifyApplyTo(submit, regionCode);
  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <p className="flex items-center gap-2 text-base font-bold text-ink"><Icon name="building" className="size-5 text-indigo-600" />{t("どこに出す")}</p>
        <ApplyToChips targets={targets} />
        {submitShown ? <p className="text-base">{submitShown}</p> : null}
        <p className="flex flex-wrap gap-x-4 text-base">
          {guide?.online_url ? <a href={guide.online_url} target="_blank" rel="noopener noreferrer" className="link">{t("電子申請のページを開く")}</a> : null}
          {guide?.by_mail === true ? <span className="text-slate-700">{t("郵送でも出せる")}</span> : guide?.by_mail === false ? <span className="text-slate-700">{t("郵送は不可")}</span> : null}
        </p>
      </div>
      <div className="space-y-1">
        <p className="flex items-center gap-2 text-base font-bold text-ink"><Icon name="document" className="size-5 text-indigo-600" />{t("何を出す")}</p>
        {guide?.documents && guide.documents.length > 0 ? (
          <ul className="space-y-1">
            {guide.documents.map((d, i) => (
              <li key={d.name} className="flex flex-wrap items-start gap-2 text-base">
                <span className="rounded-md border border-slate-300 bg-slate-50 px-1.5 font-bold text-slate-700">{t(DOCUMENT_FROM_LABEL[d.from])}</span>
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {d.url ? <a href={d.url} target="_blank" rel="noopener noreferrer" className="link-inline">{tx(owner, `apply_guide.documents.${i}.name`)}</a> : tx(owner, `apply_guide.documents.${i}.name`)}
                  {d.note ? <span className="block text-slate-600">{tx(owner, `apply_guide.documents.${i}.note`)}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-base text-slate-700">
            {rich(t("書類の一覧はまだ入っていません。<0>出典のページ</0>で確認してください。"), [
              (s) => <a key="0" href={sourceUrl} target="_blank" rel="noopener noreferrer" className="link-inline">{s}</a>,
            ])}
          </p>
        )}
      </div>
      <div className="space-y-1">
        <p className="flex items-center gap-2 text-base font-bold text-ink"><Icon name="pen" className="size-5 text-indigo-600" />{t("用紙はどこでもらう")}</p>
        {guide?.form ? (
          <p className="text-base">
            {guide.form.url ? <a href={guide.form.url} target="_blank" rel="noopener noreferrer" className="link-inline">{t(FORM_FROM_LABEL[guide.form.from])}</a> : t(FORM_FROM_LABEL[guide.form.from])}
            {guide.form.note ? <span className="block text-slate-600">{tx(owner, "apply_guide.form.note")}</span> : null}
          </p>
        ) : (
          <p className="text-base text-slate-700">{t("窓口か出典のページで確認してください。")}</p>
        )}
      </div>
      {guide?.how_to ? (
        <div className="space-y-1">
          <p className="flex items-center gap-2 text-base font-bold text-ink"><Icon name="next" className="size-5 text-indigo-600" />{t("手順")}</p>
          <p className="text-base whitespace-pre-line">{tx(owner, "apply_guide.how_to").replaceAll("  ", "\n")}</p>
        </div>
      ) : null}
    </div>
  );
}

function ItemCard({ item, state, rules, today, claimed, onClaim }: { item: BenefitItem; state: FamilyState; rules: Rules; today: string; claimed: boolean; onClaim: (v: boolean) => void }) {
  const t = useT();
  const lang = useLang();
  const family = toFamily(state);
  const expanded = { ...family, held_documents: expandHeldDocuments(family.held_documents, rules.documents) };
  const title = item.kind === "subsidy" ? item.subsidy.name : item.step.title;
  const shownTitle = item.kind === "subsidy" ? tx(item.subsidy, "name") : tx(item.step, "title");
  // 助成にガイドが無ければ、同じ制度の手続きのガイドで補う（訳もガイドを持つ行から読む）
  const guideOwner: GuideRow | null = item.kind === "subsidy" ? (item.subsidy.apply_guide ? item.subsidy : item.step?.apply_guide ? item.step : null) : item.step.apply_guide ? item.step : null;
  const fallback = item.kind === "subsidy" ? (item.subsidy.apply_via ?? item.step?.channel ?? null) : item.step.channel;
  const fallbackShown =
    item.kind === "subsidy"
      ? item.subsidy.apply_via != null ? tx(item.subsidy, "apply_via") : item.step?.channel != null ? tx(item.step, "channel") : null
      : item.step.channel != null ? tx(item.step, "channel") : null;
  const regionCode = item.kind === "subsidy" ? item.subsidy.region_code : item.step.region_code;
  const sourceUrl = item.kind === "subsidy" ? item.subsidy.source_url : item.step.source_url;
  const verifiedAt = item.kind === "subsidy" ? item.subsidy.verified_at : item.step.verified_at;
  const needsReview = item.kind === "subsidy" ? item.subsidy.needs_review : item.step.needs_review;
  const own = applyWindowOf(item.kind === "subsidy" ? item.subsidy : item.step, expanded, rules.documents, t);
  // 期限が助成に無く、手続きにあるときは手続きの期限を使う
  const window = item.kind === "subsidy" && item.step && !own.until ? { from: own.from ?? applyWindowOf(item.step, expanded, rules.documents, t).from, until: applyWindowOf(item.step, expanded, rules.documents, t).until } : own;
  const amount = item.kind === "subsidy" ? amountOf(item.subsidy, { children: state.preferences.children ?? 1, cost: null, lumpsum: null }) : null;
  const amountNote = item.kind === "subsidy" && item.subsidy.amount_note ? tx(item.subsidy, "amount_note") : null;
  const amountText = amount == null ? null : item.kind === "subsidy" && item.subsidy.amount_is_upper_limit ? t("最大{amount}", { amount: yen(lang, amount) }) : yen(lang, amount);
  const tone = STATUS_TONE[item.status];
  return (
    <article className={`card space-y-3 ${claimed ? "card-quiet opacity-70" : ""}`}>
      <div className="flex items-start gap-3">
        <IconTile name={item.kind === "subsidy" ? "money" : "document"} tone={tone} />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg leading-snug font-bold text-ink">{shownTitle}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-base">
            <StatusBadge status={item.status} />
            {amountText != null ? <span className="font-bold text-ink">{item.kind === "subsidy" && item.subsidy.kind === "recurring" ? t("{amount}／月", { amount: amountText }) : amountText}</span> : null}
          </p>
        </div>
      </div>
      {item.judgement.checks.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {item.judgement.checks.map((c) => (
            <li key={c.key} className={`rounded-md border px-2 py-0.5 text-base ${CHECK_CLASS[c.result]}`}>
              <span className="mr-1 font-bold">{CHECK_MARK[c.result]}</span>{t(c.label)}
            </li>
          ))}
        </ul>
      ) : item.status === "check" ? (
        <p className="text-base text-amber-800">{t("対象や金額が人によって違います。条件を読んで、窓口に確認してください。")}</p>
      ) : null}
      {window.from || window.until ? (
        <p className="flex items-start gap-2 text-base">
          <Icon name="clock" className="mt-1 size-5 shrink-0 text-amber-800" />
          <span>
            {window.until?.date ? (
              <span className="font-bold text-amber-900">
                {isApplication(title) || item.kind === "subsidy"
                  ? window.until.estimated
                    ? t("申請期限: {date}まで（推定）", { date: dateIn(lang, window.until.date) })
                    : t("申請期限: {date}まで", { date: dateIn(lang, window.until.date) })
                  : window.until.estimated
                    ? t("期限: {date}まで（推定）", { date: dateIn(lang, window.until.date) })
                    : t("期限: {date}まで", { date: dateIn(lang, window.until.date) })}
              </span>
            ) : window.until?.text ? <span className="font-bold text-amber-900">{window.until.text}</span> : null}
            {window.from?.text ? <span className={window.until ? "block text-slate-700" : "text-slate-700"}>{t("申請できる時期: {text}", { text: window.from.text })}</span> : null}
          </span>
        </p>
      ) : null}
      <Disclosure flush summary={t("どこに・何を・用紙は（申請の手順）")}>
        <GuideBody owner={guideOwner} fallbackChannel={fallback != null ? { ja: fallback, shown: fallbackShown ?? fallback } : null} regionCode={regionCode} sourceUrl={sourceUrl} />
        {item.kind === "subsidy" && item.subsidy.conditions ? <p className="text-base text-slate-700"><span className="font-bold">{t("条件:")} </span>{tx(item.subsidy, "conditions")}</p> : null}
        {item.kind === "subsidy" && item.step?.detail ? <p className="text-base text-slate-700"><span className="font-bold">{t("手続きの説明:")} </span>{tx(item.step, "detail")}</p> : null}
        {amountNote ? <p className="text-base text-slate-700"><span className="font-bold">{t("金額:")} </span>{amountNote}</p> : null}
        <ApplyWindowBox window={window} today={today} label="申請" />
        <SourceLink url={sourceUrl} verifiedAt={verifiedAt} needsReview={needsReview} />
      </Disclosure>
      {/* 「Tsugirakuチームに相談する」（lib/request-service.ts。手続きが分かるときは、その手続きの相談として送る） */}
      <RequestLink variant="row" step={item.step ?? null} targets={classifyApplyTo(fallback, regionCode)} regionCode={state.region_code} freeOnly={state.loss === true} />
      <label className="flex min-h-11 items-center gap-3 text-base">
        <input type="checkbox" className="check" checked={claimed} onChange={(e) => onClaim(e.target.checked)} />
        {t("申請した（この端末に記録）")}
      </label>
    </article>
  );
}

export function SubsidyNavi() {
  const t = useT();
  const lang = useLang();
  const { state, loaded, save } = useFamilyState();
  // 招待制（lib/access.ts）: この画面は、招待コードを入れた端末だけ。流産・死産のときは鍵をかけない
  const { loaded: accessLoaded, unlocked, ended, redeem } = useAccess();
  const today = todayLocal();
  const [data, setData] = useState<{ money: MoneyData; rules: Rules } | null>(null);
  const [failed, setFailed] = useState(false);
  const [showNot, setShowNot] = useState(false);
  const [counter, setCounter] = useState<ApplyTo | null>(null);
  const region = state?.region_code;

  useEffect(() => {
    if (!region) return;
    let stale = false;
    const get = (path: string) => fetch(apiUrl(`${path}?region=${region}`, lang)).then((r) => (r.ok ? r.json() : Promise.reject()));
    Promise.all([get("/api/money"), get("/api/rules")])
      .then(([money, rules]) => !stale && setData({ money, rules }))
      .catch(() => !stale && setFailed(true));
    return () => {
      stale = true;
    };
  }, [region, lang]);

  const items = useMemo(() => {
    if (!state || !data) return [];
    const family = toFamily(state);
    const steps = listBenefitSteps({ steps: data.rules.steps, regions: data.rules.regions, family });
    return judgeItems({ subsidies: data.money.subsidies, steps, preferences: state.preferences });
  }, [state, data]);

  if (!loaded || !accessLoaded) return <p className="text-base">{t("読み込み中…")}</p>;
  if (!state) {
    return <EmptyState icon="document" tone="violet" title={t("助成金Navi")} body={t("住んでいる区と予定日を入れると、もらえるお金と、どこに何を出すかが出ます。")} />;
  }
  if (isLocked({ status: gateStatus(todayLocal()), unlocked, loss: state.loss === true && state.birth_date != null })) {
    return (
      <div className="space-y-4">
        <h1 className="sr-only">{t("助成金Navi")}</h1>
        <InviteGate what="subsidies" hidden={0} soon={0} regionCode={state.region_code} redeem={redeem} ended={ended} />
      </div>
    );
  }
  if (failed) return <p className="notice notice-warn">{t("情報を読み込めませんでした。少し待ってから開き直してください。")}</p>;
  if (!data) return <p className="text-base">{t("読み込み中…")}</p>;

  const claimed = new Set(state.claimed ?? []);
  const targetsOf = (item: BenefitItem) => {
    const guide = item.kind === "subsidy" ? (item.subsidy.apply_guide ?? item.step?.apply_guide) : item.step.apply_guide;
    const text = guide?.submit_to ?? (item.kind === "subsidy" ? (item.subsidy.apply_via ?? item.step?.channel) : item.step.channel);
    return classifyApplyTo(text, item.kind === "subsidy" ? item.subsidy.region_code : item.step.region_code);
  };
  const counts: Record<ApplyTo, number> = { ward: 0, tokyo: 0, national: 0, employer: 0, facility: 0 };
  for (const item of items) if (item.status !== "not_eligible") for (const t of new Set(targetsOf(item))) counts[t]++;
  const visible = items.filter((i) => counter == null || targetsOf(i).includes(counter));
  const setClaimed = (id: string, v: boolean) => save({ ...state, claimed: v ? [...claimed, id] : [...claimed].filter((x) => x !== id) });
  const groups: { status: EligibilityStatus; items: BenefitItem[] }[] = (["eligible", "check", "not_eligible"] as const).map((status) => ({ status, items: visible.filter((i) => i.status === status) }));
  const answered = state.preferences.insurance && state.preferences.insurance !== "unknown";
  // 区の名前（日本語は保存した名前のまま）
  const ownRegion = data.rules.regions.find((r) => r.code === state.region_code);
  const regionName = lang === "ja" ? state.region_name : (wardNameIn(state.region_code, lang) ?? (ownRegion ? tx(ownRegion, "name") : state.region_name));

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <SectionHeading as="h1" icon="money" tone="green" className="text-[1.75rem]">{t("助成金Navi")}</SectionHeading>
        <p className="text-base text-gray-700">{t("{region}・もらえるお金と、保険料や医療費が減る手続き。あなたの答えから「対象かどうか」「どこに・何を出すか」を出します。", { region: regionName })}</p>
      </header>

      <section className="card card-ai space-y-2">
        <p className="text-base font-bold text-ink">{t("あなたの答え")}</p>
        <ul className="flex flex-wrap gap-2">
          {answersOf(state.preferences).map((a) => <li key={a} className="rounded-md border border-indigo-200 bg-white px-2 py-0.5 text-base text-indigo-900">{t(a)}</li>)}
        </ul>
        <p className="text-base">
          <Link href="/navi" className="link-inline">{t("入口で答えを直す")}</Link>
          {!answered ? <span className="block text-slate-600">{t("健康保険と働き方を答えると、「要確認」が減ります。")}</span> : null}
        </p>
      </section>

      <section className="space-y-2">
        <p className="text-base font-bold text-ink">{t("どこに行く（押すと絞れます）")}</p>
        <CounterGrid counts={counts} selected={counter} onSelect={setCounter} />
        {counter ? <p className="text-base text-slate-600">{t("{count}件を表示中。もう一度押すと全部に戻ります。", { count: visible.length })}</p> : null}
      </section>

      {groups.map(({ status, items: list }) =>
        list.length === 0 ? null : status === "not_eligible" ? (
          <section key={status} className="space-y-3">
            <button type="button" onClick={() => setShowNot((v) => !v)} className="btn btn-ghost" aria-expanded={showNot}>
              {showNot ? t("対象外を隠す") : t("対象外を見る（{count}件）", { count: list.length })}
            </button>
            {showNot ? list.map((item) => <ItemCard key={item.id} item={item} state={state} rules={data.rules} today={today} claimed={claimed.has(item.id)} onClaim={(v) => setClaimed(item.id, v)} />) : null}
          </section>
        ) : (
          <section key={status} className="space-y-3">
            <SectionHeading icon={status === "eligible" ? "checkCircle" : "help"} tone={STATUS_TONE[status]}>
              {status === "eligible" ? t("あなたが対象") : t("要確認（答えによっては対象）")}
              <span className="ml-2 text-base font-normal text-slate-600">{t("{count}件", { count: list.length })}</span>
            </SectionHeading>
            {list.map((item) => <ItemCard key={item.id} item={item} state={state} rules={data.rules} today={today} claimed={claimed.has(item.id)} onClaim={(v) => setClaimed(item.id, v)} />)}
          </section>
        ),
      )}

      <p className="notice notice-muted">
        {rich(t("判定は入口の答えから機械的に出した目安です。所得制限の金額は聞いていないので、「要確認」は窓口か出典のページで確かめてください。金額の計算は<0>お金</0>の画面、期限つきの一覧は<1>今週やること</1>にあります。"), [
          (s) => <Link key="0" href="/money" className="link-inline">{s}</Link>,
          (s) => <Link key="1" href="/todo" className="link-inline">{s}</Link>,
        ])}
      </p>
    </div>
  );
}
