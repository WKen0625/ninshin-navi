"use client";

import { gateStatus, isLocked } from "@/lib/access";
import { InviteGate } from "./InviteGate";
import { useAccess } from "./useAccess";
import { useEffect, useMemo, useState } from "react";
import { tx } from "@/lib/data-i18n-core";
import { periodIn } from "@/lib/facilities";
import { toFamily } from "@/lib/family-state";
import { apiUrl } from "@/lib/lang-href";
import { calculateMoney, schemesOf, type MoneyLine, type MoneyResult } from "@/lib/money";
import { expandHeldDocuments } from "@/lib/next-actions";
import type { MoneyData, Rules } from "@/lib/rules";
import { classifyApplyTo } from "@/lib/apply-to";
import { yen } from "@/lib/ui-i18n";
import { wardNameIn } from "@/lib/wards";
import { EmptyState } from "./EmptyState";
import { ApplyToChips, ApplyWindowBox } from "./ApplyWindow";
import { RequestLink } from "./RequestLink";
import { FeedbackLink } from "./FeedbackLink";
import { SectionHeading } from "./Icon";
import { MoneyChart } from "./MoneyChart";
import { SourceLink } from "./SourceLink";
import { useLang, useT } from "./UiLang";
import { todayLocal, useFamilyState } from "./useFamilyState";

const field = "field";

function Line({ line, sign, today }: { line: MoneyLine; sign: "−" | "＋" | ""; today: string }) {
  const t = useT();
  const lang = useLang();
  const s = line.subsidy;
  const amount = line.amount_yen == null ? "" : `${sign}${yen(lang, line.amount_yen)}`;
  const upTo = s.amount_is_upper_limit ? t("最大 {amount}", { amount }) : amount;
  return (
    <li className="card space-y-1">
      {/* 名前の下に金額（横に並べない。金額の文字が長いと、名前の列が細くなって縦長になる） */}
      <p className="text-base font-bold text-ink">{tx(s, "name")}</p>
      <p className="text-xl font-bold text-ink">
        {line.amount_yen == null
          ? line.needs_facility
            ? t("施設を選ぶと計算します")
            : t("金額は人による")
          : s.kind === "recurring"
            ? t("{amount}（くり返し受け取る）", { amount: upTo })
            : upTo}
      </p>
      {s.amount_note ? <p className="text-base text-gray-700">{tx(s, "amount_note")}</p> : null}
      {s.conditions ? <p className="text-base text-gray-700">{t("条件: {text}", { text: tx(s, "conditions") })}</p> : null}
      {s.apply_via ? <ApplyToChips targets={classifyApplyTo(s.apply_via, s.region_code)} detail={tx(s, "apply_via")} /> : null}
      {s.taxable ? <p className="text-base text-gray-700">{t("税金: 課税の対象です。")}</p> : null}
      <ApplyWindowBox window={line.window} today={today} />
      <SourceLink url={s.source_url} verifiedAt={s.verified_at} needsReview={s.needs_review} />
      {/* 申請が要る行には「Tsugirakuチームに相談する」（lib/request-service.ts。区は端末の入力から分かる） */}
      {line.window.from || line.window.until ? <RequestLink variant="row" /> : null}
    </li>
  );
}

function SchemeResult({ result, facilityName, periodTr, today }: { result: MoneyResult; facilityName: string | null; /** 費用の期間の訳（データの tr。無ければ null） */ periodTr: string | null; today: string }) {
  const t = useT();
  const lang = useLang();
  const isNew = result.scheme === "new_scheme";
  const period = result.cost ? periodIn(lang, result.cost.source.period, periodTr) : null;
  return (
    <section className="space-y-4">
      <h2 className="h-section">
        {isNew ? t("新しい制度（分娩費用を保険でまかなう制度）の場合") : t("いまの制度（出産育児一時金 50万円）の場合")}
      </h2>

      {isNew ? (
        <p className="notice notice-info">{t("新しい制度の金額はまだ決まっていないため、計算はしません。決まっている内容だけを下に出します。")}</p>
      ) : (
        <>
          <div className="card space-y-1">
            <div className="flex items-baseline justify-between gap-3 text-base">
              <span className="font-bold">{facilityName ? t("出産にかかる費用（{name}）", { name: facilityName }) : t("出産にかかる費用")}</span>
              <span className="shrink-0 font-bold">{result.cost ? yen(lang, result.cost.yen) : "—"}</span>
            </div>
            {result.cost ? (
              <>
                <p className="text-base text-gray-700">
                  {t("出産なび（厚生労働省）の{basis}。", { basis: result.cost.basis === "median" ? t("中央値（まん中の人の額）") : t("平均値（この施設は中央値が公表されていません）") })}
                  {period ? t("{period}の請求データ。", { period }) : ""}
                  {t("一時金を引く前の額で、保険診療を行った分娩は含みません。")}
                  {result.cost.basis === "median" && result.cost.source.total_avg_yen != null ? t("平均値は{amount}。", { amount: yen(lang, result.cost.source.total_avg_yen) }) : ""}
                </p>
                <SourceLink url={result.cost.source.source_url} verifiedAt={result.cost.source.verified_at} />
              </>
            ) : (
              <p className="text-base text-gray-700">{facilityName ? t("この施設の費用データはまだありません。") : t("施設を選ぶと、出産なびの費用が入ります。")}</p>
            )}
          </div>
          <MoneyChart result={result} />
          <ul className="space-y-2">{result.at_counter.map((l) => <Line key={l.subsidy.id} line={l} sign="−" today={today} />)}</ul>
          {result.pay_at_counter_yen != null ? (
            <p className="notice notice-muted flex items-baseline justify-between gap-3 font-bold">
              <span>{t("退院のとき窓口で払う目安")}</span>
              <span>{yen(lang, result.pay_at_counter_yen)}</span>
            </p>
          ) : null}
        </>
      )}

      {result.cash_later.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-base font-bold">{t("あとから申請して受け取るお金（合計 {amount}）", { amount: yen(lang, result.cash_later_total_yen) })}</h3>
          <ul className="space-y-2">{result.cash_later.map((l) => <Line key={l.subsidy.id} line={l} sign="＋" today={today} />)}</ul>
        </div>
      ) : null}

      {result.net_yen != null ? (
        <div className="card card-hero">
          <p className="flex items-baseline justify-between gap-3 text-xl font-bold">
            <span>{t("実際の負担の目安")}</span>
            <span>{yen(lang, Math.max(0, result.net_yen))}</span>
          </p>
          <p className="mt-1 text-base text-gray-700">
            {result.cash_later.some((l) => l.subsidy.amount_is_upper_limit)
              ? t("窓口で払う目安 − あとから受け取る合計（「最大」の助成は上限額で計算）。申請しないと受け取れません。実際の請求額は、お産の経過や部屋の種類で変わります。")
              : t("窓口で払う目安 − あとから受け取る合計。申請しないと受け取れません。実際の請求額は、お産の経過や部屋の種類で変わります。")}
            {result.net_yen < 0 ? t("受け取る合計のほうが{amount}多くなります。", { amount: yen(lang, -result.net_yen) }) : ""}
          </p>
        </div>
      ) : null}

      {result.not_counted.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-base font-bold">{t("上の計算に入れていないもの（毎月の給付・条件つき）")}</h3>
          <ul className="space-y-2">{result.not_counted.map((l) => <Line key={l.subsidy.id} line={l} sign="" today={today} />)}</ul>
        </div>
      ) : null}
    </section>
  );
}

export function MoneyView() {
  const t = useT();
  const lang = useLang();
  const { state, loaded, save } = useFamilyState();
  // 招待制（lib/access.ts）: この画面は、招待コードを入れた端末だけ。流産・死産のときは鍵をかけない
  const { loaded: accessLoaded, unlocked, ended, redeem } = useAccess();
  const today = todayLocal();
  const [data, setData] = useState<{ money: MoneyData; rules: Rules } | null>(null);
  const [failed, setFailed] = useState(false);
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

  const facility = data?.money.facilities.find((f) => f.id === state?.preferences.facility_id) ?? null;
  const children = state?.preferences.children ?? 1;
  const wantsEpidural = state?.preferences.epidural === "yes" || state?.preferences.epidural === "yes_24h";

  const results = useMemo(() => {
    if (!state || !data) return [];
    const family = toFamily(state);
    const expanded = { ...family, held_documents: expandHeldDocuments(family.held_documents, data.rules.documents) };
    return schemesOf(facility).map((scheme) =>
      calculateMoney({ scheme, facility, subsidies: data.money.subsidies, family: expanded, documents: data.rules.documents, children, wantsEpidural, singleParent: state.preferences.single_parent === true }, t),
    );
  }, [state, data, facility, children, wantsEpidural, t]);

  if (!loaded || !accessLoaded) return <p className="text-base">{t("読み込み中…")}</p>;
  if (!state) {
    return <EmptyState icon="money" tone="green" title={t("お金の見通し")} body={t("住んでいる区と予定日を入れると、出産にかかる費用から、もらえるお金を引いた目安が出ます。")} />;
  }
  if (isLocked({ status: gateStatus(todayLocal()), unlocked, loss: state.loss === true && state.birth_date != null })) {
    return (
      <div className="space-y-4">
        <h1 className="sr-only">{t("お金の見通し")}</h1>
        <InviteGate what="money" hidden={0} soon={0} regionCode={state.region_code} redeem={redeem} ended={ended} />
      </div>
    );
  }
  if (failed) return <p className="notice notice-warn">{t("情報を読み込めませんでした。少し待ってから開き直してください。")}</p>;
  if (!data) return <p className="text-base">{t("読み込み中…")}</p>;

  const ownRegion = data.rules.regions.find((r) => r.code === state.region_code);
  // 区の名前（日本語は保存した名前のまま）
  const regionName = lang === "ja" ? state.region_name : (wardNameIn(state.region_code, lang) ?? (ownRegion ? tx(ownRegion, "name") : state.region_name));
  const facilityName = facility ? tx(facility, "name") : null;
  const setPref = (patch: Partial<typeof state.preferences>) => save({ ...state, preferences: { ...state.preferences, ...patch } });

  return (
    <div className="space-y-6">
      {state.loss && state.birth_date ? <p className="notice notice-muted">{t("妊娠を終えた設定になっています。出産費用の計算は表示していません。出産育児一時金（妊娠12週以後の流産・死産も対象）は「今週やること」に出ています。")}</p> : null}
      <header className="space-y-1">
        <SectionHeading as="h1" icon="money" tone="green" className="text-[1.75rem]">{t("お金")}</SectionHeading>
        <p className="text-base text-gray-700">{t("{region}・出産にかかる費用から、もらえるお金を引いた目安です。", { region: regionName })}</p>
      </header>

      {ownRegion?.status !== "verified" ? (
        <p className="notice notice-info">
          {ownRegion ? t("この市区町村の情報は確認中です。") : t("この市区町村の情報はまだありません。国と都道府県の制度だけを表示しています。")}
        </p>
      ) : null}

      <section className="space-y-3">
        <label className="block text-base">
          {t("出産する（したい）施設")}
          <select className={field} value={facility?.id ?? ""} onChange={(e) => setPref({ facility_id: e.target.value || null })} disabled={data.money.facilities.length === 0}>
            <option value="">{data.money.facilities.length === 0 ? t("この市区町村の施設データはまだありません") : t("まだ決めていない")}</option>
            {data.money.facilities.map((f) => <option key={f.id} value={f.id}>{tx(f, "name")}</option>)}
          </select>
        </label>
        {facility?.needs_review ? <p className="text-base text-info">{t("この施設の情報は一部確認中です。")}</p> : null}
        <label className="block text-base">
          {t("おなかの赤ちゃんの人数")}
          <select className={field} value={children} onChange={(e) => setPref({ children: Number(e.target.value) })}>
            <option value={1}>{t("1人")}</option>
            <option value={2}>{t("2人（双子）")}</option>
            <option value={3}>{t("3人")}</option>
          </select>
        </label>
        <label className="block text-base">
          {t("無痛分娩（麻酔で痛みをやわらげるお産）")}
          <select className={field} value={state.preferences.epidural} onChange={(e) => setPref({ epidural: e.target.value as typeof state.preferences.epidural })}>
            <option value="undecided">{t("まだ決めていない")}</option>
            <option value="yes">{t("希望する")}</option>
            <option value="yes_24h">{t("希望する。24時間対応の病院を希望する")}</option>
            <option value="no">{t("希望しない")}</option>
          </select>
        </label>
        {wantsEpidural && facility && facility.tokyo_epidural_subsidy_target === false ? (
          <p className="notice notice-warn">{t("この施設は、都道府県の無痛分娩の助成の「対象医療機関」の一覧に載っていません。助成を受けられない可能性があります。施設と都道府県の窓口に確認してください。")}</p>
        ) : null}
        {wantsEpidural ? <p className="text-base text-gray-700">{t("無痛分娩の費用は施設ごとに違い、下の「出産にかかる費用」に上乗せになる場合があります。")}</p> : null}
      </section>

      {(state.loss && state.birth_date ? [] : results).map((r) => <SchemeResult key={r.scheme} result={r} facilityName={facilityName} periodTr={facility && r.cost ? (facility.tr?.[`costs.${facility.costs.indexOf(r.cost.source)}.period`] ?? null) : null} today={today} />)}
      <FeedbackLink target="screen:money" regionCode={state.region_code} />
    </div>
  );
}
