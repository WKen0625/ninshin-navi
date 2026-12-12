import Link from "@/components/LangLink";
import { DOCUMENT_FROM_LABEL, FORM_FROM_LABEL } from "@/lib/apply-guide";
import { classifyApplyTo } from "@/lib/apply-to";
import { tx, txn } from "@/lib/data-i18n-core";
import type { Lang } from "@/lib/i18n";
import { localizeHref } from "@/lib/lang-href";
import { paperVariantOf } from "@/lib/paper";
import { amountText, contactForStep, subsidyForStep, windowText, ym, type PublicModel, type PublicStep } from "@/lib/public-model";
import { stepFaq } from "@/lib/public-meta";
import { absUrl } from "@/lib/site";
import { getT } from "@/lib/ui-dict";
import { rich } from "@/lib/ui-i18n";
import { wardNameIn, YOKOHAMA_WARDS } from "@/lib/wards";
import { suggestWho, WHO_LABEL } from "@/lib/who";
import { ApplyToChips } from "../ApplyWindow";
import { ContactBox } from "../ContactBox";
import { Icon, IconTile, SectionHeading, type IconName } from "../Icon";
import { PaperIllustration } from "../PaperIllustration";
import { SourceLink } from "../SourceLink";
import { TARGET_ICON } from "../targetIcon";
import { Breadcrumbs } from "./Breadcrumbs";
import { JsonLd } from "./JsonLd";
import { NaviCta } from "./NaviCta";
import { StepLink } from "./StepLink";

function Fact({ icon, label, children, strong = false }: { icon: IconName; label: string; children: React.ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-start gap-3">
      <Icon name={icon} className={`mt-1 size-6 shrink-0 ${strong ? "text-amber-800" : "text-indigo-600"}`} />
      <div className="min-w-0">
        <p className="text-base font-bold text-slate-600">{label}</p>
        <div className={`text-lg ${strong ? "font-bold text-amber-900" : "text-ink"}`}>{children}</div>
      </div>
    </div>
  );
}

type Issuer = "hospital" | "ward" | "employer" | "insurer" | "tokyo" | "national" | "other";

/**
 * 手続き1件の公開ページ（区の手続き・23区共通の手続きの両方）。lang はページの言語。
 * 画面に出す制度データの文は tx()（訳が無ければ日本語）。窓口の分類・話題・並べ方は日本語の欄で決める
 */
export function PublicStepView({ p, m, lang = "ja" }: { p: PublicStep; m: PublicModel; lang?: Lang }) {
  const t = getT(lang);
  const { step, ward } = p;
  const data = m.data;
  const wardName = (w: { code: string; name: string }) => wardNameIn(w.code, lang) ?? w.name;
  const place = ward ? wardName(ward) : t("東京23区");
  const title = tx(step, "title");
  const targets = classifyApplyTo(step.channel, step.region_code);
  const mark = TARGET_ICON[targets[0] ?? "ward"];
  const win = windowText(step, data.documents, t);
  const subsidy = subsidyForStep(step, ward?.code ?? null, data);
  const contact = contactForStep(step, ward?.code ?? null, data);
  const guide = step.apply_guide ?? subsidy?.apply_guide ?? null;
  // 書類・用紙の文の訳は、案内を持っている行（手続きか助成）から引く
  const guideRow = step.apply_guide ? step : subsidy;
  // 実際に受け取る紙だけ（「心拍を確認した」のような入口の選択肢は出さない）
  const papers = data.documents
    .filter((d) => d.id === step.trigger_document_id || d.id === step.produces_document_id)
    .filter((d) => d.issued_by || d.what_to_do || d.includes.length > 0);
  const siblings = (ward ? m.chainOf(ward.code) : m.sharedSteps).filter((x) => x.step.phase === step.phase && x.step.id !== step.id && x.step.requires !== "loss").slice(0, 8);
  const otherWards = p.topic ? m.wards.flatMap((w) => (m.wardSteps.get(w.code) ?? []).filter((x) => x.topic?.slug === p.topic!.slug && w.code !== ward?.code).slice(0, 1)) : [];
  const overriding = ward ? [] : m.wards.flatMap((w) => (m.wardSteps.get(w.code) ?? []).filter((x) => x.step.overrides_step_id === step.id));
  const compare = p.topic ? m.compare.find((c) => c.topic.slug === p.topic!.slug) : null;
  const amount = subsidy ? (amountText(subsidy, t, lang) ?? txn(subsidy, "amount_note")) : null;
  // 横浜市（/yokohama/city/…）: 手続きは市で同じ。区の窓口は区のページ（/yokohama/<区>）にある
  const yk = m.area.key === "yokohama";
  const crumbs = [
    { name: t("トップ"), href: "/" },
    yk ? { name: t("横浜市の手続き"), href: "/yokohama" } : { name: t("東京23区の手続き"), href: "/tokyo" },
    ...(yk ? [] : ward ? [{ name: wardName(ward), href: `/tokyo/${ward.slug}` }] : [{ name: t("23区共通"), href: "/tokyo#common" }]),
    { name: p.topic ? t(p.topic.label) : title, href: p.url },
  ];
  const topicLabel = p.topic ? t(p.topic.label) : "";
  const faq = stepFaq(p, m, t, lang);

  return (
    <article className="space-y-7">
      <Breadcrumbs items={crumbs} />
      <header className="space-y-3">
        <p className="chip-ai">{yk ? t("神奈川県横浜市の手続き（18区共通）") : ward ? t("東京都{ward}の手続き", { ward: wardName(ward) }) : t("東京23区共通（国・東京都の制度）")}</p>
        {/* 窓口の絵は題名の上に置く（横に置くと、題名の列が細くなって縦長になる） */}
        <IconTile name={mark.icon} tone={mark.tone} size="size-12" />
        <h1 className="text-[1.75rem] leading-snug font-bold tracking-tight text-ink">{title}</h1>
        <p className="text-lg text-slate-700">
          {yk
            ? t("横浜市のどの区でも同じ手続きです。いつから・いつまでに・どこで・何を持って行くかを、横浜市・神奈川県・国の公式ページをもとにまとめました（{month}に確認）。", { month: ym(step.verified_at, lang) })
            : ward
            ? t("{place}の手続きです。いつから・いつまでに・どこで・何を持って行くかを、区の公式ページをもとにまとめました（{month}に確認）。", { place, month: ym(step.verified_at, lang) })
            : t("{place}のどの区でも同じ手続きです。いつから・いつまでに・どこで・何を持って行くかを、国・東京都の公式ページをもとにまとめました（{month}に確認）。", { place, month: ym(step.verified_at, lang) })}
        </p>
        {step.needs_review ? <p className="notice notice-warn">{t("出典のページに変更があり、内容を確認中です。窓口や公式ページで最新の情報を確かめてください。")}</p> : null}
      </header>

      <section aria-label={t("要点")} className="card space-y-4">
        <Fact icon="building" label={t("どこで（窓口）")}>
          <ApplyToChips targets={targets} />
          {step.channel ? <span className="mt-1 block text-base">{tx(step, "channel")}</span> : null}
        </Fact>
        {win.from ? <Fact icon="calendar" label={t("いつから")}>{win.from}</Fact> : null}
        {win.until ? <Fact icon="clock" label={t("いつまで（期限）")} strong>{win.until}</Fact> : null}
        {amount ? <Fact icon="money" label={t("金額")}>{amount}</Fact> : null}
        <Fact icon="heart" label={t("誰が行く（目安）")}>{t(WHO_LABEL[suggestWho(step)])}<span className="block text-base text-slate-600">{t("代理や郵送の可否は窓口で確認してください。")}</span></Fact>
        {step.action_url ? (
          <a href={step.action_url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-wide whitespace-normal">
            <Icon name="external" className="size-5" />
            {t("公式の手続きページを開く")}
          </a>
        ) : null}
      </section>

      {step.detail ? (
        <section className="space-y-2">
          <SectionHeading icon="document">{t("やり方")}</SectionHeading>
          <p className="text-base leading-relaxed whitespace-pre-line">{tx(step, "detail")}</p>
        </section>
      ) : null}

      {guide?.documents?.length || guide?.form || guide?.how_to ? (
        <section className="space-y-2">
          <SectionHeading icon="pen">{t("出す書類・用紙")}</SectionHeading>
          {guide.documents?.length ? (
            <ul className="space-y-1">
              {guide.documents.map((d, i) => {
                const name = tx(guideRow, `apply_guide.documents.${i}.name`) || d.name;
                const note = d.note ? tx(guideRow, `apply_guide.documents.${i}.note`) || d.note : null;
                return (
                  <li key={d.name} className="flex flex-wrap items-start gap-2 text-base">
                    <span className="rounded-md border border-slate-300 bg-slate-50 px-1.5 font-bold text-slate-700">{t(DOCUMENT_FROM_LABEL[d.from])}</span>
                    <span className="min-w-0 [overflow-wrap:anywhere]">{d.url ? <a href={d.url} target="_blank" rel="noopener noreferrer" className="link-inline">{name}</a> : name}{note ? <span className="block text-slate-600">{note}</span> : null}</span>
                  </li>
                );
              })}
            </ul>
          ) : null}
          {guide.form ? (
            <p className="text-base"><span className="font-bold">{t("用紙: ")}</span>{guide.form.url ? <a href={guide.form.url} target="_blank" rel="noopener noreferrer" className="link-inline">{t(FORM_FROM_LABEL[guide.form.from])}</a> : t(FORM_FROM_LABEL[guide.form.from])}{guide.form.note ? (lang === "ja" ? `（${guide.form.note}）` : ` (${tx(guideRow, "apply_guide.form.note") || guide.form.note})`) : ""}</p>
          ) : null}
          {guide.how_to ? <p className="text-base whitespace-pre-line">{(tx(guideRow, "apply_guide.how_to") || guide.how_to).replaceAll("  ", "\n")}</p> : null}
        </section>
      ) : null}

      {papers.length > 0 ? (
        <section className="space-y-2">
          <SectionHeading icon="document">{t("関係する紙")}</SectionHeading>
          {/* 1枚ずつ、絵と名前の下に「どうするか」の文章を幅いっぱいで置く（2列に並べると、文章が細くなって縦長になる） */}
          <ul className="space-y-2">
            {papers.map((d) => {
              const issuer = (d.issued_by ?? (/^\d{5}$/.test(d.region_code ?? "") ? "ward" : "other")) as Issuer;
              return (
                <li key={d.id} className="card card-quiet space-y-2 p-4">
                  <span className="flex items-center gap-3">
                    <span className="shrink-0"><PaperIllustration variant={paperVariantOf(d)} issuer={issuer} className="h-16 w-14" t={t} /></span>
                    <span className="min-w-0 text-base leading-snug font-bold text-ink">{tx(d, "name")}</span>
                  </span>
                  {d.what_to_do ? <span className="block text-base text-slate-600">{tx(d, "what_to_do")}</span> : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {subsidy && (subsidy.conditions || subsidy.amount_note) ? (
        <section className="space-y-2">
          <SectionHeading icon="money" tone="green">{t("お金の条件")}</SectionHeading>
          {subsidy.conditions ? <p className="text-base"><span className="font-bold">{t("対象: ")}</span>{tx(subsidy, "conditions")}</p> : null}
          {subsidy.amount_note ? <p className="text-base"><span className="font-bold">{t("金額: ")}</span>{tx(subsidy, "amount_note")}</p> : null}
          <SourceLink url={subsidy.source_url} verifiedAt={subsidy.verified_at} needsReview={subsidy.needs_review} />
        </section>
      ) : null}

      <section className="space-y-2">
        <SectionHeading icon="phone" tone="blue">{t("困ったら、ここに聞く")}</SectionHeading>
        {contact ? <ContactBox contact={contact} fallback={[]} heading={false} /> : <p className="text-base">{rich(t("住んでいる区の子育て・母子保健の窓口に聞いてください。<0>区ごとの手続き一覧</0>から、区の問い合わせ先を確かめられます。"), [(s) => <Link key="0" href={m.area.hub} className="link-inline">{s}</Link>])}</p>}
      </section>

      <NaviCta ward={ward} step={step} targets={targets} lang={lang} />

      {faq.length > 0 ? (
        <section aria-labelledby="faq" className="space-y-3">
          <SectionHeading icon="help" tone="violet" id="faq">{t("よくある質問")}</SectionHeading>
          <dl className="space-y-3">
            {faq.map((f) => (
              <div key={f.q} className="card card-quiet space-y-1 p-4">
                <dt className="text-base font-bold text-ink">{f.q}</dt>
                <dd className="text-base whitespace-pre-line text-slate-700">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      <section className="space-y-1">
        <p className="text-base font-bold text-ink">{t("出典と確認日")}</p>
        <SourceLink url={step.source_url} verifiedAt={step.verified_at} needsReview={step.needs_review} />
      </section>

      {siblings.length > 0 ? (
        <section className="space-y-2">
          <SectionHeading icon="calendar" tone="violet">{t("同じ時期のほかの手続き（{place}）", { place })}</SectionHeading>
          <ul className="space-y-2">{siblings.map((x) => <StepLink key={x.url} p={x} documents={data.documents} lang={lang} />)}</ul>
          {ward ? <Link href={yk ? "/yokohama" : `/tokyo/${ward.slug}`} className="link">{t("{ward}の手続きをすべて見る", { ward: wardName(ward) })}</Link> : null}
        </section>
      ) : null}

      {otherWards.length > 0 && p.topic ? (
        <section className="space-y-2">
          <SectionHeading icon="pin" tone="sky">{t("ほかの区の「{topic}」", { topic: topicLabel })}</SectionHeading>
          <ul className="flex flex-wrap gap-2">
            {otherWards.map((x) => (
              <li key={x.url}><Link href={x.url} className="inline-flex min-h-11 items-center rounded-xl border-2 border-slate-200 bg-white px-3 text-base font-bold text-ink hover:border-indigo-300">{wardName(x.ward!)}</Link></li>
            ))}
          </ul>
          {compare ? <Link href={`/tokyo/compare/${compare.topic.slug}`} className="link">{t("23区の「{topic}」を比べる", { topic: t(compare.topic.label) })}</Link> : null}
        </section>
      ) : null}

      {overriding.length > 0 ? (
        <section className="space-y-2">
          <SectionHeading icon="building" tone="blue">{t("区の決まりで手続きが違う区")}</SectionHeading>
          <ul className="flex flex-wrap gap-2">
            {overriding.map((x) => (
              <li key={x.url}><Link href={x.url} className="inline-flex min-h-11 items-center rounded-xl border-2 border-slate-200 bg-white px-3 text-base font-bold text-ink hover:border-indigo-300">{wardName(x.ward!)}</Link></li>
            ))}
          </ul>
        </section>
      ) : null}

      {yk ? (
        <section className="space-y-2">
          <SectionHeading icon="pin" tone="sky">{t("区ごとの窓口と施設")}</SectionHeading>
          <ul className="flex flex-wrap gap-2">
            {YOKOHAMA_WARDS.map((w) => (
              <li key={w.code}><Link href={`/yokohama/${w.slug}`} className="inline-flex min-h-11 items-center rounded-xl border-2 border-slate-200 bg-white px-3 text-base font-bold text-ink hover:border-indigo-300">{wardName(w)}</Link></li>
            ))}
          </ul>
        </section>
      ) : null}

      {!ward ? (
        <section className="space-y-2">
          <SectionHeading icon="pin" tone="sky">{t("区ごとの手続き一覧")}</SectionHeading>
          <ul className="flex flex-wrap gap-2">
            {m.wards.map((w) => (
              <li key={w.code}><Link href={`/tokyo/${w.slug}`} className="inline-flex min-h-11 items-center rounded-xl border-2 border-slate-200 bg-white px-3 text-base font-bold text-ink hover:border-indigo-300">{wardName(w)}</Link></li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="notice notice-muted">{t("この案内は手続きの説明です。医療の判断はしません。最終確認は窓口・医療機関へ。")}</p>

      {faq.length > 0 ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            inLanguage: lang,
            mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
          }}
        />
      ) : null}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: title,
          url: absUrl(localizeHref(p.url, lang)),
          inLanguage: lang,
          dateModified: step.verified_at,
          isBasedOn: step.source_url,
          about: {
            "@type": "GovernmentService",
            name: title,
            areaServed: yk ? t("神奈川県横浜市") : ward ? t("東京都{ward}", { ward: wardName(ward) }) : t("東京都23区"),
            ...(yk ? { provider: { "@type": "GovernmentOrganization", name: t("神奈川県横浜市") } } : ward ? { provider: { "@type": "GovernmentOrganization", name: t("東京都{ward}", { ward: wardName(ward) }) } } : {}),
          },
        }}
      />
    </article>
  );
}
