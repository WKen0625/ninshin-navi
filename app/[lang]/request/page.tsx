import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RequestPageView } from "@/components/RequestPageView";
import { FOREIGN_LANGS, isLang } from "@/lib/i18n";
import { REQUEST_TEXT } from "@/lib/request-i18n";

type Params = { params: Promise<{ lang: string }> };

// 「Tsugirakuチームに相談する」の受付（英語・中国語・韓国語・ロシア語）。日本語は /request。
// Navi 本体は日本語だけなので、日本語が難しい人がその言語で相談できる入口（2026-12-07 運営者の指示）
export function generateStaticParams() {
  return FOREIGN_LANGS.map((lang) => ({ lang }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang) || lang === "ja") return {};
  return {
    title: `${REQUEST_TEXT[lang].title}｜Tsugiraku`,
    description: REQUEST_TEXT[lang].lead,
    alternates: { canonical: `/${lang}/request`, languages: { ja: "/request", ...Object.fromEntries(FOREIGN_LANGS.map((l) => [l, `/${l}/request`])) } },
    robots: { index: false, follow: true },
  };
}

export default async function RequestPageIntl({ params }: Params) {
  const { lang } = await params;
  if (!isLang(lang) || lang === "ja") notFound();
  return <RequestPageView lang={lang} />;
}
