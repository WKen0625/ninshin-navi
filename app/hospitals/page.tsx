import type { Metadata } from "next";
import { HospitalList } from "@/components/HospitalList";
import { LANGS } from "@/lib/i18n";
import { localizeHref } from "@/lib/lang-href";
import { pageLang, type PageProps } from "@/lib/page-lang";
import { getT } from "@/lib/ui-dict";

// 入力（端末に保存した状態）が無いと中身が出ない画面なので、検索結果に出さない
export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const lang = await pageLang(props);
  const t = getT(lang);
  return {
    title: t("病院と締切｜Tsugiraku Navi"),
    robots: { index: false, follow: true },
    alternates: { canonical: localizeHref("/hospitals", lang), languages: Object.fromEntries(LANGS.map((l) => [l, localizeHref("/hospitals", l)])) },
  };
}

export default function HospitalsPage() {
  return <HospitalList />;
}
