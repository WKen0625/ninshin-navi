import { InviteInfo } from "@/components/InviteInfo";
import type { Metadata } from "next";
import Link from "@/components/LangLink";
import { FeedbackLink } from "@/components/FeedbackLink";
import { RequestLink } from "@/components/RequestLink";
import { pageLang, type PageProps } from "@/lib/page-lang";
import { alternatesOf } from "@/lib/public-meta";
import { REQUEST_SERVICE } from "@/lib/request-service";
import { loadServiceArea } from "@/lib/service-area";
import { getT } from "@/lib/ui-dict";
import { rich, tk } from "@/lib/ui-i18n";

// コンタクト（/contact と /<言語>/contact。app/[lang]/contact/page.tsx がこのページを使う）。どの言語でも同じ中身（2026-12-10 運営者の決定）
export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const lang = await pageLang(props);
  const t = getT(lang);
  return { title: t("コンタクト｜Tsugiraku"), alternates: alternatesOf("/contact", lang) };
}

/** 用件（押すと、件名の入ったメールが開く）。label が件名、body が本文の書き出し（どちらもページの言語で） */
const SUBJECTS = [
  { label: tk("対象地域のリクエスト"), body: tk("追加してほしい市区町村: ") },
  { label: tk("情報のまちがい"), body: tk("どの画面の、どの情報が、どう違いましたか: ") },
  { label: tk("取材・提携・その他"), body: "" },
];

export default async function ContactPage(props: PageProps) {
  const lang = await pageLang(props);
  const t = getT(lang);
  const area = loadServiceArea();
  const privacyLink = (s: string) => <Link key="0" href="/privacy" className="link-inline">{s}</Link>;
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="h-page">{t("コンタクト")}</h1>
        <p className="text-base text-slate-700">{t("運営はTsugiraku事務局（個人）です。返事に数日かかることがあります。")}</p>
      </header>

      <section className="card space-y-3">
        <h2 className="h-section">{t("メールで連絡する")}</h2>
        <p className="text-base">
          <a href={`mailto:${area.contact}`} className="link text-lg">{area.contact}</a>
        </p>
        <p className="text-base text-slate-700">{t("用件を選ぶと、件名の入ったメールが開きます。")}</p>
        <ul className="flex flex-wrap gap-2">
          {SUBJECTS.map((s) => {
            const label = t(s.label);
            const body = s.body ? t(s.body) : "";
            return (
              <li key={s.label}>
                <a href={`mailto:${area.contact}?subject=${encodeURIComponent(label)}&body=${encodeURIComponent(body)}`} className="btn btn-ghost">{label}</a>
              </li>
            );
          })}
        </ul>
        <p className="notice notice-info">
          {t("メールには、体調・健診の結果・母子手帳の番号など、健康にかかわることを書かないでください。医療の相談は、医療機関へ。")}
        </p>
      </section>

      {/* 招待制の問い合わせ（lib/access.ts。始める日が決まるまでは出ない） */}
      <InviteInfo where="contact" contact={area.contact} />

      {/* 手続きの相談（lib/request-service.ts。公開の設定が入のときだけ出る） */}
      {REQUEST_SERVICE.enabled ? (
        <section className="card space-y-3">
          <h2 className="h-section">{t("手続きの相談")}</h2>
          <p className="text-base text-slate-700">{t("手続きで手が止まったら、Tsugirakuチームにメールで相談できます。区の窓口の連絡先は、「今週やること」の各手続きにも出しています。")}</p>
          <RequestLink variant="button" lang={lang} />
        </section>
      ) : null}

      <section className="card space-y-3">
        <h2 className="h-section">{t("名前を出さずに、まちがいを知らせる")}</h2>
        <p className="text-base text-slate-700">{t("メールアドレスも要りません。運営だけが読みます。返信はできません。")}</p>
        <FeedbackLink target="screen:contact" regionCode="" />
      </section>

      <section className="space-y-2 text-base text-slate-700">
        <h2 className="h-section">{t("よくある質問")}</h2>
        <dl className="space-y-3">
          <div>
            <dt className="font-bold text-ink">{t("情報は誰が確認していますか")}</dt>
            <dd>{t("公式ページ（区・東京都・国・厚生労働省「出産なび」）を読み、出典と確認日をつけて載せています。公式ページの変更は週1回自動で見張り、変わっていれば人が確かめてから更新します。")}</dd>
          </div>
          <div>
            <dt className="font-bold text-ink">{t("病院や企業からお金を受け取っていますか")}</dt>
            <dd>{t("病院からは受け取っていません。病院の画面に広告は置きません。記事に製品の紹介を載せる場合は、先頭に「PR」と明記します。")}</dd>
          </div>
          <div>
            <dt className="font-bold text-ink">{t("入力した内容はどこに保存されますか")}</dt>
            <dd>{rich(t("あなたの端末の中です。任意で「記録」に同意した場合だけ、集計のためにサーバーへ保存します。くわしくは<0>保存するものと取り消し</0>へ。"), [privacyLink])}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
