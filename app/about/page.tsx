import type { Metadata } from "next";
import Link from "@/components/LangLink";
import { SectionHeading } from "@/components/Icon";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/public/JsonLd";
import { ORGANIZATION } from "@/components/public/SiteJsonLd";
import { localizeHref } from "@/lib/lang-href";
import { pageLang, type PageProps } from "@/lib/page-lang";
import { alternatesOf } from "@/lib/public-meta";
import { loadServiceArea } from "@/lib/service-area";
import { absUrl, OG_IMAGE } from "@/lib/site";
import { getT } from "@/lib/ui-dict";
import { rich, type T } from "@/lib/ui-i18n";

// このサイトについて: 誰が・何を・どう作っているか（運営者情報）。
// 検索エンジンは「誰が書いているか・どう確かめているか」を評価に使うので、トップ・コンタクト・規約に散らばっていた事実を1ページにまとめる。
// 書くのは、ほかのページ（利用規約・コンタクト・トップ・CLAUDE.md の設計原則）にすでにある事実だけ。

const descriptionOf = (t: T) => t("Tsugirakuは、東京23区の妊娠・出産の手続き（窓口・期限・持ち物・お金）を、区・東京都・国の公式ページをもとに案内するサイトです。運営者、情報の確かめ方、しないこと、製品の紹介（PR）の扱いをまとめました。");

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const lang = await pageLang(props);
  const t = getT(lang);
  const title = t("このサイトについて｜運営・情報の作り方・PRの扱い｜Tsugiraku");
  const description = descriptionOf(t);
  return { title, description, alternates: alternatesOf("/about", lang), openGraph: { images: [OG_IMAGE], title, description, url: localizeHref("/about", lang) } };
}

export default async function AboutPage(props: PageProps) {
  const lang = await pageLang(props);
  const t = getT(lang);
  const area = loadServiceArea();
  const mail = (s: string) => <a key="0" href={`mailto:${area.contact}`} className="link-inline">{s}</a>;
  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ name: t("トップ"), href: "/" }, { name: t("このサイトについて"), href: "/about" }]} />
      <header className="space-y-2">
        <h1 className="h-page">{t("このサイトについて")}</h1>
        <p className="text-lg text-slate-700">
          {t("Tsugiraku（つぎらく）は、東京23区に住む妊婦さんとご家族のための、妊娠・出産の手続きの案内サイトです。妊娠届から産後の助成まで、「次に何をするか」を、窓口・期限・持ち物・お金とあわせて出します。")}
        </p>
      </header>

      <section className="card space-y-2">
        <SectionHeading icon="mail" tone="slate">{t("運営者")}</SectionHeading>
        <p className="text-base">{rich(t("Tsugiraku事務局（個人による運営）。連絡先は <0>{contact}</0>（返事に数日かかることがあります）。", { contact: area.contact }), [mail])}</p>
        <p className="text-base text-slate-700">{t("対応している地域は{area}（{n}区）です。ほかの市区町村は準備中です。", { area: area.label === "東京23区" ? t("東京23区") : area.label, n: area.municipalities.length })}</p>
      </section>

      <section className="space-y-3">
        <SectionHeading icon="document">{t("情報の作り方")}</SectionHeading>
        <ul className="list-disc space-y-2 pl-6 text-base">
          <li>{t("手続きの窓口・期限・持ち物・金額は、区・東京都・国（こども家庭庁・厚生労働省など）の公式ページを読んで載せています。画面に出る数字には、出典へのリンクと「いつ確認したか」を必ず添えます。出典のない数字は、仕組みのうえで表示できません。")}</li>
          <li>{t("公式ページの変更は週1回、自動で見張っています。変わっていれば、人が公式ページを読み直してから更新します。確認中のものには「確認中」と表示します。")}</li>
          <li>{t("コラム（読みもの）は、制度の数字に出典と確認日を添えます。英語版がある記事は、日本語版と同じ数字と出典を使います。")}</li>
          <li>{rich(t("入力した内容（区・出産予定日・持っている紙）は、あなたの端末の中にだけ保存します。名前もログインも要りません。くわしくは<0>保存するものと取り消し</0>へ。"), [(s) => <Link key="0" href="/privacy" className="link-inline">{s}</Link>])}</li>
        </ul>
      </section>

      <section className="space-y-3">
        <SectionHeading icon="shield" tone="green">{t("しないこと")}</SectionHeading>
        <ul className="list-disc space-y-2 pl-6 text-base">
          <li>{t("医療の判断はしません。体調・受診のタイミング・薬やサプリの効果は書きません。手続き・締切・お金の案内に限り、画面には常に「最終確認は窓口・医療機関へ」と添えています。")}</li>
          <li>{t("病院のおすすめやランキングはしません。施設の並びは、公表されている予約締切の週が早い順だけです。病院の画面に広告や製品は置きません。")}</li>
          <li>{t("病院や企業から、情報の掲載の対価を受け取っていません。")}</li>
        </ul>
      </section>

      <section className="space-y-3">
        <SectionHeading icon="bag" tone="amber">{t("製品の紹介（PR）の扱い")}</SectionHeading>
        <ul className="list-disc space-y-2 pl-6 text-base">
          <li>{t("製品やサービスの紹介は、コラムと出産準備リストにだけ載せ、本文より前に「PR」と明記します。")}</li>
          <li>{t("紹介のリンクには、アフィリエイト（Amazonアソシエイト・楽天アフィリエイト・A8.netなど）を使うことがあります。リンク先で購入や申し込みがあると、運営に紹介料が入ることがあります。使っている仕組みは、記事の最後に明記します。")}</li>
          <li>{t("紹介料の有無で、手続きの案内や病院の情報は変わりません。製品は「選ぶときの例」として載せ、おすすめ順や効果の比較はしません。価格と在庫はリンク先で確かめてください。")}</li>
        </ul>
      </section>

      <section className="card card-quiet space-y-2">
        <SectionHeading icon="phone" tone="blue">{t("まちがいを見つけたら")}</SectionHeading>
        <p className="text-base">{rich(t("各画面の「まちがいを知らせる」（名前もメールアドレスも要りません）か、<0>コンタクト</0>から知らせてください。確かめたうえで直します。"), [(s) => <Link key="0" href="/contact" className="link-inline">{s}</Link>])}</p>
      </section>

      <p className="flex flex-wrap gap-x-4 text-base">
        <Link href="/terms" className="link">{t("利用規約")}</Link>
        <Link href="/policy" className="link">{t("プライバシーポリシー")}</Link>
        <Link href="/privacy" className="link">{t("保存するものと取り消し")}</Link>
        <Link href="/contact" className="link">{t("コンタクト")}</Link>
      </p>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: t("このサイトについて"),
          url: absUrl(localizeHref("/about", lang)),
          inLanguage: lang,
          description: descriptionOf(t),
          mainEntity: ORGANIZATION,
        }}
      />
    </div>
  );
}
