import type { Metadata } from "next";
import Link from "@/components/LangLink";
import { Disclosure } from "@/components/Disclosure";
import { SectionHeading } from "@/components/Icon";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/public/JsonLd";
import { NaviCta } from "@/components/public/NaviCta";
import { PhaseCounts } from "@/components/public/PhaseCounts";
import { StepLink } from "@/components/public/StepLink";
import { PHASE_INFO, PHASES, type Phase } from "@/lib/journey";
import { tx } from "@/lib/data-i18n-core";
import { localizeHref } from "@/lib/lang-href";
import { pageLang, type PageProps } from "@/lib/page-lang";
import { alternatesOf } from "@/lib/public-meta";
import { latestVerified, ym, YOKOHAMA_CITY } from "@/lib/public-model";
import { getYokohamaModel } from "@/lib/rules";
import { absUrl, OG_IMAGE } from "@/lib/site";
import { getT } from "@/lib/ui-dict";
import { wardNameIn, YOKOHAMA_WARDS } from "@/lib/wards";
import { facilitiesIn } from "@/lib/yokohama-page";

// 横浜市の手続きの入口: 18区を選ぶ・市の手続き（時期の順）。2026-12-10 運営者の指示「横浜市の区ごとのページも作って」
export const revalidate = 86400;

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const lang = await pageLang(props);
  const t = getT(lang);
  const m = await getYokohamaModel(lang);
  const n = m.chainOf(YOKOHAMA_CITY.code).filter((p) => p.step.requires !== "loss").length;
  const title = t("横浜市の妊娠・出産の手続き一覧｜18区の窓口つき｜Tsugiraku");
  const description = t("横浜市で、妊娠がわかってから産後までに必要な手続き{n}件を時期の順に並べました。妊娠届・妊婦健診・出産費用助成・出生届・児童手当の窓口と期限を、横浜市・神奈川県・国の公式ページをもとに確認しています。18区それぞれの窓口とお産ができる施設も。", { n });
  return { title, description, alternates: alternatesOf("/yokohama", lang), openGraph: { images: [OG_IMAGE], title, description, url: localizeHref("/yokohama", lang) } };
}

export default async function YokohamaIndex(props: PageProps) {
  const lang = await pageLang(props);
  const t = getT(lang);
  const m = await getYokohamaModel(lang);
  const data = m.data;
  const chain = m.chainOf(YOKOHAMA_CITY.code);
  const main = chain.filter((p) => p.step.requires !== "loss");
  const loss = chain.filter((p) => p.step.requires === "loss");
  const counts = Object.fromEntries(PHASES.map((ph) => [ph, main.filter((p) => p.step.phase === ph).length])) as Record<Phase, number>;
  const verified = latestVerified(chain.map((p) => p.step));
  const wardName = (w: { code: string; name: string }) => wardNameIn(w.code, lang) ?? w.name;

  return (
    <div className="space-y-7">
      <Breadcrumbs items={[{ name: t("トップ"), href: "/" }, { name: t("横浜市の手続き"), href: "/yokohama" }]} />
      <header className="space-y-3">
        <p className="chip-ai">{t("神奈川県横浜市")}</p>
        <h1 className="h-page">{t("横浜市の妊娠・出産の手続き一覧")}</h1>
        <p className="text-lg text-slate-700">
          {t("妊娠がわかってから産後まで、横浜市で必要な手続き{n}件を、時期の順に並べました。手続きは18区で同じで、窓口は住んでいる区の福祉保健センターです。横浜市・神奈川県・国の公式ページを出典に、{month}までに確認しています。", { n: main.length, month: ym(verified, lang) })}
        </p>
      </header>

      <section className="space-y-3">
        <SectionHeading icon="pin" tone="sky">{t("区を選ぶ（窓口とお産ができる施設）")}</SectionHeading>
        <ul className="grid grid-cols-3 gap-2">
          {YOKOHAMA_WARDS.map((w) => (
            <li key={w.code}>
              <Link href={`/yokohama/${w.slug}`} className="flex min-h-14 flex-col items-center justify-center rounded-xl border-2 border-slate-200 bg-white px-1 py-2 text-center hover:border-indigo-300">
                <span className="text-base font-bold text-ink">{wardName(w)}</span>
                <span className="text-sm text-slate-600">{t("施設 {n}", { n: facilitiesIn(data.facilities, w).length })}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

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

      {loss.length > 0 ? (
        <Disclosure summary={t("妊娠を終えたとき（流産・死産）の手続き")}>
          <ul className="space-y-2">{loss.map((p) => <StepLink key={p.url} p={p} documents={data.documents} lang={lang} />)}</ul>
        </Disclosure>
      ) : null}

      <p className="text-base text-slate-600">{t("東京23区の手続きは")} <Link href="/tokyo" className="link">{t("東京23区の手続き")}</Link></p>
      <p className="notice notice-muted">{t("この一覧は手続きの案内です。医療の判断はしません。最終確認は窓口・医療機関へ。")}</p>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: t("横浜市の妊娠・出産の手続き一覧"),
          url: absUrl(localizeHref("/yokohama", lang)),
          inLanguage: lang,
          ...(verified ? { dateModified: verified } : {}),
          mainEntity: { "@type": "ItemList", itemListElement: main.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: absUrl(localizeHref(p.url, lang)), name: tx(p.step, "title") })) },
        }}
      />
    </div>
  );
}
