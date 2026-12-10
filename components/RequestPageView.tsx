import Link from "@/components/LangLink";
import { Suspense } from "react";
import type { Lang } from "@/lib/i18n";
import { REQUEST_TEXT } from "@/lib/request-i18n";
import { REQUEST_SERVICE } from "@/lib/request-service";
import { loadServiceArea } from "@/lib/service-area";
import { getT } from "@/lib/ui-dict";
import { tk } from "@/lib/ui-i18n";
import { Icon } from "./Icon";
import { LangFonts } from "./LangFonts";
import { RequestStart } from "./RequestStart";

// 「Tsugirakuチームに相談する」の受付の画面（/request と /<lang>/request）。決まりと設定は lib/request-service.ts、文言は lib/request-i18n.ts。
// 受付はメールだけ。サイトには何も保存しない。

/**
 * 書類を作る形（partner・licensed）にしたときの、日本語の言い換え。ほかの言語は「案内だけ」の文言のまま出る（できることを多く言いすぎない側に倒す）。
 * 文は tk の印（画面では t() を通す。日本語のページではそのまま）
 */
const ORDER_JA = {
  partner: {
    title: tk("Tsugirakuチームに依頼する"),
    lead: tk("書類づくりを、資格のある専門家に頼めます。Tsugirakuチームが、受付と段取りを担当します。"),
    can: [tk("必要な書類の洗い出しと、もらえる場所の案内（Tsugirakuチーム）"), tk("書類の作成と、提出の代行（提携する行政書士・社会保険労務士）"), tk("提出先・期限・持ち物の確認")],
    cannot: [tk("税の申告（医療費控除など）の相談・書類の作成"), tk("医療の判断、病院のおすすめ")],
    fee: tk("手続きごとに、始める前に見積もりをメールでお知らせします。見積もりに同意するまで、費用はかかりません。"),
  },
  licensed: {
    title: tk("Tsugirakuチームに依頼する"),
    lead: tk("書類づくりを、資格のあるTsugirakuチームに頼めます。"),
    can: [tk("必要な書類の洗い出しと、もらえる場所の案内"), tk("書類の作成と、提出の代行（下の資格の範囲の書類）"), tk("提出先・期限・持ち物の確認")],
    cannot: [tk("資格の範囲の外の書類の作成"), tk("税の申告（医療費控除など）の相談・書類の作成"), tk("医療の判断、病院のおすすめ")],
    fee: tk("手続きごとに、始める前に見積もりをメールでお知らせします。見積もりに同意するまで、費用はかかりません。"),
  },
} as const;

/** 資格の名前（画面では t() を通す） */
const KIND_LABEL = { 行政書士: tk("行政書士"), 社会保険労務士: tk("社会保険労務士") } as const;

export function RequestPageView({ lang }: { lang: Lang }) {
  const t = getT(lang);
  const area = loadServiceArea();
  const base = REQUEST_TEXT[lang];
  const o = lang === "ja" && REQUEST_SERVICE.mode !== "support_only" ? ORDER_JA[REQUEST_SERVICE.mode] : null;
  const order = o ? { title: t(o.title), lead: t(o.lead), can: o.can.map((x) => t(x)), cannot: o.cannot.map((x) => t(x)), fee: t(o.fee) } : null;
  const text = order ? { ...base, ...order } : base;
  if (!REQUEST_SERVICE.enabled) {
    return (
      <div className="space-y-6">
        <h1 className="h-page">{t("Tsugirakuチームに相談する")}</h1>
        <p className="notice notice-info">{t("準備中です。始まるまでは、区の窓口の連絡先を「今週やること」の各手続きに出しています。")}</p>
        <Link href="/todo" className="btn btn-primary w-full">{t("今週やることを見る")}</Link>
      </div>
    );
  }
  return (
    <div className="space-y-6" lang={lang}>
      <LangFonts lang={lang} />
      <header className="space-y-2">
        <h1 className="h-page">{text.title}</h1>
        <p className="text-base text-slate-600">{text.lead}</p>
      </header>

      <Suspense fallback={<p className="text-base">…</p>}>
        <RequestStart contact={area.contact} lang={lang} />
      </Suspense>

      <section aria-labelledby="can" className="space-y-2">
        <h2 id="can" className="h-section">{text.canTitle}</h2>
        <ul className="card divide-y divide-slate-100 p-0">
          {text.can.map((x) => (
            <li key={x} className="flex items-start gap-3 px-5 py-3 text-base">
              <Icon name="check" className="mt-0.5 size-6 shrink-0 text-emerald-700" />
              <span>{x}</span>
            </li>
          ))}
        </ul>
      </section>

      {order && REQUEST_SERVICE.professionals.length > 0 ? (
        <section aria-labelledby="who" className="space-y-2">
          <h2 id="who" className="h-section">{t("書類を作る人")}</h2>
          <dl className="card facts">
            {REQUEST_SERVICE.professionals.map((p) => (
              <div key={`${p.kind}-${p.registration}`}>
                <dt>{t(KIND_LABEL[p.kind])}</dt>
                <dd>{t("{name}（登録番号 {registration}）", { name: p.name, registration: p.registration })}</dd>
              </div>
            ))}
          </dl>
          <p className="text-base text-slate-600">{t("手続きの種類に応じて、行政書士または社会保険労務士が担当します。")}</p>
        </section>
      ) : null}

      <section aria-labelledby="cannot" className="space-y-2">
        <h2 id="cannot" className="h-section">{text.cannotTitle}</h2>
        <ul className="card divide-y divide-slate-100 p-0">
          {text.cannot.map((x) => (
            <li key={x} className="px-5 py-3 text-base text-slate-700">{x}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="flow" className="space-y-2">
        <h2 id="flow" className="h-section">{text.flowTitle}</h2>
        <ol className="card divide-y divide-slate-100 p-0">
          {text.flow.map((f, i) => (
            <li key={f.title} className="space-y-1 px-5 py-4">
              {/* 番号と題名を1行に、説明はその下に幅いっぱいで（番号の横に説明を置くと細くなる） */}
              <h3 className="flex items-center gap-3 text-base leading-snug font-bold text-ink">
                <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-indigo-700 text-base font-bold text-white">{i + 1}</span>
                {f.title}
              </h3>
              <p className="text-base text-slate-600">{f.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="fee" className="space-y-2">
        <h2 id="fee" className="h-section">{text.feeTitle}</h2>
        <p className="text-base text-slate-700">{text.fee}</p>
      </section>

      <section aria-labelledby="privacy" className="space-y-2">
        <h2 id="privacy" className="h-section">{text.privacyTitle}</h2>
        <p className="text-base text-slate-700">{text.privacy}</p>
        <p className="text-base text-slate-700">{text.noHealth}</p>
        <Link href="/policy" className="link">{text.policy}</Link>
      </section>

      <p className="notice notice-muted">{text.disclaimer}</p>
    </div>
  );
}
