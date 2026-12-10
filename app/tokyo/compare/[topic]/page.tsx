import type { Metadata } from "next";
import Link from "@/components/LangLink";
import { notFound } from "next/navigation";
import { Icon, SectionHeading } from "@/components/Icon";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/public/JsonLd";
import { NaviCta } from "@/components/public/NaviCta";
import { tx, txn } from "@/lib/data-i18n-core";
import { fmtDate, rich } from "@/lib/ui-i18n";
import { localizeHref } from "@/lib/lang-href";
import { pageLang, type PageProps } from "@/lib/page-lang";
import { alternatesOf } from "@/lib/public-meta";
import { amountText, latestVerified, subsidyForStep, windowText, ym } from "@/lib/public-model";
import { getPublicModel } from "@/lib/rules";
import { absUrl, OG_IMAGE } from "@/lib/site";
import { getT } from "@/lib/ui-dict";
import { wardNameIn } from "@/lib/wards";

// 区どうしの比較（同じ話題の手続きを23区で並べる）。区の公式ページには無い切り口
export const revalidate = 86400;
export const dynamicParams = false;

type Params = PageProps & { params: Promise<{ topic: string }> };

export async function generateStaticParams() {
  const m = await getPublicModel();
  return m.compare.map((c) => ({ topic: c.topic.slug }));
}

export async function generateMetadata(props: Params): Promise<Metadata> {
  const { topic } = await props.params;
  const lang = await pageLang(props);
  const t = getT(lang);
  const m = await getPublicModel(lang);
  const c = m.compare.find((x) => x.topic.slug === topic);
  if (!c) return {};
  const n = new Set(c.items.map((p) => p.ward!.code)).size;
  const title = t("{topic}｜東京23区の区ごとの違い（窓口・時期・金額）｜Tsugiraku", { topic: t(c.topic.label) });
  const description = `${c.topic.lead ? t(c.topic.lead) : ""}${t("{n}区を並べて比べられます。各区の公式ページをもとに確認しています。", { n })}`;
  const path = `/tokyo/compare/${c.topic.slug}`;
  return { title, description, alternates: alternatesOf(path, lang), openGraph: { images: [OG_IMAGE], title, description, url: localizeHref(path, lang) } };
}

export default async function ComparePage(props: Params) {
  const { topic } = await props.params;
  const lang = await pageLang(props);
  const t = getT(lang);
  const wardName = (w: { code: string; name: string }) => wardNameIn(w.code, lang) ?? w.name;
  const m = await getPublicModel(lang);
  const c = m.compare.find((x) => x.topic.slug === topic);
  if (!c) notFound();
  const data = m.data;
  const covered = new Set(c.items.map((p) => p.ward!.code));
  const missing = m.wards.filter((w) => !covered.has(w.code));
  const verified = latestVerified(c.items.map((p) => p.step));
  const url = `/tokyo/compare/${c.topic.slug}`;
  const label = t(c.topic.label);

  return (
    <div className="space-y-7">
      <Breadcrumbs items={[{ name: t("トップ"), href: "/" }, { name: t("東京23区の手続き"), href: "/tokyo" }, { name: t("比べる: {topic}", { topic: label }), href: url }]} />
      <header className="space-y-3">
        <p className="chip-ai">{t("東京23区の比較")}</p>
        <h1 className="h-page">{t("{topic}の区ごとの違い", { topic: label })}</h1>
        {c.topic.lead ? <p className="text-lg text-slate-700">{t(c.topic.lead)}</p> : null}
        <p className="text-base text-slate-600">{t("{n}区を並べました。各区の公式ページをもとに、{month}までに確認しています。", { n: covered.size, month: ym(verified, lang) })}</p>
      </header>

      <ul className="space-y-3">
        {c.items.map((p) => {
          const w = windowText(p.step, data.documents, t);
          const s = subsidyForStep(p.step, p.ward!.code, data);
          const amount = s ? (amountText(s, t, lang) ?? txn(s, "amount_note")) : null;
          return (
            <li key={p.url} className="card space-y-2">
              <h2 className="flex items-center gap-2 text-xl font-bold text-ink">
                <Icon name="pin" className="size-6 text-sky-700" />
                <Link href={`/tokyo/${p.ward!.slug}`} className="link-inline">{wardName(p.ward!)}</Link>
              </h2>
              <p className="text-lg font-bold"><Link href={p.url} className="link-inline">{tx(p.step, "title")}</Link></p>
              {/* 見出しの下に文章（横に並べない。スマホで文章の列が細くなるのを防ぐ） */}
              <dl className="facts">
                {p.step.channel ? (<div><dt>{t("窓口")}</dt><dd>{tx(p.step, "channel")}</dd></div>) : null}
                {w.from ? (<div><dt>{t("時期")}</dt><dd>{w.from}</dd></div>) : null}
                {w.until ? (<div><dt className="!text-amber-900">{t("期限")}</dt><dd className="font-bold text-amber-900">{w.until}</dd></div>) : null}
                {amount ? (<div><dt>{t("金額")}</dt><dd>{amount}</dd></div>) : null}
              </dl>
              <p className="text-sm text-slate-500">{t("確認日 {date}", { date: lang === "ja" ? p.step.verified_at.replaceAll("-", "/") : fmtDate(lang, p.step.verified_at) })}</p>
            </li>
          );
        })}
      </ul>

      {missing.length > 0 ? (
        <p className="notice notice-muted">
          {rich(t("{wards}は、この話題の区独自の手続きをまだ確認できていません（国・東京都の共通の手続きで足りる場合もあります）。<0>区ごとの一覧</0>から確かめてください。", { wards: missing.map(wardName).join(lang === "ja" ? "・" : lang === "zh" ? "、" : ", ") }), [(x) => <Link key="0" href="/tokyo" className="link-inline">{x}</Link>])}
        </p>
      ) : null}

      <NaviCta ward={null} lang={lang} />

      <section className="space-y-2">
        <SectionHeading icon="flag">{t("ほかの比較")}</SectionHeading>
        <ul className="flex flex-wrap gap-2">
          {m.compare.filter((x) => x.topic.slug !== c.topic.slug).map((x) => (
            <li key={x.topic.slug}><Link href={`/tokyo/compare/${x.topic.slug}`} className="inline-flex min-h-11 items-center rounded-xl border-2 border-slate-200 bg-white px-3 text-base font-bold text-ink hover:border-indigo-300">{t(x.topic.label)}</Link></li>
          ))}
        </ul>
      </section>

      <p className="notice notice-muted">{t("この比較は手続きの案内です。医療の判断はしません。最終確認は各区の窓口へ。")}</p>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: t("{topic}の区ごとの違い（東京23区）", { topic: label }),
          url: absUrl(localizeHref(url, lang)),
          inLanguage: lang,
          ...(verified ? { dateModified: verified } : {}),
          mainEntity: { "@type": "ItemList", itemListElement: c.items.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: absUrl(localizeHref(p.url, lang)), name: `${wardName(p.ward!)}: ${tx(p.step, "title")}` })) },
        }}
      />
    </div>
  );
}
