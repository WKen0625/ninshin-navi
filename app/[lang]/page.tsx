import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Disclosure } from "@/components/Disclosure";
import { Icon, type IconName } from "@/components/Icon";
import { LangFonts } from "@/components/LangFonts";
import { SiteJsonLd } from "@/components/public/SiteJsonLd";
import { listArticles } from "@/lib/articles";
import { articleOf, columnsOf, ENGLISH_HINT, FOREIGN_LANGS, HOME, isLang, type Lang } from "@/lib/i18n";
import { loadServiceArea } from "@/lib/service-area";

type Params = { params: Promise<{ lang: string }> };

// 日本語以外のトップページ（/en /zh /ko /ru）。文言は lib/i18n.ts の HOME
export function generateStaticParams() {
  return FOREIGN_LANGS.map((lang) => ({ lang }));
}
export const dynamicParams = false;

const PROMISE_ICONS: IconName[] = ["document", "lock", "stethoscope"];

const TITLE: Record<Exclude<Lang, "ja">, { title: string; description: string }> = {
  en: { title: "Tsugiraku｜Know your next step in pregnancy paperwork in Tokyo", description: "Enter your ward, due date and the papers you hold; get your next step, hospital booking deadlines and your estimated out-of-pocket cost. Every figure with its official source and check date." },
  zh: { title: "Tsugiraku｜东京的怀孕・分娩手续，马上知道下一步", description: "输入居住的区、预产期和手头的文件，即可得到下一步、分娩预约截止日和自付估算。每个数字都附官方出处和核对日期。" },
  ko: { title: "Tsugiraku｜도쿄의 임신·출산 절차, 다음 할 일을 바로", description: "사는 구·출산 예정일·갖고 있는 서류를 입력하면 다음 할 일, 분만 예약 마감, 실제 부담 추정이 나옵니다. 모든 숫자에 공식 출처와 확인일." },
  ru: { title: "Tsugiraku｜Документы при беременности в Токио: следующий шаг", description: "Введите район, дату родов и имеющиеся документы — получите следующий шаг, сроки записи в роддом и ориентировочную доплату. Каждая цифра с официальным источником и датой проверки." },
};

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang) || lang === "ja") return {};
  return { ...TITLE[lang], alternates: { canonical: `/${lang}`, languages: { ja: "/", en: "/en", zh: "/zh", ko: "/ko", ru: "/ru" } } };
}

export default async function HomeIntl({ params }: Params) {
  const { lang } = await params;
  if (!isLang(lang) || lang === "ja") notFound();
  const t = HOME[lang];
  const area = loadServiceArea();
  const articles = listArticles(lang).slice(0, 3);
  return (
    <div className="space-y-8" lang={lang}>
      <LangFonts lang={lang} />
      <SiteJsonLd lang={lang} />

      {/* 1. はじめる（日本語のトップと同じ型: 何のサイトか1行・見出し・大きなボタン1つ。説明が長い言語なので左寄せ） */}
      <section className="card space-y-5 px-5 py-7">
        <p className="text-base font-bold text-indigo-800">{t.chip}</p>
        <h1 className="text-[1.6rem] leading-snug font-bold tracking-tight text-ink">
          {t.h1a}
          <span className="block">{t.h1b}</span>
        </h1>
        <p className="text-base text-slate-600">{t.lead}</p>
        <Link href="/navi" className="btn btn-primary w-full px-4 text-base">{t.navi}</Link>
        <Link href={columnsOf(lang)} className="btn btn-ghost w-full px-4 text-base"><Icon name="book" className="size-6" />{t.columns}</Link>
      </section>

      <p className="notice notice-info">{t.naviNote}</p>
      {ENGLISH_HINT[lang] ? (
        <p className="text-base">
          <Link href="/en" hrefLang="en" className="link">{ENGLISH_HINT[lang]}</Link>
        </p>
      ) : null}

      {/* 2. 使い方（番号つきの行） */}
      <section aria-labelledby="how" className="space-y-3">
        <h2 id="how" className="h-section">{t.how}</h2>
        <ol className="card divide-y divide-slate-100 p-0">
          {t.steps.map((s, i) => (
            <li key={s.title} className="flex gap-4 px-5 py-4">
              <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-indigo-700 text-base font-bold text-white">{i + 1}</span>
              <div className="min-w-0">
                <h3 className="text-lg leading-snug font-bold text-ink">{s.title}</h3>
                <p className="text-base text-slate-600">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 3. 約束（題名だけ見せ、押すと説明が出る） */}
      <section aria-labelledby="promises" className="space-y-3">
        <h2 id="promises" className="h-section">{t.promises}</h2>
        <ul className="space-y-2">
          {t.promise.map((p, i) => (
            <li key={p.title}>
              <Disclosure summary={p.title}>
                <p className="flex gap-3 text-slate-700">
                  <Icon name={PROMISE_ICONS[i] ?? "check"} className="mt-0.5 size-6 shrink-0 text-indigo-700" />
                  <span>{p.body}</span>
                </p>
              </Disclosure>
            </li>
          ))}
        </ul>
      </section>

      {/* 4. コラム（題名だけの行。PRは一覧でも分かるように） */}
      {articles.length > 0 ? (
        <section aria-labelledby="columns" className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="columns" className="h-section">{t.columnsTitle}</h2>
            <Link href={columnsOf(lang)} className="link">{t.allColumns}</Link>
          </div>
          <ul className="card divide-y divide-slate-100 p-0">
            {articles.map((a) => (
              <li key={a.slug}>
                <Link href={articleOf(a.slug, lang)} className="flex min-h-14 items-center gap-3 px-5 py-3 hover:bg-slate-50">
                  <span className="min-w-0 flex-1 text-base leading-snug font-bold text-ink">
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

      {/* 5. 対応地域と運営 */}
      <section aria-labelledby="scope" className="space-y-2">
        <h2 id="scope" className="h-section">{t.coverage}</h2>
        <p className="text-base text-slate-600">{t.coverageBody(area.municipalities.length, area.contact)}</p>
      </section>

      <section aria-labelledby="operator" className="space-y-2">
        <h2 id="operator" className="h-section">{t.operator}</h2>
        <p className="text-base text-slate-600">{t.operatorBody(area.contact)}</p>
        <p className="flex flex-wrap gap-x-4">
          <Link href="/terms" className="link">{t.terms}</Link>
          <Link href="/policy" className="link">{t.policy}</Link>
        </p>
      </section>
    </div>
  );
}
