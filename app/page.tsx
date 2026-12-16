import { InviteInfo } from "@/components/InviteInfo";
import type { Metadata } from "next";
import Link from "@/components/LangLink";
import { Icon, IconTile, type IconName, type Tone } from "@/components/Icon";
import { ArticleRows } from "@/components/ArticleRows";
import { SiteJsonLd } from "@/components/public/SiteJsonLd";
import { listArticles } from "@/lib/articles";
import { pageLang, type PageProps } from "@/lib/page-lang";
import { alternatesOf } from "@/lib/public-meta";
import { loadServiceArea } from "@/lib/service-area";
import { getT } from "@/lib/ui-dict";
import { rich, tk } from "@/lib/ui-i18n";
import { wardNameIn, WARDS } from "@/lib/wards";

// トップページ（/ と /<言語>。app/[lang]/page.tsx がこのページを使う）。どの言語でも同じ中身（2026-12-10 運営者の決定）
export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const lang = await pageLang(props);
  const t = getT(lang);
  const alt = alternatesOf("/", lang);
  return {
    alternates: { ...alt, languages: { ...alt.languages, "x-default": "/" } },
    // 検索結果の題名は、探す言葉（東京23区・妊娠・出産・手続き）を先に。サイト名は最後
    title: t("東京23区・横浜市の妊娠・出産の手続きナビ｜「次に何をするか」がすぐわかる｜Tsugiraku"),
    description: t("東京23区と横浜市の妊娠・出産の手続きを、住んでいる区・出産予定日・手元にある紙から「次にやること」の順に案内。分娩予約の締切、もらえるお金と実際の負担額も。すべての金額と期限に出典と確認日。ログインなし。製品の紹介はコラムにだけ、PRと明記して載せます。"),
  };
}

/** トップページで約束すること（東京アプリの型: 題名だけを短く。説明は「このサイトについて」へ） */
const PROMISES: { title: string; icon: IconName }[] = [
  { title: tk("すべての金額と期限に、出典と確認日"), icon: "document" },
  { title: tk("名前もログインも要りません"), icon: "lock" },
  { title: tk("医療の判断はしません"), icon: "stethoscope" },
];

/** Tsugirakuとは？（2026-12-12 運営者の指示: 「はじめる」のすぐ下に。登録なし・公式の情報・手続きの管理・パートナーと一緒に） */
const ABOUT: { title: string; body: string; icon: IconName }[] = [
  { title: tk("登録なしで使える"), body: tk("メールアドレスもGoogleアカウントも要りません。入力した内容は、お使いの端末の中に保存されます。"), icon: "lock" },
  { title: tk("公式の情報をひとつに"), body: tk("区・市・都県・国の公式ページから、期限・窓口・持ち物を集めています。金額と期限には、すべて出典と確認日を付けています。"), icon: "document" },
  { title: tk("手続きをまとめて管理"), body: tk("終わった手続きにチェックを付けると、残りの手続きと次の期限がひと目でわかります。"), icon: "check" },
  { title: tk("パートナーと一緒に"), body: tk("リンクを送るだけで、パートナーのスマホにも同じ一覧を写せます。"), icon: "share" },
];

/** できること（東京アプリのホームのタイルの型: アイコン＋短い名前＋1行）。押すとその画面へ（入力が無い人には「はじめる」が出る） */
const FEATURES: { title: string; body: string; icon: IconName; tone: Tone; href: string }[] = [
  { title: tk("次にやること"), body: tk("期限つきで1件ずつ"), icon: "flag", tone: "indigo", href: "/todo" },
  { title: tk("病院と締切"), body: tk("分娩予約の締切の目安"), icon: "hospital", tone: "sky", href: "/hospitals" },
  { title: tk("お金の見通し"), body: tk("費用−一時金−助成"), icon: "money", tone: "green", href: "/money" },
  { title: tk("助成金Navi"), body: tk("対象か・どこに出すか"), icon: "document", tone: "violet", href: "/subsidies" },
];

export default async function Home(props: PageProps) {
  const lang = await pageLang(props);
  const t = getT(lang);
  const area = loadServiceArea();
  // トップに出すコラムは3本（その言語の版があるもの）。妊娠がわかったばかりの人が最初に読むもの（妊娠初期）を先に、製品の回（PR）は後ろに
  const all = listArticles(lang);
  const articles = [...all.filter((a) => a.stage === "early" && !a.pr), ...all.filter((a) => a.stage !== "early" && !a.pr), ...all.filter((a) => a.pr)].slice(0, 3);
  return (
    <div className="space-y-8">
      <SiteJsonLd lang={lang} />

      {/* 1. はじめる（東京アプリの最初の画面の型: 何のアプリか1行・大きなボタン1つ） */}
      <section className="card space-y-5 px-5 py-7 text-center">
        <p className="text-base font-bold text-indigo-800">{t("東京23区・横浜市の妊娠・出産の手続き")}</p>
        {/* 改行の位置も訳の中に（<0></0> の所で改行） */}
        <h1 className="text-[1.9rem] leading-snug font-bold tracking-tight text-ink max-[359px]:text-[1.55rem]">{rich(t("次にやることが、<0></0>すぐわかる"), [() => <br key="0" />])}</h1>
        <p className="text-base text-slate-600">{t("区と予定日を入れるだけ。名前もログインも要りません。")}</p>
        <Link href="/navi" className="btn btn-primary w-full">{t("はじめる（約1分）")}</Link>
        <Link href="/tokyo" className="link justify-center">{t("入力しないで、区ごとの手続きを見る")}</Link>
        {/* 招待制の知らせ（lib/access.ts。始める日が決まるまでは出ない） */}
        <InviteInfo where="top" />
      </section>

      {/* 1-2. Tsugirakuとは？（はじめるのすぐ下。何のサイトかを、登録なし・公式の情報・管理・共有の4点で）
          目立たせるため、上を藍の帯（白い字・飾りの丸）にし、4点は薄い藍の枠に入れる。2026-12-13 */}
      <section aria-labelledby="what-is" className="overflow-hidden rounded-[1.25rem] border-2 border-indigo-200 bg-white shadow-card">
        <div className="relative overflow-hidden bg-gradient-to-br from-indigo-800 to-indigo-600 px-5 py-6 text-white">
          <span aria-hidden="true" className="pointer-events-none absolute -top-12 -right-10 size-40 rounded-full bg-white/10" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-14 right-20 size-28 rounded-full bg-white/10" />
          <p className="relative inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-bold">
            <Icon name="check" className="size-4" />
            {t("はじめての方へ")}
          </p>
          <h2 id="what-is" className="relative mt-3 text-[1.6rem] leading-tight font-bold tracking-tight">{t("Tsugirakuとは？")}</h2>
          <p className="relative mt-2 text-base leading-relaxed text-white/90">{t("東京23区と横浜市の妊娠・出産の手続きを、公式の情報をもとに「次にやること」の一覧にまとめ、ひとつずつ進められるサイトです。")}</p>
        </div>
        <ul className={`grid gap-3 p-4 ${lang === "ja" ? "min-[600px]:grid-cols-2" : ""}`}>
          {ABOUT.map((a) => (
            <li key={a.title} className="flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
              {/* 幅 360px 未満ではアイコンを出さず、文の幅を取る（細い列で縦長にならないように） */}
              <span className="max-[359px]:hidden"><IconTile name={a.icon} tone="hero" size="size-10" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-bold text-ink">{t(a.title)}</span>
                <span className="block text-base text-slate-600">{t(a.body)}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* 2. できること（2列のタイル） */}
      <section aria-labelledby="features" className="space-y-3">
        <h2 id="features" className="h-section">{t("できること")}</h2>
        {/* 日本語以外は文が長いので、幅 440px 未満では1列・横並びにする（2列だと説明が1行に数文字の縦長になる。2026-12-12） */}
        <ul className={`grid gap-3 ${lang === "ja" ? "grid-cols-2" : "grid-cols-1 min-[440px]:grid-cols-2"}`}>
          {FEATURES.map((f) => (
            <li key={f.title}>
              <Link href={f.href} className={`card flex h-full min-h-[7rem] flex-col justify-between gap-2 p-4 hover:border-indigo-300 ${lang === "ja" ? "" : "max-[439px]:min-h-0 max-[439px]:flex-row max-[439px]:items-center max-[439px]:justify-start max-[439px]:gap-4"}`}>
                <IconTile name={f.icon} tone={f.tone} size="size-11" />
                <span>
                  <span className="block text-base leading-snug font-bold text-ink">{t(f.title)}</span>
                  <span className="block text-sm text-slate-600">{t(f.body)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 3. 区を選ぶ（入力なしで読める区のページ） */}
      <section aria-labelledby="by-ward" className="space-y-3">
        <h2 id="by-ward" className="h-section">{t("区ごとの手続き")}</h2>
        <ul className="grid grid-cols-3 gap-2">
          {WARDS.map((w) => (
            <li key={w.code}><Link href={`/tokyo/${w.slug}`} className="flex min-h-12 items-center justify-center rounded-2xl border border-slate-200 bg-white px-2 text-base font-bold text-ink hover:border-indigo-300">{wardNameIn(w.code, lang) ?? w.name}</Link></li>
          ))}
        </ul>
        <Link href="/tokyo" className="link">{t("23区の違いを比べる")}</Link>
        {/* 横浜市（2026-12-10 追加。18区の窓口つき） */}
        <Link href="/yokohama" className="card card-quiet flex min-h-12 items-center justify-between gap-2 px-4 py-3 text-base font-bold text-ink hover:border-indigo-300">
          {t("横浜市の手続き（18区）")}
          <span aria-hidden="true" className="text-slate-400">›</span>
        </Link>
      </section>

      {/* 4. 出産準備リスト */}
      {/* 幅 360px 未満では、右の「›」を出さず、すき間を詰める（説明の列が細くなって、1行に数文字ずつの縦長になるのを防ぐ） */}
      <Link href="/junbi" className="card flex items-center gap-4 hover:border-indigo-300 max-[359px]:gap-3">
        <IconTile name="bag" tone="amber" size="size-12" />
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-bold text-ink">{t("出産準備リスト")}</span>
          <span className="block text-base text-slate-600">{t("時期ごとにチェックできる（PRを含みます）")}</span>
        </span>
        <Icon name="chevron" className="size-6 shrink-0 text-slate-400 max-[359px]:hidden" />
      </Link>

      {/* 5. 負担軽減コラム（題名だけの行） */}
      {articles.length > 0 ? (
        <section aria-labelledby="articles" className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 id="articles" className="h-section">{t("負担軽減コラム")}</h2>
            <Link href="/articles" className="link">{t("すべて見る")}</Link>
          </div>
          <ArticleRows articles={articles} />
        </section>
      ) : null}

      {/* 6. 守っていること（題名だけの行） */}
      <section aria-labelledby="promises" className="space-y-3">
        <h2 id="promises" className="h-section">{t("安心して使えるように")}</h2>
        <ul className="card divide-y divide-slate-100 p-0">
          {PROMISES.map((p) => (
            <li key={p.title} className="flex min-h-14 items-center gap-3 px-5 py-3">
              <Icon name={p.icon} className="size-6 shrink-0 text-indigo-700" />
              <span className="text-base font-bold text-ink">{t(p.title)}</span>
            </li>
          ))}
        </ul>
        <Link href="/about" className="link">{t("このサイトについて（運営・情報の作り方・PRの扱い）")}</Link>
      </section>

      <p className="text-base text-slate-600">
        {rich(t("対応している地域は{area}です。ほかの市区町村は準備中です。リクエストは <0>{contact}</0> へ。", { area: t(area.label), contact: area.contact }), [(s) => <a key="0" href={`mailto:${area.contact}`} className="link-inline">{s}</a>])}
      </p>
    </div>
  );
}
