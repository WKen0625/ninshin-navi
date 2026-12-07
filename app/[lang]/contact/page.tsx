import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LangFonts } from "@/components/LangFonts";
import { RequestLink } from "@/components/RequestLink";
import { CONTACT } from "@/lib/contact-i18n";
import { contactOf, FOREIGN_LANGS, isLang, LANGS, pageTitle } from "@/lib/i18n";
import { REQUEST_SERVICE } from "@/lib/request-service";
import { loadServiceArea } from "@/lib/service-area";

type Params = { params: Promise<{ lang: string }> };

// コンタクト（英語・中国語・韓国語・ロシア語）。日本語は /contact（app/contact/page.tsx）。文言は lib/contact-i18n.ts。
// 外国語のページの「コンタクト」が、その言語のまま開くようにする（1ページ＝1言語。lib/i18n.ts）。メール（mailto）だけ。サイトには何も保存しない
export function generateStaticParams() {
  return FOREIGN_LANGS.map((lang) => ({ lang }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang) || lang === "ja") return {};
  return {
    title: pageTitle(lang, CONTACT[lang].title),
    description: CONTACT[lang].lead,
    alternates: { canonical: contactOf(lang), languages: Object.fromEntries(LANGS.map((l) => [l, contactOf(l)])) },
  };
}

export default async function ContactIntl({ params }: Params) {
  const { lang } = await params;
  if (!isLang(lang) || lang === "ja") notFound();
  const t = CONTACT[lang];
  const area = loadServiceArea();
  return (
    <div className="space-y-8" lang={lang}>
      <LangFonts lang={lang} />
      <header className="space-y-2">
        <h1 className="h-page">{t.title}</h1>
        <p className="text-base text-slate-700">{t.lead}</p>
      </header>

      <section className="card space-y-3">
        <h2 className="h-section">{t.mailTitle}</h2>
        <p className="text-base">
          <a href={`mailto:${area.contact}`} className="link text-lg">{area.contact}</a>
        </p>
        <p className="text-base text-slate-700">{t.mailHint}</p>
        <ul className="flex flex-wrap gap-2">
          {t.subjects.map((s) => (
            <li key={s.label}>
              <a href={`mailto:${area.contact}?subject=${encodeURIComponent(s.label)}&body=${encodeURIComponent(s.body)}`} className="btn btn-ghost">{s.label}</a>
            </li>
          ))}
        </ul>
        <p className="notice notice-info">{t.noHealth}</p>
      </section>

      {/* 手続きの相談（lib/request-service.ts。公開の設定が入のときだけ出る） */}
      {REQUEST_SERVICE.enabled ? (
        <section className="card space-y-3">
          <h2 className="h-section">{t.askTitle}</h2>
          <p className="text-base text-slate-700">{t.askBody}</p>
          <RequestLink variant="button" lang={lang} />
        </section>
      ) : null}

      <section className="space-y-2 text-base text-slate-700">
        <h2 className="h-section">{t.faqTitle}</h2>
        <dl className="space-y-3">
          {t.faq.map((f) => (
            <div key={f.q}>
              <dt className="font-bold text-ink">{f.q}</dt>
              <dd>{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
