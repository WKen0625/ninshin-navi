import type { Metadata } from "next";
import Link from "@/components/LangLink";
import { Disclosure } from "@/components/Disclosure";
import { Icon, SectionHeading } from "@/components/Icon";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/public/JsonLd";
import { NaviCta } from "@/components/public/NaviCta";
import { StepLink } from "@/components/public/StepLink";
import { localizeHref } from "@/lib/lang-href";
import { pageLang, type PageProps } from "@/lib/page-lang";
import { alternatesOf } from "@/lib/public-meta";
import { latestVerified, ym } from "@/lib/public-model";
import { getPublicModel } from "@/lib/rules";
import { absUrl, OG_IMAGE } from "@/lib/site";
import { getT } from "@/lib/ui-dict";
import { wardNameIn } from "@/lib/wards";

// 東京23区の手続きの入口: 区を選ぶ・区どうしを比べる・23区共通の手続き
export const revalidate = 86400;

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const lang = await pageLang(props);
  const t = getT(lang);
  const m = await getPublicModel(lang);
  const n = [...m.wardSteps.values()].reduce((k, l) => k + l.length, 0);
  const title = t("東京23区の妊娠・出産の手続き一覧｜区ごとの違いを比較｜Tsugiraku");
  const description = t("東京23区の妊娠・出産の手続きを、区ごとに時期の順で並べました（区独自の手続き{n}件と23区共通の手続き）。妊娠届・妊婦面談・給付金・区の出産助成の違いも比べられます。すべて公式ページを出典に確認しています。", { n });
  return { title, description, alternates: alternatesOf("/tokyo", lang), openGraph: { images: [OG_IMAGE], title, description, url: localizeHref("/tokyo", lang) } };
}

export default async function TokyoIndex(props: PageProps) {
  const lang = await pageLang(props);
  const t = getT(lang);
  const m = await getPublicModel(lang);
  const wardName = (code: string, name: string) => wardNameIn(code, lang) ?? name;
  const data = m.data;
  const shared = m.sharedSteps.filter((p) => p.step.requires !== "loss");
  const loss = m.sharedSteps.filter((p) => p.step.requires === "loss");
  const verified = latestVerified([...m.wardSteps.values()].flat().map((p) => p.step));
  const perks = (code: string) => (m.wardSteps.get(code) ?? []).filter((p) => p.topic?.slug === "shussan-josei");

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ name: t("トップ"), href: "/" }, { name: t("東京23区の手続き"), href: "/tokyo" }]} />
      <header className="space-y-3">
        <p className="chip-ai">{t("東京23区に住む妊婦さんとご家族へ")}</p>
        <h1 className="h-page">{t("東京23区の妊娠・出産の手続き")}</h1>
        <p className="text-lg text-slate-700">
          {t("妊娠届から産後の助成まで、区ごとに時期の順で並べました。窓口・期限・持ち物を、区・東京都・国の公式ページをもとに確認しています（{month}まで）。", { month: ym(verified, lang) })}
        </p>
      </header>

      <section aria-labelledby="wards" className="space-y-3">
        <SectionHeading id="wards" icon="pin" tone="sky">{t("区を選ぶ")}</SectionHeading>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {m.wards.map((w) => {
            const n = m.chainOf(w.code).filter((p) => p.step.requires !== "loss").length;
            const p = perks(w.code);
            return (
              <li key={w.code}>
                <Link href={`/tokyo/${w.slug}`} className="card card-quiet flex h-full flex-col gap-1 p-4 hover:border-indigo-300">
                  <span className="text-xl font-bold text-ink">{wardName(w.code, w.name)}</span>
                  <span className="text-base text-slate-600">{t("手続き {n}件", { n })}</span>
                  {p.length > 0 ? <span className="inline-flex items-center gap-1 text-base font-bold text-emerald-800"><Icon name="money" className="size-5" />{t("区独自の助成・お祝い")}</span> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="compare" className="space-y-3">
        <SectionHeading id="compare" icon="flag">{t("区ごとの違いを比べる")}</SectionHeading>
        <ul className="space-y-2">
          {m.compare.map((c) => (
            <li key={c.topic.slug}>
              <Link href={`/tokyo/compare/${c.topic.slug}`} className="card card-quiet flex items-start gap-3 hover:border-indigo-300">
                <Icon name="flag" className="mt-1 size-6 shrink-0 text-indigo-600" />
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-bold text-ink">{t(c.topic.label)}</span>
                  <span className="block text-base text-slate-600">{t("{n}区を比較", { n: new Set(c.items.map((p) => p.ward!.code)).size })}</span>
                </span>
                <Icon name="next" className="mt-2 size-5 shrink-0 text-indigo-500" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <NaviCta ward={null} lang={lang} />

      <section id="common" aria-labelledby="common-h" className="scroll-mt-4 space-y-3">
        <SectionHeading id="common-h" icon="japan" tone="slate">{t("23区共通の手続き（国・東京都）")}</SectionHeading>
        <ul className="space-y-2">{shared.map((p) => <StepLink key={p.url} p={p} documents={data.documents} lang={lang} />)}</ul>
      </section>

      {loss.length > 0 ? (
        <Disclosure summary={t("妊娠を終えたとき（流産・死産）の手続き")}>
          <ul className="space-y-2">{loss.map((p) => <StepLink key={p.url} p={p} documents={data.documents} lang={lang} />)}</ul>
        </Disclosure>
      ) : null}

      <p className="notice notice-muted">{t("この一覧は手続きの案内です。医療の判断はしません。最終確認は窓口・医療機関へ。")}</p>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: t("東京23区の妊娠・出産の手続き"),
          url: absUrl(localizeHref("/tokyo", lang)),
          inLanguage: lang,
          ...(verified ? { dateModified: verified } : {}),
          mainEntity: { "@type": "ItemList", itemListElement: m.wards.map((w, i) => ({ "@type": "ListItem", position: i + 1, url: absUrl(localizeHref(`/tokyo/${w.slug}`, lang)), name: t("{ward}の妊娠・出産の手続き", { ward: wardName(w.code, w.name) }) })) },
        }}
      />
    </div>
  );
}
