import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/Icon";
import { RequestStart } from "@/components/RequestStart";
import { REQUEST_SERVICE, type RequestMode } from "@/lib/request-service";
import { loadServiceArea } from "@/lib/service-area";

// 「Tsugirakuチームに依頼する」の受付（2026-12-07）。決まりと設定は lib/request-service.ts。
// サービスの形（誰が書類を作るか・費用）が固まるまでは検索に出さない
export const metadata: Metadata = {
  title: "Tsugirakuチームに依頼する｜Tsugiraku",
  description: "妊娠・出産の手続きの書類づくりで手が止まったら、Tsugirakuチームに頼めます。受付はメールだけ。氏名や住所は、はじめは要りません。",
  alternates: { canonical: "/request" },
  robots: { index: false, follow: true },
};

/** 誰が書類を作るかで変わる文言（lib/request-service.ts の mode） */
const TEXT: Record<RequestMode, { lead: string; can: string[]; cannot: string[]; fee: string }> = {
  support_only: {
    lead: "書類づくりで手が止まったら、Tsugirakuチームに相談できます。",
    can: ["必要な書類の洗い出しと、もらえる場所の案内", "書き方の案内（書くのはご本人です）", "提出先・期限・持ち物の確認"],
    cannot: ["書類を代わりに作ること・提出の代行（法律で、行政書士・社会保険労務士などの資格が要ります）", "税の申告（医療費控除など）の相談", "医療の判断"],
    fee: "いまは無料です。有料のメニューを始めるときは、先にこの画面でお知らせします。",
  },
  partner: {
    lead: "書類づくりを、資格のある専門家に頼めます。Tsugirakuチームが、受付と段取りを担当します。",
    can: ["必要な書類の洗い出しと、もらえる場所の案内（Tsugirakuチーム）", "書類の作成と、提出の代行（提携する行政書士・社会保険労務士）", "提出先・期限・持ち物の確認"],
    cannot: ["税の申告（医療費控除など）の相談・書類の作成", "医療の判断"],
    fee: "手続きごとに、始める前に見積もりをメールでお知らせします。見積もりに同意するまで、費用はかかりません。",
  },
  licensed: {
    lead: "書類づくりを、資格のあるTsugirakuチームに頼めます。",
    can: ["必要な書類の洗い出しと、もらえる場所の案内", "書類の作成と、提出の代行（下の資格の範囲の書類）", "提出先・期限・持ち物の確認"],
    cannot: ["資格の範囲の外の書類の作成", "税の申告（医療費控除など）の相談・書類の作成", "医療の判断"],
    fee: "手続きごとに、始める前に見積もりをメールでお知らせします。見積もりに同意するまで、費用はかかりません。",
  },
};

const FLOW = [
  { title: "メールで依頼する", body: "上のボタンから。氏名や住所は、まだ要りません。" },
  { title: "Tsugirakuチームから返信", body: "できること・費用・要るものを、数日以内にお返事します。" },
  { title: "同意してから始める", body: "内容と費用に同意いただいてから始めます。途中でやめることもできます。" },
];

export default function RequestPage() {
  const area = loadServiceArea();
  if (!REQUEST_SERVICE.enabled) {
    return (
      <div className="space-y-6">
        <h1 className="h-page">Tsugirakuチームに依頼する</h1>
        <p className="notice notice-info">準備中です。始まるまでは、区の窓口の連絡先を「今週やること」の各手続きに出しています。</p>
        <Link href="/todo" className="btn btn-primary w-full">今週やることを見る</Link>
      </div>
    );
  }
  const t = TEXT[REQUEST_SERVICE.mode];
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="h-page">Tsugirakuチームに依頼する</h1>
        <p className="text-base text-slate-600">{t.lead}</p>
      </header>

      <Suspense fallback={<p className="text-base">読み込み中…</p>}>
        <RequestStart contact={area.contact} />
      </Suspense>

      <section aria-labelledby="can" className="space-y-2">
        <h2 id="can" className="h-section">できること</h2>
        <ul className="card divide-y divide-slate-100 p-0">
          {t.can.map((x) => (
            <li key={x} className="flex items-start gap-3 px-5 py-3 text-base">
              <Icon name="check" className="mt-0.5 size-6 shrink-0 text-emerald-700" />
              <span>{x}</span>
            </li>
          ))}
        </ul>
      </section>

      {REQUEST_SERVICE.professionals.length > 0 ? (
        <section aria-labelledby="who" className="space-y-2">
          <h2 id="who" className="h-section">書類を作る人</h2>
          <dl className="card facts">
            {REQUEST_SERVICE.professionals.map((p) => (
              <div key={`${p.kind}-${p.registration}`}>
                <dt>{p.kind}</dt>
                <dd>{p.name}（登録番号 {p.registration}）</dd>
              </div>
            ))}
          </dl>
          <p className="text-base text-slate-600">手続きの種類に応じて、行政書士または社会保険労務士が担当します。</p>
        </section>
      ) : null}

      <section aria-labelledby="cannot" className="space-y-2">
        <h2 id="cannot" className="h-section">できないこと</h2>
        <ul className="card divide-y divide-slate-100 p-0">
          {t.cannot.map((x) => (
            <li key={x} className="px-5 py-3 text-base text-slate-700">{x}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="flow" className="space-y-2">
        <h2 id="flow" className="h-section">流れ</h2>
        <ol className="card divide-y divide-slate-100 p-0">
          {FLOW.map((f, i) => (
            <li key={f.title} className="flex gap-4 px-5 py-4">
              <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-indigo-700 text-base font-bold text-white">{i + 1}</span>
              <div className="min-w-0">
                <h3 className="text-base leading-snug font-bold text-ink">{f.title}</h3>
                <p className="text-base text-slate-600">{f.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="fee" className="space-y-2">
        <h2 id="fee" className="h-section">費用</h2>
        <p className="text-base text-slate-700">{t.fee}</p>
      </section>

      <section aria-labelledby="privacy" className="space-y-2">
        <h2 id="privacy" className="h-section">個人情報</h2>
        <p className="text-base text-slate-700">この画面からは、サイトに何も保存しません。メールでいただいた内容は、依頼への対応にだけ使います。</p>
        <Link href="/policy" className="link">プライバシーポリシー</Link>
      </section>

      <p className="notice notice-muted">医療の判断はしません。最終確認は窓口・医療機関へ。</p>
    </div>
  );
}
