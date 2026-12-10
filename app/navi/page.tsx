import type { Metadata } from "next";
import { EntryForm } from "@/components/EntryForm";
import { LANGS } from "@/lib/i18n";
import { localizeHref } from "@/lib/lang-href";
import { pageLang, type PageProps } from "@/lib/page-lang";
import { loadServiceArea } from "@/lib/service-area";
import { getT } from "@/lib/ui-dict";

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const lang = await pageLang(props);
  const t = getT(lang);
  return {
    title: t("Tsugiraku Navi｜区と予定日から、妊娠・出産の手続きの期限を出す"),
    description: t("東京23区の区・出産予定日・手元の紙を入れると、次にやる手続きを期限の日付つきで1件ずつ出します。名前もログインも要りません。"),
    alternates: { canonical: localizeHref("/navi", lang), languages: Object.fromEntries(LANGS.map((l) => [l, localizeHref("/navi", l)])) },
  };
}

export default function NaviPage() {
  const area = loadServiceArea();
  // 見出しは EntryForm が段階ごとに出す（1画面に1問）。言語は EntryForm が URL から決める（components/UiLang.tsx）
  return <EntryForm area={area} />;
}
