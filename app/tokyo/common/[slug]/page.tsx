import type { Metadata } from "next";
import { OG_IMAGE } from "@/lib/site";
import { notFound } from "next/navigation";
import { PublicStepView } from "@/components/public/PublicStepView";
import { localizeHref } from "@/lib/lang-href";
import { pageLang, type PageProps } from "@/lib/page-lang";
import { alternatesOf, stepDescription, stepTitle } from "@/lib/public-meta";
import { getPublicModel } from "@/lib/rules";
import { getT } from "@/lib/ui-dict";

// 国・東京都の手続き（23区共通）1件の公開ページ。区ごとに同じページは作らない
export const revalidate = 86400;
export const dynamicParams = false;

type Params = PageProps & { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const m = await getPublicModel();
  return m.sharedSteps.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: Params): Promise<Metadata> {
  const { slug } = await props.params;
  const lang = await pageLang(props);
  const t = getT(lang);
  const m = await getPublicModel(lang);
  const p = m.byUrl.get(`/tokyo/common/${slug}`);
  if (!p) return {};
  const title = stepTitle(p, t, lang);
  const description = stepDescription(p, m, t, lang);
  return { title, description, alternates: alternatesOf(p.url, lang), openGraph: { images: [OG_IMAGE], title, description, url: localizeHref(p.url, lang), type: "article" } };
}

export default async function CommonStepPage(props: Params) {
  const { slug } = await props.params;
  const lang = await pageLang(props);
  const m = await getPublicModel(lang);
  const p = m.byUrl.get(`/tokyo/common/${slug}`);
  if (!p) notFound();
  return <PublicStepView p={p} m={m} lang={lang} />;
}
