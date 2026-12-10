"use client";

import { useEffect, useMemo, useState } from "react";
import { tx } from "@/lib/data-i18n-core";
import { BASIS_LABEL, estimateDueDate, type DueDateBasis } from "@/lib/due-date";
import { setSelectedDocuments, type FamilyState, type Preferences } from "@/lib/family-state";
import type { Lang } from "@/lib/i18n";
import { apiUrl } from "@/lib/lang-href";
import type { DocumentDef } from "@/lib/next-actions";
import type { Rules } from "@/lib/rules";
import { normalizePostal } from "@/lib/geo";
import { fmtDate, rich, tk } from "@/lib/ui-i18n";
import { wardNameIn } from "@/lib/wards";
import { DocumentGuide } from "./DocumentGuide";
import { DocumentPicker } from "./DocumentPicker";
import { Disclosure } from "./Disclosure";
import { Icon } from "./Icon";
import Link from "./LangLink";
import { useLang, useT } from "./UiLang";
import { todayLocal, useFamilyState } from "./useFamilyState";

type Area = { contact: string; label: string; municipalities: { code: string; name: string; prefecture: string }[] };

const PHASE_ORDER = ["pre_notification", "notification", "pregnancy", "birth", "postpartum"];
const field = "field";
/** 名前の並べ方。日本語は今までどおりの区切り（「、」など）、中国語は「、」、ほかは「, 」（訳の辞書は、日本語の文字を含む文だけを扱うので、区切りは言語で決める） */
const joinIn = (lang: Lang, items: string[], jaSep = "、") => items.join(lang === "ja" ? jaSep : lang === "zh" ? "、" : ", ");
/** 対象地域の名前（data/service-area.yaml の label）。訳して出すための表（無い名前はそのまま t に渡す） */
const AREA_LABEL: Record<string, string> = { 東京23区: tk("東京23区"), 東京23区と横浜市: tk("東京23区と横浜市") };

/** 入力の5段階（東京アプリの本人確認の流れの型: 1画面に1つ、番号つきの進み具合、最後に確認） */
const STEPS = [
  { title: tk("住んでいる区"), lead: tk("区の手続きと窓口を出すために使います。") },
  { title: tk("出産予定日"), lead: tk("期限の日付を計算するために使います。") },
  { title: tk("いま手元にある紙"), lead: tk("病院や区でもらった紙です。何もなければ「まだ紙がない」を選んでください。") },
  { title: tk("希望とあなたのこと"), lead: tk("任意です。わからなければ、そのまま「次へ」で大丈夫です。") },
  { title: tk("入力した内容の確認"), lead: tk("まちがいがないか確かめてください。") },
] as const;

const EPIDURAL_LABEL: Record<Preferences["epidural"], string> = { undecided: tk("まだ決めていない"), yes: tk("希望する"), yes_24h: tk("希望する（24時間対応）"), no: tk("希望しない") };

/** 番号つきの進み具合（済んだ段階はチェック、いまの段階は塗りつぶし） */
function Stepper({ current, total }: { current: number; total: number }) {
  const t = useT();
  return (
    <ol className="flex items-center" aria-label={t("{total}段階のうち{current}段階目", { total, current: current + 1 })}>
      {Array.from({ length: total }, (_, i) => (
        <li key={i} className="flex flex-1 items-center last:flex-none" aria-current={i === current ? "step" : undefined}>
          <span className={`grid size-9 shrink-0 place-items-center rounded-full text-base font-bold ${i < current ? "bg-indigo-100 text-indigo-700" : i === current ? "bg-indigo-700 text-white" : "border-2 border-slate-300 bg-white text-slate-400"}`}>
            {i < current ? <Icon name="check" className="size-5" /> : i + 1}
          </span>
          {i < total - 1 ? <span aria-hidden="true" className={`mx-1 h-0.5 flex-1 rounded ${i < current ? "bg-indigo-300" : "bg-slate-300"}`} /> : null}
        </li>
      ))}
    </ol>
  );
}

/** 選択肢の行（東京アプリの確認事項の行の型: 大きな枠・左に丸、押せる範囲は行全体） */
function ChoiceRow({ checked, onChange, name, children, type = "radio" }: { checked: boolean; onChange: () => void; name: string; children: React.ReactNode; type?: "radio" | "checkbox" }) {
  return (
    <label className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 text-base transition ${checked ? "border-indigo-600 bg-indigo-50/60" : "border-slate-200 bg-white hover:border-slate-300"}`}>
      <input type={type} name={name} className="check" checked={checked} onChange={onChange} />
      <span>{children}</span>
    </label>
  );
}

export function EntryForm({ area }: { area: Area }) {
  const t = useT();
  const lang = useLang();
  // 日付は、その言語の書き方（日本語は「2026年11月9日」）
  const fmt = (d: string) => fmtDate(lang, d);
  const { state, loaded, save } = useFamilyState();
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState(false);

  const [region, setRegion] = useState("");
  const [dueDate, setDueDate] = useState("");
  // 予定日がまだわからない人: 最後の生理が始まった日／検査薬で陽性になった日 から仮の予定日を出す
  const [basis, setBasis] = useState<DueDateBasis>("known");
  const [basisDate, setBasisDate] = useState("");
  // 流産・死産で妊娠を終えた
  const [loss, setLoss] = useState(false);
  const [lossDate, setLossDate] = useState("");
  const [born, setBorn] = useState(false);
  const [birthDate, setBirthDate] = useState("");
  const [confirmationDate, setConfirmationDate] = useState("");
  const [preferences, setPreferences] = useState<Preferences>({ epidural: "undecided", distance: "any", postal_code: null });
  const [postal, setPostal] = useState("");
  const [rules, setRules] = useState<Rules | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [otherText, setOtherText] = useState("");
  const [error, setError] = useState("");

  // 前に入力した内容があれば、それを初期値にする
  useEffect(() => {
    if (!state) return;
    // 前に選んだ地域が、いまの対象地域に無ければ、選び直してもらう
    setRegion(area.municipalities.some((m) => m.code === state.region_code) ? state.region_code : "");
    setDueDate(state.due_date);
    setBasis(state.due_date_basis ?? "known");
    setBasisDate(state.due_date_input ?? "");
    setLoss(state.loss === true);
    setLossDate(state.loss ? (state.birth_date ?? "") : "");
    setBorn(!state.loss && state.birth_date != null);
    setBirthDate(state.loss ? "" : (state.birth_date ?? ""));
    setConfirmationDate(state.confirmation_date ?? "");
    setPreferences(state.preferences);
    setPostal(state.preferences.postal_code ?? "");
    setSelected(state.held_documents.filter((h) => !h.from_step).map((h) => h.document_id));
  }, [state]);

  // 前に入力がある人は、確認の画面から始める（直したいところの「変更」から入る）。最初の1回だけ
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (!loaded || started) return;
    setStarted(true);
    if (state && area.municipalities.some((m) => m.code === state.region_code)) setStep(4);
  }, [loaded, started, state, area.municipalities]);

  // 公開ページ（/tokyo/<区>）から ?region=<コード> で来たら、まだ入力が無いときだけ区を選んでおく
  useEffect(() => {
    if (!loaded || state) return;
    const q = new URLSearchParams(window.location.search).get("region");
    if (q && area.municipalities.some((m) => m.code === q)) setRegion(q);
  }, [loaded, state, area.municipalities]);

  useEffect(() => {
    if (!region) return setRules(null);
    let stale = false;
    fetch(apiUrl(`/api/rules?region=${region}`, lang))
      .then((r) => r.json())
      .then((r: Rules) => !stale && setRules(r));
    return () => {
      stale = true;
    };
  }, [region, lang]);

  // 選べる紙は documents マスタ。「まだ紙がない」「その他」（＝出典のない国の選択肢のうち、段階が最初のもの）を先頭に置く。
  const documents = useMemo(() => {
    if (!rules) return [];
    const rank = (d: DocumentDef) => (d.phase === "pre_notification" && !d.source_url ? -1 : PHASE_ORDER.indexOf(d.phase));
    return [...rules.documents].sort(
      (a, b) => rank(a) - rank(b) || b.region_code!.localeCompare(a.region_code!) || a.id.localeCompare(b.id),
    );
  }, [rules]);

  // 袋の中の紙（documents.includes）は、袋を選べば持っている扱いになる
  const includedBy = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of documents) if (selected.includes(d.id)) for (const inner of d.includes) map.set(inner, tx(d, "name") || d.id);
    return map;
  }, [documents, selected]);

  const otherId = documents.find((d) => d.id.endsWith(".other"))?.id;
  const ownRegion = rules?.regions.find((r) => r.code === region);
  const chosen = area.municipalities.find((m) => m.code === region);
  // 保存する名前は日本語（「東京都港区」）。画面に出す名前は、その言語で
  const regionName = chosen ? `${chosen.prefecture}${chosen.name}` : "";
  const regionLabel = lang === "ja" ? regionName.replace(/^東京都/, "") : (region && wardNameIn(region, lang)) || regionName.replace(/^東京都/, "");
  const muniName = (m: { code: string; name: string }) => (lang === "ja" ? m.name : wardNameIn(m.code, lang) ?? m.name);
  const areaLabel = t(AREA_LABEL[area.label] ?? area.label);

  const toggle = (id: string) => setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const effectiveDue = basis === "known" ? dueDate : basisDate ? estimateDueDate(basis, basisDate) : "";
  const selectedDocs = documents.filter((d) => selected.includes(d.id));

  /** 段階ごとの確かめ。問題があればその文、なければ "" */
  function problem(i: number): string {
    if (i === 0) return chosen ? "" : t("住んでいる区を選んでください。");
    if (i === 1) {
      if (!effectiveDue) return basis === "known" ? t("出産予定日を入れてください。") : t("日付を入れてください（仮の予定日を計算します）。");
      if (loss && !lossDate) return t("妊娠が終わった日を入れてください。");
      if (!loss && born && !birthDate) return t("出産した日を入れてください。");
      return "";
    }
    if (i === 2) return selected.length === 0 ? t("手元にある紙を1つ以上選んでください。何もなければ「まだ紙がない」を選んでください。") : "";
    if (i === 3) {
      const postalCode = postal.trim() ? normalizePostal(postal) : null;
      if (postal.trim() && !postalCode) return t("郵便番号は7桁の数字で入れてください（例: 1070052）。");
      if (preferences.distance !== "any" && !postalCode) return t("「病院までの時間」を選ぶには、郵便番号が要ります。郵便番号を入れるか、「こだわらない」を選んでください。");
    }
    return "";
  }

  function next() {
    const p = problem(step);
    if (p) return setError(p);
    setError("");
    setStep((v) => Math.min(v + 1, STEPS.length - 1));
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function back() {
    setError("");
    setStep((v) => Math.max(v - 1, 0));
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function jump(i: number) {
    setError("");
    setStep(i);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function submit() {
    for (let i = 0; i < 4; i++) {
      const p = problem(i);
      if (p) {
        setStep(i);
        return setError(p);
      }
    }
    setError("");
    const postalCode = postal.trim() ? normalizePostal(postal) : null;
    const today = todayLocal();
    const base: FamilyState = {
      region_code: region,
      region_name: regionName,
      due_date: effectiveDue,
      due_date_basis: basis,
      due_date_input: basis === "known" ? null : basisDate,
      confirmation_date: confirmationDate || null,
      birth_date: loss ? lossDate : born ? birthDate : null,
      loss,
      preferences: { ...preferences, postal_code: postalCode },
      // 市区町村を変えたら、前の地域の進み具合は引き継がない
      held_documents: state?.region_code === region ? state.held_documents : [],
      progress: state?.region_code === region ? state.progress : [],
      consent_survey: state?.consent_survey ?? false,
      consent_sensitive: state?.consent_sensitive ?? false,
      surveys_closed: state?.region_code === region ? state.surveys_closed : [],
      stuck: state?.region_code === region ? state.stuck : [],
      assignments: state?.region_code === region ? state.assignments : {},
    };
    const known = new Set(documents.map((d) => d.id));
    save(setSelectedDocuments(base, selected.filter((id) => known.has(id)), today));

    // 「その他」の自由記述は、人がレビューしてマスタに追加する。保存に失敗しても先へ進める。
    if (otherId && selected.includes(otherId) && otherText.trim()) {
      fetch("/api/document-suggestions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ region_code: region, free_text: otherText }),
      }).catch(() => {});
    }
    setSaved(true);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  if (!loaded) return <p className="text-base">{t("読み込み中…")}</p>;

  // 完了の画面（東京アプリの「本人確認が完了しました」の型: 大きな印・2行の言葉・次の1つのボタン）
  if (saved) {
    return (
      <div className="space-y-6 pt-4 text-center">
        <span className="mx-auto grid size-28 place-items-center rounded-full bg-emerald-50 text-emerald-700">
          <svg viewBox="0 0 24 24" className="size-16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM8 12.5l3 3 5-6" /></svg>
        </span>
        <div className="space-y-2">
          <h1 className="text-2xl leading-snug font-bold text-ink">{t("準備ができました")}</h1>
          <p className="text-base text-slate-600">{loss ? t("{region}・妊娠が終わった日 {date}", { region: regionLabel, date: fmt(lossDate) }) : born ? t("{region}・出産日 {date}", { region: regionLabel, date: fmt(birthDate) }) : t("{region}・予定日 {date}", { region: regionLabel, date: fmt(effectiveDue) })}</p>
        </div>
        <Link href="/todo" className="btn btn-primary w-full">{t("今週やることを見る")}</Link>
        <div className="card card-ai space-y-3 text-left">
          <p className="text-base font-bold text-ink">{t("パートナーの端末にも出せます")}</p>
          <p className="text-base text-slate-700">{t("QRコードを読むだけで、同じ内容が開きます。サーバーには送りません。")}</p>
          <Link href="/share" className="btn btn-ghost w-full">{t("家族と共有する")}</Link>
        </div>
      </div>
    );
  }

  const cur = STEPS[step];
  const editing = Boolean(state);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-base font-bold text-slate-500">{step + 1} / {STEPS.length}</p>
        <Link href={editing ? "/todo" : "/"} aria-label={t("閉じる")} className="grid size-11 place-items-center rounded-full bg-white text-slate-600 shadow-card hover:bg-slate-50">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </Link>
      </div>
      <Stepper current={step} total={STEPS.length} />
      <header className="space-y-1">
        <h1 className="h-page">{t(cur.title)}</h1>
        <p className="text-base text-slate-600">{t(cur.lead)}</p>
      </header>

      {step === 0 ? (
        <div className="space-y-3">
          <label className="block text-base font-bold">
            {t("区（{area}）", { area: areaLabel })}
            <select className={field} value={region} onChange={(e) => setRegion(e.target.value)}>
              <option value="">{t("選んでください")}</option>
              {area.municipalities.map((m) => <option key={m.code} value={m.code}>{muniName(m)}</option>)}
            </select>
          </label>
          {rules && ownRegion?.status !== "verified" ? (
            <p className="notice notice-info">{ownRegion ? t("この区の情報は確認中です。") : t("この区の情報はまだありません。国と都の共通の手続きを出します。")}</p>
          ) : null}
          <Disclosure summary={t("ほかの市区町村は？")}>
            <p>{rich(t("いまは{area}だけです。ほかの市区町村は準備中です。リクエストは<0>{contact}</0>へ。", { area: areaLabel, contact: area.contact }), [
              (s) => <a key="0" href={`mailto:${area.contact}?subject=${encodeURIComponent(t("対象地域のリクエスト"))}`} className="link-inline">{s}</a>,
            ])}</p>
          </Disclosure>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="mb-2 text-base font-bold">{t("出産予定日は？")}</legend>
            <ChoiceRow name="basis" checked={basis === "known"} onChange={() => setBasis("known")}>{t("病院で言われた（わかる）")}</ChoiceRow>
            <ChoiceRow name="basis" checked={basis === "lmp"} onChange={() => setBasis("lmp")}>{t("まだわからない。最後の生理が始まった日ならわかる")}</ChoiceRow>
            <ChoiceRow name="basis" checked={basis === "test"} onChange={() => setBasis("test")}>{t("まだわからない。検査薬で陽性になった日ならわかる")}</ChoiceRow>
          </fieldset>
          {basis === "known" ? (
            <label className="block text-base font-bold">
              {t("出産予定日")}
              <input type="date" className={field} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </label>
          ) : (
            <>
              <label className="block text-base font-bold">
                {basis === "lmp" ? t("最後の生理が始まった日") : t("検査薬で陽性になった日")}
                <input type="date" className={field} value={basisDate} onChange={(e) => setBasisDate(e.target.value)} />
              </label>
              {basisDate ? (
                <p className="notice notice-info">{rich(t("仮の予定日: <0>{date}</0>（{basis}）。病院で予定日がわかったら、あとで直せます。", { date: fmt(estimateDueDate(basis, basisDate)), basis: t(BASIS_LABEL[basis]) }), [(s) => <b key="0">{s}</b>])}</p>
              ) : null}
            </>
          )}
          <label className="block text-base font-bold">
            {t("赤ちゃんの心拍を確認した日（わかれば）")}
            <input type="date" className={field} value={confirmationDate} onChange={(e) => setConfirmationDate(e.target.value)} />
          </label>
          {!loss ? (
            <ChoiceRow type="checkbox" name="born" checked={born} onChange={() => setBorn(!born)}>{t("もう出産した")}</ChoiceRow>
          ) : null}
          {born ? (
            <label className="block text-base font-bold">
              {t("出産した日")}
              <input type="date" className={field} value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
            </label>
          ) : null}
          {/* 妊娠を終えたとき。静かな導線: 開閉の中にだけ置く */}
          <Disclosure summary={t("妊娠を終えたとき（流産・死産）")} open={loss}>
            <p className="text-base text-slate-700">{t("つらいときに、手続きのことまで考えなくて大丈夫です。ここに印を付けると、妊娠中・出産後の手続きは出さず、いま関係する手続きと相談先だけを出します。")}</p>
            <ChoiceRow type="checkbox" name="loss" checked={loss} onChange={() => setLoss(!loss)}>{t("妊娠を終えた（流産・死産）")}</ChoiceRow>
            {loss ? (
              <label className="block text-base font-bold">
                {t("妊娠が終わった日（だいたいで大丈夫）")}
                <input type="date" className={field} value={lossDate} onChange={(e) => setLossDate(e.target.value)} />
              </label>
            ) : null}
          </Disclosure>
        </div>
      ) : null}

      {step === 2 ? (
        !rules ? (
          <p className="text-base text-slate-600">{t("読み込み中…")}</p>
        ) : (
          <div className="space-y-3">
            <DocumentPicker
              documents={documents}
              regionCode={region}
              selected={selected}
              includedBy={includedBy}
              otherId={otherId}
              otherText={otherText}
              onToggle={toggle}
              onOtherText={setOtherText}
            />
            <Disclosure summary={t("どれが何の紙？（見分け方）")}>
              <DocumentGuide documents={rules.documents} steps={rules.steps} regionCode={region} />
            </Disclosure>
          </div>
        )
      ) : null}

      {step === 3 ? (
        <div className="space-y-4">
          <section className="card space-y-3">
            <h2 className="text-lg font-bold text-ink">{t("お産の希望")}</h2>
            <label className="block text-base">
              {t("無痛分娩（麻酔で痛みをやわらげるお産）")}
              <select className={field} value={preferences.epidural} onChange={(e) => setPreferences({ ...preferences, epidural: e.target.value as Preferences["epidural"] })}>
                <option value="undecided">{t("まだ決めていない")}</option>
                <option value="yes">{t("希望する")}</option>
                <option value="yes_24h">{t("希望する。24時間対応の病院を希望する")}</option>
                <option value="no">{t("希望しない")}</option>
              </select>
            </label>
            <label className="block text-base">
              {t("おなかの赤ちゃんの人数")}
              <select className={field} value={preferences.children ?? 1} onChange={(e) => setPreferences({ ...preferences, children: Number(e.target.value) })}>
                <option value={1}>{t("1人")}</option>
                <option value={2}>{t("2人（双子）")}</option>
                <option value={3}>{t("3人以上")}</option>
              </select>
            </label>
            <ChoiceRow type="checkbox" name="satogaeri" checked={preferences.satogaeri === true} onChange={() => setPreferences({ ...preferences, satogaeri: !preferences.satogaeri })}>{t("里帰り出産の予定がある")}</ChoiceRow>
            <ChoiceRow type="checkbox" name="foreign" checked={preferences.foreign_parent === true} onChange={() => setPreferences({ ...preferences, foreign_parent: !preferences.foreign_parent })}>{t("生まれる子が日本国籍にならない（両親とも外国籍など）")}</ChoiceRow>
            <label className="block text-base">
              {t("自宅の郵便番号（7桁）")}
              <input type="text" inputMode="numeric" autoComplete="postal-code" maxLength={8} placeholder={t("例: 1070052")} className={field} value={postal} onChange={(e) => setPostal(e.target.value)} />
              <span className="mt-1 block text-slate-600">{t("病院までの時間の目安に使います。この端末の中にだけ保存。")}</span>
            </label>
            <label className="block text-base">
              {t("病院までの時間")}
              <select className={field} value={preferences.distance} onChange={(e) => setPreferences({ ...preferences, distance: e.target.value as Preferences["distance"] })}>
                <option value="any">{t("こだわらない")}</option>
                <option value="30min">{t("30分以内")}</option>
                <option value="60min">{t("1時間以内")}</option>
              </select>
            </label>
          </section>
          <section className="card space-y-3">
            <h2 className="text-lg font-bold text-ink">{t("助成の判定に使う答え")}</h2>
            <p className="text-base text-slate-600">{t("助成金Naviで「対象かどうか」を出すために使います。所得の額は聞きません。")}</p>
            <label className="block text-base">
              {t("加入している健康保険")}
              <select className={field} value={preferences.insurance ?? "unknown"} onChange={(e) => setPreferences({ ...preferences, insurance: e.target.value as Preferences["insurance"] })}>
                <option value="unknown">{t("わからない")}</option>
                <option value="employer">{t("勤務先の健康保険（配偶者の扶養も）")}</option>
                <option value="national">{t("国民健康保険（区役所で入るもの）")}</option>
                <option value="none">{t("日本の健康保険に入っていない")}</option>
              </select>
            </label>
            <label className="block text-base">
              {t("あなたの働き方")}
              <select className={field} value={preferences.work ?? "unknown"} onChange={(e) => setPreferences({ ...preferences, work: e.target.value as Preferences["work"] })}>
                <option value="unknown">{t("わからない・答えない")}</option>
                <option value="employee">{t("会社員・公務員（パート・派遣も）")}</option>
                <option value="self_employed">{t("自営業・フリーランス")}</option>
                <option value="not_working">{t("働いていない（配偶者の扶養など）")}</option>
              </select>
            </label>
            <ChoiceRow type="checkbox" name="single" checked={preferences.single_parent === true} onChange={() => setPreferences({ ...preferences, single_parent: !preferences.single_parent })}>{t("ひとり親（結婚していない・離婚した・パートナーと別れた）")}</ChoiceRow>
            <label className="block text-base">
              {t("所得制限のある助成について")}
              <select className={field} value={preferences.income_limit ?? "unknown"} onChange={(e) => setPreferences({ ...preferences, income_limit: e.target.value as Preferences["income_limit"] })}>
                <option value="unknown">{t("わからない（制度ごとに「要確認」と出します）")}</option>
                <option value="under">{t("たぶん制限の範囲内")}</option>
                <option value="over">{t("たぶん制限を超える")}</option>
              </select>
            </label>
          </section>
        </div>
      ) : null}

      {step === 4 ? (
        <dl className="card divide-y divide-slate-100 p-0">
          {[
            { i: 0, label: t("住んでいる区"), value: regionLabel || t("未入力") },
            { i: 1, label: loss ? t("妊娠が終わった日") : born ? t("出産した日") : t("出産予定日"), value: loss ? (lossDate ? fmt(lossDate) : t("未入力")) : born ? (birthDate ? fmt(birthDate) : t("未入力")) : effectiveDue ? (basis === "known" ? fmt(effectiveDue) : t("{date}（仮）", { date: fmt(effectiveDue) })) : t("未入力") },
            { i: 2, label: t("手元にある紙"), value: selectedDocs.length === 0 ? t("未選択") : ((names) => (selectedDocs.length > 2 ? t("{names} ほか{n}枚", { names, n: selectedDocs.length - 2 }) : names))(joinIn(lang, selectedDocs.slice(0, 2).map((d) => tx(d, "name").replace(/（.*$/, "")))) },
            { i: 3, label: t("希望"), value: `${t("無痛分娩: {value}", { value: t(EPIDURAL_LABEL[preferences.epidural]) })}${(preferences.children ?? 1) >= 2 ? t("・{n}人", { n: preferences.children ?? 1 }) : ""}${preferences.satogaeri ? t("・里帰り") : ""}` },
          ].map((row) => (
            <div key={row.i} className="flex items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <dt className="text-sm text-slate-500">{row.label}</dt>
                <dd className="text-base font-bold text-ink">{row.value}</dd>
              </div>
              <button type="button" onClick={() => jump(row.i)} className="btn btn-quiet min-h-11 shrink-0 px-4 text-base">{t("変更")}</button>
            </div>
          ))}
        </dl>
      ) : null}

      {error ? <p role="alert" className="notice notice-warn">{error}</p> : null}

      <div className="space-y-2">
        {step < 4 ? (
          <button type="button" onClick={next} className="btn btn-primary w-full">{t("次へ")}</button>
        ) : (
          <button type="button" onClick={submit} className="btn btn-primary w-full">{t("この内容で保存する")}</button>
        )}
        {step > 0 && step < 4 ? <button type="button" onClick={back} className="btn btn-quiet w-full">{t("もどる")}</button> : null}
      </div>
      <p className="text-center text-base text-slate-500">{t("名前もログインも要りません。入力はこの端末の中にだけ保存します。")}</p>
    </div>
  );
}
