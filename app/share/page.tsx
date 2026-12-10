import type { Metadata } from "next";
import { Suspense } from "react";
import { SharePanel } from "@/components/SharePanel";
import { pageLang, type PageProps } from "@/lib/page-lang";
import { getT } from "@/lib/ui-dict";

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const t = getT(await pageLang(props));
  return { title: t("パートナーの端末にも出す｜Tsugiraku Navi"), robots: { index: false } };
}

export default async function SharePage(props: PageProps) {
  const t = getT(await pageLang(props));
  return (
    <Suspense fallback={<p className="text-base">{t("読み込み中…")}</p>}>
      <SharePanel />
    </Suspense>
  );
}
