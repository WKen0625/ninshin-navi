import type { Metadata } from "next";
import Link from "@/components/LangLink";
import { notFound } from "next/navigation";
import { ContactBox, ContactList } from "@/components/ContactBox";
import { Disclosure } from "@/components/Disclosure";
import { Icon, SectionHeading } from "@/components/Icon";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/public/JsonLd";
import { NaviCta } from "@/components/public/NaviCta";
import { PhaseCounts } from "@/components/public/PhaseCounts";
import { StepLink } from "@/components/public/StepLink";
import { SourceLink } from "@/components/SourceLink";
import { matchScore } from "@/lib/benefit";
import { tx, txn } from "@/lib/data-i18n-core";
import { PHASE_INFO, PHASES, type Phase } from "@/lib/journey";
import { localizeHref } from "@/lib/lang-href";
import { regionChain } from "@/lib/next-actions";
import { pageLang, type PageProps } from "@/lib/page-lang";
import { alternatesOf } from "@/lib/public-meta";
import { amountText, latestVerified, ym, YOKOHAMA_CITY } from "@/lib/public-model";
import { getYokohamaModel } from "@/lib/rules";
import { absUrl, OG_IMAGE } from "@/lib/site";
import { getT } from "@/lib/ui-dict";
import { wardNameIn, YOKOHAMA_WARDS, yokohamaWardBySlug } from "@/lib/wards";
import { cityContactsOf, facilitiesIn, wardContactOf } from "@/lib/yokohama-page";

// 横浜市の区の手続き一覧（時期の順）。手続きは市で同じ。区ごとに違う窓口と、区内のお産ができる施設を添える。
// 検索で「横浜市◯◯区 妊娠 手続き」から来る人の入口（2026-12-10 運営者の指示「横浜市の区ごとのページも作って」）
export const revalidate = 86400;
export const dynamicParams = false;

type Params = PageProps & { params: Promise<{ ward: string }> };

export function generateStaticParams() {
  return YOKOHAMA_WARDS.map((w) => ({ ward: w.slug }));
}

export async function generateMetadata(props: Params): Promise<Metadata> {
  const { ward: slug } = await props.params;
  const ward = yokohamaWardBySlug(slug);
  if (!ward) return {};
  const lang = await pageLang(props);
  const t = getT(lang);
  const name = wardNameIn(ward.code, lang) ?? ward.name;
  const m = await getYokohamaModel(lang);
  const n = m.chainOf(YOKOHAMA_CITY.code).filter((p) => p.step.requires !== "loss").length;
  const title = t("横浜市{ward}の妊娠・出産の手続き一覧（{n}件）｜窓口・期限・持ち物｜Tsugiraku", { ward: name, n });
  const description = t("横浜市{ward}で、妊娠がわかってから産後までに必要な手続き{n}件を時期の順に並べました。妊娠届・健診・給付金・出生届・児童手当の窓口（{ward}福祉保健センター）と期限を、公式ページをもとに確認しています。", { ward: name, n });
  const path = `/yokohama/${ward.slug}`;
  return { title, description, alternates: alternatesOf(path, lang), openGraph: { images: [OG_IMAGE], title, description, url: localizeHref(path, lang) } };
}

export default async function YokohamaWardPage(props: Params) {
  const { ward: slug } = await props.params;
  const ward = yokohamaWardBySlug(slug);
  if (!ward) notFound();
  const lang = await pageLang(props);
  const t = getT(lang);
  const wardName = (w: { code: string; name: string }) => wardNameIn(w.code, lang) ?? w.name;
  const name = wardName(ward);
  const m = await getYokohamaModel(lang);
  const data = m.data;
  const chain = m.chainOf(YOKOHAMA_CITY.code);
  const main = chain.filter((p) => p.step.requires !== "loss");
  const loss = chain.filter((p) => p.step.requires === "loss");
  const counts = Object.fromEntries(PHASES.map((ph) => [ph, main.filter((p) => p.step.phase === ph).length])) as Record<Phase, number>;
  const codes = new Set(regionChain(YOKOHAMA_CITY.code, data.regions).map((r) => r.code));
  const subsidies = data.subsidies.filter((s) => codes.has(s.region_code) && s.scheme_applicable.includes("lumpsum"));
  const linkOf = (n: string) => {
    let best: { url: string; score: number } | null = null;
    for (const p of main) {
      const score = matchScore(p.step, { name: n });
      if (score > 0 && (!best || score > best.score)) best = { url: p.url, score };
    }
    return best?.url ?? null;
  };
  const wardContact = wardContactOf(data.contacts, ward);
  const cityContacts = cityContactsOf(data.contacts, YOKOHAMA_WARDS.map((w) => w.slug));
  const upper = data.contacts.filter((c) => codes.has(c.region_code) && c.region_code !== YOKOHAMA_CITY.code);
  const facilities = facilitiesIn(data.facilities, ward);
  const verified = latestVerified(chain.map((p) => p.step));
  const tag = (r: string | null) => (r === "epidural" ? t("（無痛分娩で出産した人）") : r === "single_parent" ? t("（ひとり親）") : "");

  return (
    <div className="space-y-7">
      <Breadcrumbs items={[{ name: t("トップ"), href: "/" }, { name: t("横浜市の手続き"), href: "/yokohama" }, { name, href: `/yokohama/${ward.slug}` }]} />
      <header className="space-y-3">
        <p className="chip-ai">{t("神奈川県横浜市{ward}", { ward: name })}</p>
        <h1 className="h-page">{t("横浜市{ward}の妊娠・出産の手続き一覧", { ward: name })}</h1>
        <p className="text-lg text-slate-700">
          {t("妊娠がわかってから産後まで、横浜市{ward}で必要な手続き{n}件を、時期の順に並べました。手続きは横浜市のどの区でも同じで、窓口は{ward}の福祉保健センターです。横浜市・神奈川県・国の公式ページを出典に、{month}までに確認しています。", { ward: name, n: main.length, month: ym(verified, lang) })}
        </p>
      </header>

      {wardContact ? (
        <section className="space-y-2">
          <SectionHeading icon="building" tone="blue">{t("{ward}の窓口", { ward: name })}</SectionHeading>
          <ContactBox contact={wardContact} fallback={[]} heading={false} />
        </section>
      ) : null}

      <PhaseCounts counts={counts} lang={lang} />
      <NaviCta ward={YOKOHAMA_CITY} lang={lang} />

      {PHASES.map((ph) => {
        const items = main.filter((p) => p.step.phase === ph);
        if (items.length === 0) return null;
        return (
          <section key={ph} id={ph} className="scroll-mt-4 space-y-3">
            <SectionHeading icon={PHASE_INFO[ph].icon}>
              {t(PHASE_INFO[ph].name)}
              <span className="ml-2 text-base font-normal text-slate-600">{t(PHASE_INFO[ph].hint)}</span>
            </SectionHeading>
            <ul className="space-y-2">{items.map((p) => <StepLink key={p.url} p={p} documents={data.documents} lang={lang} />)}</ul>
          </section>
        );
      })}

      <section className="space-y-3">
        <SectionHeading icon="money" tone="green">{t("横浜市でもらえるお金・助成")}</SectionHeading>
        <ul className="space-y-2">
          {subsidies.map((s) => {
            const url = linkOf(s.name);
            const amount = amountText(s, t, lang);
            const sName = tx(s, "name");
            return (
              <li key={s.id} className="card card-quiet space-y-1">
                <p className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-lg font-bold text-ink">{url ? <Link href={url} className="link-inline">{sName}</Link> : sName}{tag(s.requires)}</span>
                  {amount ? <span className="text-lg font-bold text-ink">{amount}</span> : null}
                </p>
                {!amount && s.amount_note ? <p className="text-base text-slate-700">{txn(s, "amount_note")}</p> : null}
                <SourceLink url={s.source_url} verifiedAt={s.verified_at} needsReview={s.needs_review} />
              </li>
            );
          })}
        </ul>
      </section>

      <section className="space-y-3">
        <SectionHeading icon="phone" tone="blue">{t("困ったら、ここに聞く")}</SectionHeading>
        <ContactList contacts={[...cityContacts, ...upper]} regionCode={YOKOHAMA_CITY.code} regionName={t("神奈川県横浜市")} />
      </section>

      <section className="card space-y-2">
        <p className="flex items-center gap-2 text-lg font-bold text-ink"><Icon name="hospital" className="size-6 text-sky-700" />{t("{ward}でお産ができる施設", { ward: name })}</p>
        <p className="text-base text-slate-700">
          {facilities.length > 0
            ? t("{n}か所（うち、無痛分娩ができると確認できた施設は{epidural}か所）。施設ごとの予約の締切の目安は、予定日を入れると Tsugiraku Navi の「病院と締切」に出ます。並びはおすすめ順ではありません。", { n: facilities.length, epidural: facilities.filter((f) => f.has_epidural).length })
            : t("出産なび（厚生労働省）に、{ward}の中でお産ができる施設は載っていません。横浜市のほかの区の施設は、予定日を入れると Tsugiraku Navi の「病院と締切」に出ます。", { ward: name })}
        </p>
        {facilities.length > 0 ? <ul data-names="" className="list-disc space-y-1 pl-6 text-base">{facilities.map((f) => <li key={f.id}>{tx(f as { tr?: Record<string, string> | null }, "name") || f.name}</li>)}</ul> : null}
      </section>

      {loss.length > 0 ? (
        <Disclosure summary={t("妊娠を終えたとき（流産・死産）の手続き")}>
          <ul className="space-y-2">{loss.map((p) => <StepLink key={p.url} p={p} documents={data.documents} lang={lang} />)}</ul>
        </Disclosure>
      ) : null}

      <section className="space-y-2">
        <SectionHeading icon="pin" tone="sky">{t("横浜市のほかの区")}</SectionHeading>
        <ul className="flex flex-wrap gap-2">
          {YOKOHAMA_WARDS.filter((w) => w.code !== ward.code).map((w) => (
            <li key={w.code}><Link href={`/yokohama/${w.slug}`} className="inline-flex min-h-11 items-center rounded-xl border-2 border-slate-200 bg-white px-3 text-base font-bold text-ink hover:border-indigo-300">{wardName(w)}</Link></li>
          ))}
        </ul>
        <Link href="/yokohama" className="link">{t("横浜市の手続きの入口へ")}</Link>
      </section>

      <p className="notice notice-muted">{t("この一覧は手続きの案内です。医療の判断はしません。最終確認は窓口・医療機関へ。")}</p>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: t("横浜市{ward}の妊娠・出産の手続き一覧", { ward: name }),
          url: absUrl(localizeHref(`/yokohama/${ward.slug}`, lang)),
          inLanguage: lang,
          ...(verified ? { dateModified: verified } : {}),
          mainEntity: { "@type": "ItemList", itemListElement: main.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: absUrl(localizeHref(p.url, lang)), name: tx(p.step, "title") })) },
        }}
      />
    </div>
  );
}
