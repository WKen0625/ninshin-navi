import type { Metadata } from "next";
import { RequestPageView } from "@/components/RequestPageView";
import { pageTitle } from "@/lib/i18n";
import { pageLang, type PageProps } from "@/lib/page-lang";
import { alternatesOf } from "@/lib/public-meta";
import { REQUEST_TEXT } from "@/lib/request-i18n";

// 「Tsugirakuチームに相談する」の受付（/request と /<言語>/request。app/[lang]/request/page.tsx がこのページを使う）。文言は lib/request-i18n.ts。
// 2026-12-07 に「案内だけ」（書類は作らない・いまは無料）で公開。始めたばかりなので、まだ検索には出さない
export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const lang = await pageLang(props);
  return {
    title: pageTitle(lang, REQUEST_TEXT[lang].title),
    description: REQUEST_TEXT[lang].lead,
    alternates: alternatesOf("/request", lang),
    robots: { index: false, follow: true },
  };
}

export default async function RequestPage(props: PageProps) {
  return <RequestPageView lang={await pageLang(props)} />;
}
