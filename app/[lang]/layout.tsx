import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LangFonts } from "@/components/LangFonts";
import { TranslationNote } from "@/components/TranslationNote";
import { UiLangProvider } from "@/components/UiLang";
import { FOREIGN_LANGS, isLang } from "@/lib/i18n";
import { getT, loadDict } from "@/lib/ui-dict";

// 英語・中国語・韓国語・ロシア語のページ（/en/… /zh/… /ko/… /ru/…）。中身は日本語のページと同じ（同じ部品を使う）。
// 2026-12-10 運営者の決定「全言語を日本語ページと同じ内容（UI/UXも）に」。
// この下の部品は、その言語の辞書（locales/ui/<言語>.json）で文言を訳す（components/UiLang.tsx の useT）。
export function generateStaticParams() {
  return FOREIGN_LANGS.map((lang) => ({ lang }));
}
export const dynamicParams = false;

/** 説明を持たないページが、親（app/layout.tsx）の日本語の説明を引き継がないように、その言語の説明を置く */
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang) || lang === "ja") return {};
  const t = getT(lang);
  return { description: t("住んでいる区・出産予定日・手元にある紙から、次にやること・分娩予約の締切・実際の負担額がわかります。出典と確認日をすべて表示。ログインなし。") };
}

export default async function LangLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang) || lang === "ja") notFound();
  return (
    <UiLangProvider lang={lang} dict={loadDict(lang)}>
      <LangFonts lang={lang} />
      <Suspense fallback={null}>
        <TranslationNote lang={lang} />
      </Suspense>
      <div lang={lang}>{children}</div>
    </UiLangProvider>
  );
}
