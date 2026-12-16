"use client";

import { useState } from "react";
import { ACCESS_GATE } from "@/lib/access";
import { WARDS } from "@/lib/wards";
import { Icon, IconTile } from "./Icon";
import Link from "./LangLink";
import { useT } from "./UiLang";
import type { RedeemResult } from "./useAccess";

/** その区の手続きの一覧（誰でも読めるページ）。横浜市は市のページ */
export const publicListHref = (regionCode: string) => {
  const w = WARDS.find((x) => x.code === regionCode);
  return w ? `/tokyo/${w.slug}` : regionCode.startsWith("141") ? "/yokohama" : "/tokyo";
};

/**
 * 招待制の案内（lib/access.ts）。「今週やること」の3件目から先の代わりに出す。
 * 招待コードを入れる欄・問い合わせ・誰でも読める区のページへの案内。
 * hidden = 出していない手続きの数、soon = そのうち期限が30日以内（過ぎたものも含む）の数
 * ended = この端末に入れてあったコードが、使えなくなった（期限が切れた・新しいコードに変わった）
 */
export function InviteGate({ hidden, soon, regionCode, redeem, ended = false, what = "list" }: { hidden: number; soon: number; regionCode: string; redeem: (code: string) => Promise<RedeemResult>; ended?: boolean; what?: "list" | "print" | "money" | "subsidies" }) {
  const t = useT();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const r = await redeem(code);
    setBusy(false);
    if (r === "ok") return;
    setError(
      r === "invalid" ? t("このコードは使えません。文字を確かめるか、コードを受け取った先にお問い合わせください。")
      : r === "busy" ? t("短い時間に何度も試されています。1時間ほど待ってからお試しください。")
      : t("確かめられませんでした。少し待ってから、もう一度お試しください。"),
    );
  }

  return (
    <section aria-labelledby="invite-gate" className="overflow-hidden rounded-[1.25rem] border-2 border-indigo-200 bg-white shadow-card">
      <div className="flex items-start gap-3 bg-indigo-50 px-5 py-4">
        <IconTile name="lock" tone="hero" size="size-11" />
        <div className="min-w-0">
          <h2 id="invite-gate" className="text-lg leading-snug font-bold text-ink">{t("ここから先は招待制です")}</h2>
          <p className="text-base text-slate-700">
            {what === "print"
              ? t("1枚にまとめた一覧の印刷は、招待コードをお持ちの方だけが使えます。")
              : what === "money" || what === "subsidies"
              ? t("「{name}」は、招待コードをお持ちの方だけが使えます。「今週やること」は{free}件まで、どなたでも使えます。", { name: what === "money" ? t("お金の見通し") : t("助成金Navi"), free: ACCESS_GATE.freeItems })
              : t("「今週やること」は{free}件まで、どなたでも使えます。このあとの{n}件は、招待コードをお持ちの方だけが見られます。", { free: ACCESS_GATE.freeItems, n: hidden })}
          </p>
        </div>
      </div>
      <div className="space-y-4 p-5">
        {ended ? <p role="status" className="notice notice-warn">{t("この端末に入れてあった招待コードは、使えなくなりました（期限が切れたか、新しいコードに変わりました）。コードを受け取った先にお確かめください。")}</p> : null}
        {soon > 0 ? (
          <p className="notice notice-warn">
            {t("見えていない手続きのうち{n}件は、期限が30日以内です。区の手続きの一覧は、どなたでも読めます。", { n: soon })}{" "}
            <Link href={publicListHref(regionCode)} className="link-inline">{t("区の手続きの一覧を開く")}</Link>
          </p>
        ) : null}
        <form onSubmit={submit} className="space-y-2">
          <label className="block text-base font-bold text-ink" htmlFor="invite-code">{t("招待コードをお持ちの方")}</label>
          <input id="invite-code" className="field mt-0 tracking-widest uppercase" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} inputMode="text" maxLength={40} placeholder="TSG-XXXX-XXXX" />
          <button type="submit" className="btn btn-primary w-full" disabled={busy || code.trim().length < 8}>
            <Icon name="check" className="size-5" />
            {busy ? t("確かめています…") : t("コードを使う")}
          </button>
          {error ? <p role="alert" className="notice notice-warn">{error}</p> : null}
          <p className="text-base text-slate-600">{t("お勤め先がTsugirakuを契約しているときは、人事・総務の担当の方からコードを受け取れます。コードを入れても、だれが使ったかは、お勤め先にも運営にも伝わりません。")}</p>
        </form>
        <div className="space-y-2 border-t border-slate-200 pt-4">
          <p className="text-base font-bold text-ink">{t("コードをお持ちでない方")}</p>
          <p className="text-base text-slate-700">{t("続きを使いたい方は、お問い合わせください。ご案内します。")}</p>
          <Link href="/contact#invite" className="btn btn-ghost w-full">
            <Icon name="mail" className="size-5" />
            {t("問い合わせる")}
          </Link>
          {soon === 0 ? (
            <p className="text-base text-slate-600">
              {t("区の手続きの一覧（期限の計算なし）は、どなたでも読めます。")}{" "}
              <Link href={publicListHref(regionCode)} className="link-inline">{t("区の手続きの一覧を開く")}</Link>
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
