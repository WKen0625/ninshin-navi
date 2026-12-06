import type { Metadata } from "next";
import Link from "next/link";
import { Icon, IconTile, type IconName, type Tone } from "@/components/Icon";
import { SiteJsonLd } from "@/components/public/SiteJsonLd";
import { listArticles } from "@/lib/articles";
import { WARDS } from "@/lib/wards";
import { loadServiceArea } from "@/lib/service-area";

export const metadata: Metadata = {
  alternates: { canonical: "/", languages: { ja: "/", en: "/en", zh: "/zh", ko: "/ko", ru: "/ru", "x-default": "/" } },
  // 検索結果の題名は、探す言葉（東京23区・妊娠・出産・手続き）を先に。サイト名は最後
  title: "東京23区の妊娠・出産の手続きナビ｜「次に何をするか」がすぐわかる｜Tsugiraku",
  description: "東京23区の妊娠・出産の手続きを、住んでいる区・出産予定日・手元にある紙から「次にやること」の順に案内。分娩予約の締切、もらえるお金と実際の負担額も。すべての金額と期限に出典と確認日。ログインなし。製品の紹介はコラムにだけ、PRと明記して載せます。",
};

/** トップページで約束すること（東京アプリの型: 題名だけを短く。説明は「このサイトについて」へ） */
const PROMISES: { title: string; icon: IconName }[] = [
  { title: "すべての金額と期限に、出典と確認日", icon: "document" },
  { title: "名前もログインも要りません", icon: "lock" },
  { title: "医療の判断はしません", icon: "stethoscope" },
];

/** できること（東京アプリのホームのタイルの型: アイコン＋短い名前＋1行）。押すとその画面へ（入力が無い人には「はじめる」が出る） */
const FEATURES: { title: string; body: string; icon: IconName; tone: Tone; href: string }[] = [
  { title: "次にやること", body: "期限つきで1件ずつ", icon: "flag", tone: "indigo", href: "/todo" },
  { title: "病院と締切", body: "分娩予約の締切の目安", icon: "hospital", tone: "sky", href: "/hospitals" },
  { title: "お金の見通し", body: "費用−一時金−助成", icon: "money", tone: "green", href: "/money" },
  { title: "助成金Navi", body: "対象か・どこに出すか", icon: "document", tone: "violet", href: "/subsidies" },
];

export default function Home() {
  const area = loadServiceArea();
  const articles = listArticles("ja").slice(0, 3);
  return (
    <div className="space-y-8">
      <SiteJsonLd />

      {/* 1. はじめる（東京アプリの最初の画面の型: 何のアプリか1行・大きなボタン1つ） */}
      <section className="card space-y-5 px-5 py-7 text-center">
        <p className="text-base font-bold text-indigo-800">東京23区の妊娠・出産の手続き</p>
        <h1 className="text-[1.9rem] leading-snug font-bold tracking-tight text-ink">次にやることが、<br />すぐわかる</h1>
        <p className="text-base text-slate-600">区と予定日を入れるだけ。名前もログインも要りません。</p>
        <Link href="/navi" className="btn btn-primary w-full">はじめる（約1分）</Link>
        <Link href="/tokyo" className="link justify-center">入力しないで、区ごとの手続きを見る</Link>
      </section>

      {/* 2. できること（2列のタイル） */}
      <section aria-labelledby="features" className="space-y-3">
        <h2 id="features" className="h-section">できること</h2>
        <ul className="grid grid-cols-2 gap-3">
          {FEATURES.map((f) => (
            <li key={f.title}>
              <Link href={f.href} className="card flex h-full min-h-[7rem] flex-col justify-between gap-2 p-4 hover:border-indigo-300">
                <IconTile name={f.icon} tone={f.tone} size="size-11" />
                <span>
                  <span className="block text-base leading-snug font-bold text-ink">{f.title}</span>
                  <span className="block text-sm text-slate-600">{f.body}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 3. 区を選ぶ（入力なしで読める区のページ） */}
      <section aria-labelledby="by-ward" className="space-y-3">
        <h2 id="by-ward" className="h-section">区ごとの手続き</h2>
        <ul className="grid grid-cols-3 gap-2">
          {WARDS.map((w) => (
            <li key={w.code}><Link href={`/tokyo/${w.slug}`} className="flex min-h-12 items-center justify-center rounded-2xl border border-slate-200 bg-white px-2 text-base font-bold text-ink hover:border-indigo-300">{w.name}</Link></li>
          ))}
        </ul>
        <Link href="/tokyo" className="link">23区の違いを比べる</Link>
      </section>

      {/* 4. 出産準備リスト */}
      <Link href="/junbi" className="card flex items-center gap-4 hover:border-indigo-300">
        <IconTile name="bag" tone="amber" size="size-12" />
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-bold text-ink">出産準備リスト</span>
          <span className="block text-base text-slate-600">時期ごとにチェックできる（PRを含みます）</span>
        </span>
        <Icon name="chevron" className="size-6 shrink-0 text-slate-400" />
      </Link>

      {/* 5. 負担軽減コラム（題名だけの行） */}
      {articles.length > 0 ? (
        <section aria-labelledby="articles" className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 id="articles" className="h-section">負担軽減コラム</h2>
            <Link href="/articles" className="link">すべて見る</Link>
          </div>
          <ul className="card divide-y divide-slate-100 p-0">
            {articles.map((a) => (
              <li key={a.slug}>
                <Link href={`/articles/${a.slug}`} className="flex min-h-14 items-center gap-3 px-5 py-3 hover:bg-slate-50">
                  <span className="min-w-0 flex-1 text-base leading-snug font-bold text-ink">
                    {/* 製品を紹介するコラムは、一覧でもPRと分かるように（原則8） */}
                    {a.pr ? <span className="mr-2 inline-block rounded-md border border-amber-300 bg-amber-50 px-1.5 text-sm font-bold text-amber-800">PR</span> : null}
                    {a.title}
                  </span>
                  <Icon name="chevron" className="size-5 shrink-0 text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* 6. 守っていること（題名だけの行） */}
      <section aria-labelledby="promises" className="space-y-3">
        <h2 id="promises" className="h-section">安心して使えるように</h2>
        <ul className="card divide-y divide-slate-100 p-0">
          {PROMISES.map((p) => (
            <li key={p.title} className="flex min-h-14 items-center gap-3 px-5 py-3">
              <Icon name={p.icon} className="size-6 shrink-0 text-indigo-700" />
              <span className="text-base font-bold text-ink">{p.title}</span>
            </li>
          ))}
        </ul>
        <Link href="/about" className="link">このサイトについて（運営・情報の作り方・PRの扱い）</Link>
      </section>

      <p className="text-base text-slate-600">
        対応している地域は{area.label}（{area.municipalities.length}区）です。ほかの市区町村は準備中です。リクエストは <a href={`mailto:${area.contact}`} className="link-inline">{area.contact}</a> へ。
      </p>
    </div>
  );
}
