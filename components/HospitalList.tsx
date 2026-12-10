"use client";

import { useEffect, useMemo, useState } from "react";
import { addBooking, bookingsFor, countBookings, removeBooking, type BookingRecord } from "@/lib/archive";
import { toFamily } from "@/lib/family-state";
import { tx, txn } from "@/lib/data-i18n-core";
import { listFacilities, periodIn, type FacilityItem } from "@/lib/facilities";
import { lookupPostal, nearestStation, PREFERENCE_MINUTES, travelTo, type NearestStation, type PostalTable, type StationRow, type Travel } from "@/lib/geo";
import { gestationalWeek } from "@/lib/next-actions";
import type { Lang } from "@/lib/i18n";
import { apiUrl } from "@/lib/lang-href";
import type { HospitalData } from "@/lib/rules";
import type { Survey } from "@/lib/surveys";
import { fmtDate, rich, yen, type T } from "@/lib/ui-i18n";
import { wardNameIn } from "@/lib/wards";
import { EmptyState } from "./EmptyState";
import Link from "./LangLink";
import { Disclosure } from "./Disclosure";
import { SectionHeading } from "./Icon";
import { FeedbackLink } from "./FeedbackLink";
import { SurveyCard } from "./SurveyCard";
import { SourceLink } from "./SourceLink";
import { RequestLink } from "./RequestLink";
import { StatusBadge } from "./StatusBadge";
import { useLang, useT } from "./UiLang";
import { todayLocal, useArchive, useFamilyState } from "./useFamilyState";

const fmt = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  return `${y}年${m}月${day}日`;
};
/** 日付。日本語は今までの書き方のまま、外国語はその言語の書き方 */
const dateIn = (lang: Lang, d: string) => (lang === "ja" ? fmt(d) : fmtDate(lang, d));
const yesNo = (t: T, v: boolean | null, yes: string, no: string) => (v == null ? t("未確認") : v ? yes : no);
/** 区の名前（日本語は保存した名前のまま） */
const regionIn = (lang: Lang, code: string, name: string) => (lang === "ja" ? name : (wardNameIn(code, lang) ?? name));

function DeadlineBox({ item }: { item: FacilityItem }) {
  const t = useT();
  const lang = useLang();
  const week = item.facility.booking_deadline_week_official;
  if (item.status === "after_birth") return null;
  if (item.status === "unknown") {
    return <p className="notice notice-muted"><StatusBadge status="unknown" className="mr-2" />{t("締切の週は公表されていません（または未確認です）。早めに施設へ電話で確認してください。")}</p>;
  }
  // 印（アイコン）は StatusBadge が持つので、枠は色だけ（notice-warn にすると印が2つ並ぶ）
  return (
    <p className="notice bg-amber-50 text-amber-900">
      <StatusBadge status={item.status === "passed" ? "overdue" : item.status === "this_week" ? "this_week" : "open"} label={item.status === "passed" ? t("公表の目安を過ぎています") : item.status === "this_week" ? t("今週が目安の週") : t("あと{n}週", { n: item.weeks_left ?? 0 })} className="mb-1" />
      <span className="block font-bold">
        {t("施設が公表している目安: 妊娠{week}週まで（{date}ごろ）", { week: week ?? "", date: dateIn(lang, item.deadline!) })}
      </span>
      <span className="block">
        {item.status === "passed"
          ? t("公表の目安を過ぎています。受け入れてもらえるか、施設へ電話で確認してください。")
          : item.status === "this_week"
            ? t("今週が目安の週です。")
            : t("あと{n}週です。", { n: item.weeks_left ?? 0 })}
      </span>
    </p>
  );
}

function FacilityCard({ item, travel, station, mine, chosen, regionCode, onChoose, onRecord }: { item: FacilityItem; travel: Travel | null; station: NearestStation | null; /** この施設への、あなた自身の記録（この端末） */ mine: BookingRecord[]; chosen: boolean; regionCode: string; onChoose: () => void; onRecord: (() => void) | null }) {
  const t = useT();
  const lang = useLang();
  const f = item.facility;
  const period = f.cost ? periodIn(lang, f.cost.period, f.tr?.["costs.0.period"]) : null;
  const map = f.lat != null && f.lng != null ? `https://www.google.com/maps/search/?api=1&query=${f.lat},${f.lng}` : null;
  return (
    <article className={`card space-y-3 ${chosen ? "card-selected" : ""}`}>
      <header>
        <h3 className="text-lg leading-snug font-bold text-ink">{tx(f, "name")}</h3>
        <p className="text-base text-gray-700">
          {txn(f, "facility_type") ?? t("種別は未確認")}
          {f.address ? `${lang === "ja" ? "・" : " · "}${tx(f, "address")}` : ""}
        </p>
        {station ? <p className="text-base text-gray-700">{t("最寄り駅の目安: {station}駅から直線で約{km}km", { station: station.name, km: station.km })}</p> : null}
      </header>

      <DeadlineBox item={item} />

      <p className="flex flex-wrap gap-x-4 gap-y-1 text-base">
        <span>{t("無痛: {value}", { value: yesNo(t, f.has_epidural, f.epidural_24h ? t("できる（24時間）") : t("できる"), t("なし")) })}</span>
        {travel ? <span>{t("自宅から約{km}km", { km: travel.km })}</span> : null}
        {f.cost ? <span>{t("費用の目安 {amount}", { amount: yen(lang, f.cost.yen) })}</span> : null}
      </p>

      <Disclosure flush summary={t("くわしく（予約のルール・費用・みんなの記録）")}>
      {f.booking_policy ? (
        <div>
          <p className="text-base"><span className="font-bold">{t("予約のルール:")} </span>{tx(f, "booking_policy")}</p>
          <SourceLink url={f.booking_source_url} verifiedAt={f.verified_at} fallback={t("施設")} />
        </div>
      ) : null}

      {/* 見出しの下に文章（横に並べない。スマホで文章の列が細くなるのを防ぐ） */}
      <dl className="facts">
        <div>
          <dt>{t("無痛分娩")}</dt>
          <dd>
            {yesNo(t, f.has_epidural, t("希望すればできる"), t("行っていない"))}
            {f.has_epidural ? t("（{value}）", { value: yesNo(t, f.epidural_24h, t("24時間対応"), t("24時間は対応していない")) }) : ""}
          </dd>
        </div>
        <div>
          <dt>{t("無痛分娩の助成")}</dt>
          <dd>{yesNo(t, f.tokyo_epidural_subsidy_target, t("都道府県の対象医療機関の一覧に載っている"), t("対象医療機関の一覧に載っていない"))}</dd>
        </div>
        {travel ? (
          <div>
            <dt>{t("自宅から")}</dt>
            <dd>
              {t("直線で約{km}km（目安{minutes}分）", { km: travel.km, minutes: travel.minutes })}
              {travel.within === false ? <span className="block text-slate-600">{t("希望の時間より遠い目安です")}</span> : null}
            </dd>
          </div>
        ) : null}
        <div>
          <dt>{t("費用の目安")}</dt>
          <dd>
            {f.cost
              ? period
                ? t("{amount}（出産なびの{basis}。一時金を引く前、{period}）", { amount: yen(lang, f.cost.yen), basis: f.cost.basis === "median" ? t("中央値") : t("平均値"), period })
                : t("{amount}（出産なびの{basis}。一時金を引く前）", { amount: yen(lang, f.cost.yen), basis: f.cost.basis === "median" ? t("中央値") : t("平均値") })
              : t("データなし")}
          </dd>
        </div>
        <div>
          <dt>{t("費用の制度")}</dt>
          <dd>{f.scheme === "lumpsum" ? t("出産育児一時金（50万円）") : f.scheme === "new_scheme" ? t("新しい制度") : t("どちらも選べる")}</dd>
        </div>
      </dl>

      {item.stat ? (
        <p className="notice notice-info">
          {t("同じ予定月の人の記録 {reports}件: 予約できた {booked}件／満枠・キャンセル待ち {full}件", { reports: item.stat.reports, booked: item.stat.booked, full: item.stat.full_or_wait })}
          {item.stat.median_week_booked != null ? t("／予約できた人が電話した週のまん中は妊娠{week}週", { week: item.stat.median_week_booked }) : ""}
          {item.stat.told_reports && item.stat.median_told_deadline_week != null ? (
            <span className="block">{t("施設から言われた締切のまん中: 妊娠{week}週まで（{count}件の記録）", { week: item.stat.median_told_deadline_week, count: item.stat.told_reports })}</span>
          ) : null}
          {item.stat.median_deposit_yen != null ? <span className="block">{t("分娩予約金のまん中: {amount}くらい", { amount: yen(lang, item.stat.median_deposit_yen) })}</span> : null}
          <span className="block text-slate-600">{t("利用者の記録の集計です。施設の公式の情報ではありません。")}</span>
        </p>
      ) : (
        <p className="text-base text-gray-600">{t("同じ予定月の人の記録は、まだありません。")}</p>
      )}

      <div className="flex flex-wrap gap-x-4">
        {f.website_url ? <a href={f.website_url} target="_blank" rel="noopener noreferrer" className="link">{t("施設のページ")}</a> : null}
        {map ? <a href={map} target="_blank" rel="noopener noreferrer" className="link">{t("地図で見る")}</a> : null}
      </div>
      <SourceLink url={f.source_url} verifiedAt={f.verified_at} needsReview={f.needs_review} fallback={t("施設")} />
      </Disclosure>

      {mine.length > 0 ? (
        <div className="notice notice-done space-y-1">
          <p className="font-bold">{t("あなたの記録（この端末）")}</p>
          <ul className="space-y-0.5">
            {mine.map((b, i) => (
              <li key={i}>{dateIn(lang, b.at)}: {b.summary || t("記録あり")}{b.sent ? "" : t("（運営には送っていません）")}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {onRecord ? (
        <button type="button" onClick={onRecord} className="btn btn-ghost w-full">
          {mine.length > 0 ? t("もう一度この施設に電話した結果を記録する") : t("この施設に電話した結果を記録する（任意）")}
        </button>
      ) : null}
      {/* 「Tsugirakuチームに相談する」（2026-12-07 運営者の指示「病院と締切のボタンの間にも相談ボタンを置いて」）。
          運営自身の無料の案内で、広告・製品ではない。案内だけ（無料）のあいだだけ出る（freeOnly）。病院のおすすめはしない（受付の「できないこと」） */}
      <RequestLink variant="button" about="booking" freeOnly regionCode={regionCode} />
      <button type="button" onClick={onChoose} aria-pressed={chosen} className={`btn w-full ${chosen ? "btn-primary" : "btn-ghost"}`}>
        {chosen ? t("この施設で「お金」を計算中") : t("この施設で「お金」を計算する")}
      </button>
      <div>
        <FeedbackLink target={`facilities:${f.id}`} regionCode={regionCode} />
      </div>
    </article>
  );
}

export function HospitalList() {
  const t = useT();
  const lang = useLang();
  const { state, loaded, save } = useFamilyState();
  const { archive, saveArchive } = useArchive();
  const [data, setData] = useState<HospitalData | null>(null);
  const [failed, setFailed] = useState(false);
  const [onlyEpidural, setOnlyEpidural] = useState<boolean | null>(null);
  const [onlyNear, setOnlyNear] = useState<boolean | null>(null);
  const [postalTable, setPostalTable] = useState<PostalTable | null>(null);
  const [stations, setStations] = useState<StationRow[] | null>(null);
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [recording, setRecording] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  // 「電話した結果」の質問（data/surveys.yaml の booking_result）。利用者の入力で、施設の予約の実態を溜めていく
  useEffect(() => {
    fetch(apiUrl("/api/surveys", lang))
      .then((r) => (r.ok ? r.json() : []))
      .then((list: Survey[]) => setSurvey(list.find((s) => s.target_table === "booking_reports") ?? null))
      .catch(() => {});
  }, [lang]);
  const today = todayLocal();
  const region = state?.region_code;

  useEffect(() => {
    if (!region) return;
    let stale = false;
    fetch(apiUrl(`/api/hospitals?region=${region}`, lang))
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: HospitalData) => !stale && setData(d))
      .catch(() => !stale && setFailed(true));
    return () => {
      stale = true;
    };
  }, [region, reload, lang]);

  // 郵便番号 → 位置。区の表だけを取りに行き、郵便番号は端末の中で照合する（設計原則5）
  const postal = state?.preferences.postal_code ?? null;
  useEffect(() => {
    if (!region || !postal) return;
    let stale = false;
    fetch(apiUrl(`/api/postal?region=${region}`, lang))
      .then((r) => (r.ok ? r.json() : null))
      .then((t: PostalTable | null) => !stale && setPostalTable(t))
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [region, postal, lang]);
  const home = useMemo(() => lookupPostal(postalTable, postal), [postalTable, postal]);
  // 駅の表（国土数値情報）。施設ごとの最寄り駅は端末の中で直線距離から出す
  useEffect(() => {
    let stale = false;
    fetch(apiUrl("/api/stations", lang))
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { stations: StationRow[] } | null) => !stale && d && setStations(d.stations))
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [lang]);
  const stationOf = useMemo(() => {
    const m = new Map<string, NearestStation | null>();
    for (const f of data?.facilities ?? []) m.set(f.id, nearestStation(f, stations));
    return m;
  }, [data, stations]);
  const distancePref = state?.preferences.distance ?? "any";

  // 入口で「無痛分娩を希望する」と答えた人は、最初から絞り込んでおく（外せる）
  const filter = onlyEpidural ?? (state?.preferences.epidural === "yes" || state?.preferences.epidural === "yes_24h");
  // 「24時間対応の病院を希望する」なら、24時間対応と確認できた施設だけにする（外せる）
  const only24h = filter && state?.preferences.epidural === "yes_24h";
  // 「自宅から30分／1時間」を選んだ人は、その目安に収まる施設に最初から絞る（外せる）。並びは変えない（おすすめ順にしない）
  const nearFilter = (onlyNear ?? true) && distancePref !== "any" && home != null;
  const travels = useMemo(() => {
    const m = new Map<string, Travel | null>();
    for (const f of data?.facilities ?? []) m.set(f.id, travelTo(home, f, distancePref));
    return m;
  }, [data, home, distancePref]);
  const items = useMemo(
    () =>
      state && data && !(state.loss && state.birth_date)
        ? listFacilities({ ...data, family: toFamily(state), today, onlyEpidural: filter })
            .filter((i) => !only24h || i.facility.epidural_24h === true)
            .filter((i) => !nearFilter || travels.get(i.facility.id)?.within !== false)
        : [],
    [state, data, today, filter, only24h, nearFilter, travels],
  );

  if (!loaded) return <p className="text-base">{t("読み込み中…")}</p>;
  if (!state) {
    return <EmptyState icon="hospital" tone="sky" title={t("病院と締切")} body={t("住んでいる区と予定日を入れると、区でお産ができる施設と、分娩予約の締切の目安が出ます。")} />;
  }
  if (failed) return <p className="notice notice-warn">{t("情報を読み込めませんでした。少し待ってから開き直してください。")}</p>;
  if (!data) return <p className="text-base">{t("読み込み中…")}</p>;
  const regionName = regionIn(lang, state.region_code, state.region_name);
  const facilityName = (id: string | null, name: string) => {
    const f = id ? data.facilities.find((x) => x.id === id) : null;
    return f ? tx(f, "name") : name;
  };

  return (
    <div className="space-y-6">
      {state.loss && state.birth_date ? (
        <p className="notice notice-muted">
          {rich(t("妊娠を終えた設定になっています。病院の締切は表示していません。設定は<0>入力を直す</0>で変えられます。"), [
            (s) => <Link key="0" href="/navi" className="link-inline">{s}</Link>,
          ])}
        </p>
      ) : null}
      <header className="space-y-1">
        <SectionHeading as="h1" icon="hospital" tone="sky" className="text-[1.75rem]">{t("病院と締切")}</SectionHeading>
        <p className="text-base text-gray-700">
          {state.birth_date
            ? t("{region}でお産ができる施設", { region: regionName })
            : t("{region}でお産ができる施設・いま妊娠{week}週", { region: regionName, week: gestationalWeek(state.due_date, today) })}
        </p>
        <p className="text-base text-gray-700">{t("並びは予約の締切が早い順（おすすめ順ではありません）。")}</p>
      </header>

      {data.facilities.length === 0 ? (
        <p className="notice notice-info">
          {t("この市区町村の施設の情報はまだありません。厚生労働省の「出産なび」で探せます。")}
          <a href="https://birth-navi.mhlw.go.jp/" target="_blank" rel="noopener noreferrer" className="link ml-1">{t("出産なびを開く")}</a>
        </p>
      ) : (
        <>
          <label className="flex min-h-11 items-center gap-3 text-base">
            <input type="checkbox" className="check" checked={filter} onChange={(e) => setOnlyEpidural(e.target.checked)} />
            {only24h
              ? t("無痛分娩ができると確認できた施設だけ（24時間対応）（{count}件を表示中）", { count: items.length })
              : t("無痛分娩ができると確認できた施設だけ（{count}件を表示中）", { count: items.length })}
          </label>
          {distancePref !== "any" ? (
            home ? (
              <label className="flex min-h-11 items-center gap-3 text-base">
                <input type="checkbox" className="check" checked={nearFilter} onChange={(e) => setOnlyNear(e.target.checked)} />
                {t("自宅から{minutes}分以内の目安に収まる施設だけ（郵便番号からの直線距離で計算。道路や電車の経路は見ていません）", { minutes: PREFERENCE_MINUTES[distancePref] })}
              </label>
            ) : postal && postalTable ? (
              <p className="notice notice-muted">{t("郵便番号 {postal} の位置が{region}の中に見つかりませんでした。時間の目安は出せません。", { postal, region: regionName })}</p>
            ) : null
          ) : null}
          <section className="space-y-4">
            {items.map((item) =>
              recording === item.facility.id && survey ? (
                <SurveyCard
                  key={`record-${item.facility.id}`}
                  survey={survey}
                  state={state}
                  facilityId={item.facility.id}
                  onSave={save}
                  onSaved={() => setReload((n) => n + 1)}
                  onRecorded={(record) => saveArchive(addBooking(archive, { due_date: state.due_date, region_code: state.region_code, region_name: state.region_name }, record))}
                  onClose={() => setRecording(null)}
                />
              ) : (
              <FacilityCard
                key={item.facility.id}
                item={item}
                travel={travels.get(item.facility.id) ?? null}
                station={stationOf.get(item.facility.id) ?? null}
                mine={bookingsFor(archive, state.due_date, item.facility.id)}
                onRecord={survey ? () => setRecording(item.facility.id) : null} // 出産後の人も、記憶で記録できる
                chosen={state.preferences.facility_id === item.facility.id}
                regionCode={state.region_code}
                onChoose={() => save({ ...state, preferences: { ...state.preferences, facility_id: item.facility.id } })}
              />
              ),
            )}
          </section>
          <Disclosure summary={t("この一覧の出どころ")}>
            <p>{t("施設の基本情報と費用: 厚生労働省「出産なび」。無痛分娩は施設の自己申告で、実際に受けられるかは施設の判断です。")}</p>
          </Disclosure>
        </>
      )}

      {countBookings(archive) > 0 ? (
        <section className="space-y-3">
          <SectionHeading icon="pin" tone="slate">{t("記録した施設（この端末のアーカイブ）")}</SectionHeading>
          <p className="text-base text-gray-700">{t("予約を試した施設の記録です。妊娠ごと（予定日ごと）にまとめて、この端末にずっと残ります。次の妊娠のときも、ここで読み返せます。")}</p>
          {archive.pregnancies.map((p) => (
            <div key={p.due_date} className="card card-quiet space-y-2">
              <p className="font-bold text-ink">
                {t("予定日 {date}・{region}", { date: dateIn(lang, p.due_date), region: regionIn(lang, p.region_code, p.region_name || p.region_code) })}
                {p.due_date === state.due_date ? t("（いまの妊娠）") : ""}
              </p>
              <ul className="space-y-1 text-base">
                {p.bookings.map((b, i) => (
                  <li key={i} className="flex flex-wrap items-start justify-between gap-2">
                    <span>
                      <span className="font-bold">{facilityName(b.facility_id, b.facility_name)}</span>
                      <span className="block text-gray-700">{dateIn(lang, b.at)}: {b.summary || t("記録あり")}{b.sent ? "" : t("（運営には送っていません）")}</span>
                    </span>
                    <button type="button" onClick={() => saveArchive(removeBooking(archive, p.due_date, i))} className="inline-flex min-h-11 items-center text-base text-slate-500 underline decoration-slate-300 underline-offset-4">{t("消す")}</button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="text-base text-gray-600">{t("端末のブラウザのデータを消すと、このアーカイブも消えます。運営に送った記録を消すには「記録と同意」の画面へ。")}</p>
        </section>
      ) : null}
    </div>
  );
}
