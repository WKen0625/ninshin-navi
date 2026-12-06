import type { Metadata } from "next";
import { RequestPageView } from "@/components/RequestPageView";
import { FOREIGN_LANGS } from "@/lib/i18n";
import { REQUEST_TEXT } from "@/lib/request-i18n";

// 「Tsugirakuチームに相談する」の受付（日本語）。ほかの言語は /<lang>/request（app/[lang]/request/page.tsx）。
// 2026-12-07 に「案内だけ」（書類は作らない・いまは無料）で公開。始めたばかりなので、まだ検索には出さない
export const metadata: Metadata = {
  title: `${REQUEST_TEXT.ja.title}｜Tsugiraku`,
  description: REQUEST_TEXT.ja.lead,
  alternates: { canonical: "/request", languages: { ja: "/request", ...Object.fromEntries(FOREIGN_LANGS.map((l) => [l, `/${l}/request`])) } },
  robots: { index: false, follow: true },
};

export default function RequestPage() {
  return <RequestPageView lang="ja" />;
}
