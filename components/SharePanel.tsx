"use client";

import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";
import { localizeHref } from "@/lib/lang-href";
import { decodeShare, encodeShare, shareCodeFrom, shareUrl } from "@/lib/share";
import type { FamilyState } from "@/lib/family-state";
import { fmtDate } from "@/lib/ui-i18n";
import { wardNameIn } from "@/lib/wards";
import { Icon, SectionHeading } from "./Icon";
import Link from "./LangLink";
import { useLang, useT } from "./UiLang";
import { useFamilyState } from "./useFamilyState";

/** 区の名前。日本語は保存した名前（「東京都港区」）のまま、ほかの言語はその言語の区の名前 */
const regionIn = (lang: Lang, s: FamilyState) => (lang === "ja" ? s.region_name : wardNameIn(s.region_code, lang) ?? s.region_name);

/**
 * 入力内容をもう1台の端末に写す（パートナーのスマホなど）。ログインなし・サーバーに送らない。
 *  出す側: この端末の入力を QR とリンクにする。
 *  受け取る側: リンク（#d=。前の形の ?d= も）を開くと内容を確かめてから、この端末の入力を置き換える。
 */
export function SharePanel() {
  const t = useT();
  const lang = useLang();
  // 日付は、その言語の書き方（日本語は「2026年11月9日」）
  const fmt = (d: string) => fmtDate(lang, d);
  const { state, loaded, save } = useFamilyState();
  const router = useRouter();
  // リンクの中身は # より後ろ（サーバーに送られない）。読んだら、アドレス欄からは消す（ほかの画面へ移ったときに、アクセス解析に URL ごと渡らないように）
  // undefined = まだ読んでいない
  const [d, setD] = useState<string | null | undefined>(undefined);
  const [incoming, setIncoming] = useState<FamilyState | null | "broken">(null);
  const [url, setUrl] = useState("");
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);

  // 1回だけ読む（開発時に効果が2回走っても、消したあとのアドレス欄を読み直さない）
  const read = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (read.current === undefined) {
      read.current = shareCodeFrom(window.location.hash, window.location.search);
      if (read.current) window.history.replaceState(window.history.state, "", window.location.pathname);
    }
    setD(read.current);
    // この画面を開いたまま、別のリンク（#d=…）を開いたとき
    const onHash = () => {
      const code = shareCodeFrom(window.location.hash, "");
      if (!code) return;
      window.history.replaceState(window.history.state, "", window.location.pathname);
      setD(code);
      decodeShare(code).then((s) => setIncoming(s ?? "broken"));
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (!d) return;
    decodeShare(d).then((s) => setIncoming(s ?? "broken"));
  }, [d]);

  useEffect(() => {
    if (!state || d !== null) return;
    encodeShare(state).then(async (code) => {
      const u = shareUrl(window.location.origin, code, lang);
      setUrl(u);
      setQr(await QRCode.toDataURL(u, { width: 320, margin: 1, errorCorrectionLevel: "M" }));
    });
  }, [state, d, lang]);

  if (!loaded || d === undefined) return <p className="text-base">{t("読み込み中…")}</p>;

  // 受け取る側
  if (d) {
    if (incoming === null) return <p className="text-base">{t("読み込み中…")}</p>;
    if (incoming === "broken") return <p className="notice notice-warn">{t("このリンクは読めませんでした。出した側で、もう一度QRコードを作ってください。")}</p>;
    return (
      <div className="space-y-5">
        <SectionHeading as="h1" icon="download" tone="green" className="text-[1.75rem]">{t("この内容を取り込む")}</SectionHeading>
        <div className="card space-y-1 text-base">
          <p><b>{regionIn(lang, incoming)}</b></p>
          <p>{incoming.birth_date ? t("出産日 {date}", { date: fmt(incoming.birth_date) }) : t("予定日 {date}", { date: fmt(incoming.due_date) })}</p>
          <p>{t("手元にある紙 {papers}件・終わった手続き {done}件", { papers: incoming.held_documents.length, done: incoming.progress.length })}</p>
        </div>
        {state ? <p className="notice notice-warn">{state.birth_date ? t("この端末にある入力（{region}・出産日 {date}）は置き換わります。", { region: regionIn(lang, state), date: fmt(state.birth_date) }) : t("この端末にある入力（{region}・予定日 {date}）は置き換わります。", { region: regionIn(lang, state), date: fmt(state.due_date) })}</p> : null}
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="btn btn-primary col-span-2" onClick={() => { save(incoming); router.push(localizeHref("/todo", lang)); }}>
            <Icon name="check" className="size-5" />{t("取り込んで「今週やること」を見る")}
          </button>
          <Link href={state ? "/todo" : "/navi"} className="btn btn-ghost col-span-2">{t("やめる")}</Link>
        </div>
      </div>
    );
  }

  // 出す側
  if (!state) {
    return (
      <div className="space-y-4">
        <p className="text-base">{t("まだ入力がありません。")}</p>
        <Link href="/navi" className="link">{t("最初の入力へ")}</Link>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <SectionHeading as="h1" icon="globe" tone="violet" className="text-[1.75rem]">{t("パートナーの端末にも出す")}</SectionHeading>
      <p className="text-base text-slate-700">{t("相手のスマホでこのQRコードを読むか、リンクを送ると、同じ「今週やること」が相手の端末にも出ます。ログインは要りません。")}</p>
      {qr ? (
        <div className="card flex flex-col items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt={t("入力内容を写すためのQRコード")} width={320} height={320} className="size-64 rounded-xl" />
          <button
            type="button"
            className="btn btn-ghost btn-wide"
            onClick={async () => {
              try {
                if (navigator.share) await navigator.share({ title: "Tsugiraku Navi", url });
                else {
                  await navigator.clipboard.writeText(url);
                  setCopied(true);
                }
              } catch {
                /* 取り消し */
              }
            }}
          >
            <Icon name="external" className="size-5" />
            {copied ? t("リンクをコピーしました") : t("リンクを送る・コピーする")}
          </button>
        </div>
      ) : (
        <p className="text-base">{t("QRコードを作っています…")}</p>
      )}
      {url ? (
        <details className="text-base text-slate-600">
          <summary className="min-h-11 cursor-pointer">{t("リンクの文字そのもの（コピーできないとき）")}</summary>
          <p className="break-all rounded-xl bg-slate-100 p-3 select-all" data-share-url>{url}</p>
        </details>
      ) : null}
      <div className="notice notice-info space-y-1">
        <p className="font-bold">{t("知っておいてほしいこと")}</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>{t("リンクの中に、区・予定日・持っている紙・終わった手続きが入っています。リンクを知っている人は読めるので、送る相手を確かめてください。")}</li>
          <li>{t("写したあとは、それぞれの端末で別々に進みます（片方で「完了」を押しても、もう片方には反映されません）。ときどき写し直すか、担当を分けて使ってください。")}</li>
          <li>{t("Tsugirakuのサーバーには送りません。")}</li>
        </ul>
      </div>
      <Link href="/todo" className="link">{t("今週やることへ戻る")}</Link>
    </div>
  );
}
