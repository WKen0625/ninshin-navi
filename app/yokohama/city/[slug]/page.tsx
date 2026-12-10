import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicStepView } from "@/components/public/PublicStepView";
import { localizeHref } from "@/lib/lang-href";
import { pageLang, type PageProps } from "@/lib/page-lang";
import { alternatesOf, stepDescription, stepTitle } from "@/lib/public-meta";
import { getYokohamaModel } from "@/lib/rules";
import { OG_IMAGE } from "@/lib/site";
import { getT } from "@/lib/ui-dict";

// 横浜市の手続き1件（市・神奈川県・国）。18区で同じ中身なので、区ごとには作らない（重複を作らない）。区の窓口は /yokohama/<区>
export const revalidate = 86400;
export const dynamicParams = false;

type Params = PageProps & { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const m = await getYokohamaModel();
  return [...m.byUrl.values()].map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: Params): Promise<Metadata> {
  const { slug } = await props.params;
  const lang = await pageLang(props);
  const t = getT(lang);
  const m = await getYokohamaModel(lang);
  const p = m.byUrl.get(`/yokohama/city/${slug}`);
  if (!p) return {};
  const title = stepTitle(p, t, lang);
  const description = stepDescription(p, m, t, lang);
  return { title, description, alternates: alternatesOf(p.url, lang), openGraph: { images: [OG_IMAGE], title, description, url: localizeHref(p.url, lang), type: "article" } };
}

export default async function YokohamaStepPage(props: Params) {
  const { slug } = await props.params;
  const lang = await pageLang(props);
  const m = await getYokohamaModel(lang);
  const p = m.byUrl.get(`/yokohama/city/${slug}`);
  if (!p) notFound();
  return <PublicStepView p={p} m={m} lang={lang} />;
}
