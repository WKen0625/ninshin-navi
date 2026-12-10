import type { Metadata } from "next";
import { LegalDocument } from "@/components/LegalDocument";
import { pageLang, type PageProps } from "@/lib/page-lang";
import { alternatesOf } from "@/lib/public-meta";
import { getT } from "@/lib/ui-dict";

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const lang = await pageLang(props);
  const t = getT(lang);
  return { title: t("プライバシーポリシー（下書き）｜Tsugiraku Navi"), alternates: alternatesOf("/policy", lang) };
}

export default async function Page(props: PageProps) {
  return <LegalDocument file="privacy" lang={await pageLang(props)} />;
}
