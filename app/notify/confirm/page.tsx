import type { Metadata } from "next";
import { LinkAction } from "@/components/LinkAction";
import { pageLang, type PageProps } from "@/lib/page-lang";
import { getT } from "@/lib/ui-dict";

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const t = getT(await pageLang(props));
  return { title: t("メール通知の登録を完了する｜Tsugiraku Navi"), robots: { index: false } };
}

export default async function Page(props: PageProps) {
  const t = getT(await pageLang(props));
  const q = (await props.searchParams) ?? {};
  const id = typeof q.id === "string" ? q.id : undefined;
  const sig = typeof q.sig === "string" ? q.sig : undefined;
  return (
    <div className="space-y-6">
      <h1 className="h-page">{t("メール通知の登録を完了する")}</h1>
      {id && sig ? (
        <>
          <p className="text-base">{t("下のボタンを押すと、通知が始まります。心当たりがなければ、何もせずにこの画面を閉じてください。")}</p>
          <LinkAction purpose="confirm" id={id} sig={sig} />
        </>
      ) : (
        <p className="notice notice-warn">{t("リンクが正しくありません。メールの中のリンクを、もう一度開いてください。")}</p>
      )}
    </div>
  );
}
