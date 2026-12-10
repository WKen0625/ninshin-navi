import type { Metadata } from "next";
import { PrintSheet } from "@/components/PrintSheet";
import { LANGS } from "@/lib/i18n";
import { localizeHref } from "@/lib/lang-href";
import { pageLang, type PageProps } from "@/lib/page-lang";
import { getT } from "@/lib/ui-dict";

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const lang = await pageLang(props);
  const t = getT(lang);
  return {
    title: t("1枚にして印刷｜Tsugiraku Navi"),
    robots: { index: false },
    alternates: { canonical: localizeHref("/print", lang), languages: Object.fromEntries(LANGS.map((l) => [l, localizeHref("/print", l)])) },
  };
}

export default function PrintPage() {
  return <PrintSheet />;
}
