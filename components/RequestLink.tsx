"use client";

import Link from "@/components/LangLink";
import type { Lang } from "@/lib/i18n";
import { requestable, requestButtonLabel, requestHref, requestShown } from "@/lib/request-service";
import { Icon } from "./Icon";
import { useLang } from "./UiLang";

/**
 * 「Tsugirakuチームに相談する」。手続きのあるところすべてに置く（lib/request-service.ts の enabled が true のときだけ）。
 * - button: 枠線のボタン（次にやること・公開ページ・コラムの最後）
 * - row: カードの下の1行（このあとの手続き・助成金Navi）
 * - link: 文の中・開閉の中のリンク
 * lang: ページの言語。渡さなければ、いまのページの言語（URL で決まる。日本語のページは日本語。components/UiLang.tsx の useLang）。
 *   ブラウザの言語では決めない（2026-12-07 運営者の指摘「日本語のページに英語のボタンが出ている」。1ページ＝1言語。lib/i18n.ts）。
 *   日本語が難しい人は、右上の言語ボタン（"Language"）から自分の言語のページへ行き、そこの相談ボタンを使う。
 * freeOnly: 「病院と締切」の画面と、流産・死産のときの画面で使う。案内だけ（無料）のあいだだけ出る（lib/request-service.ts の requestShown）。
 * about="booking": 「病院と締切」の画面から。分娩予約の相談として受付を開く。
 */
export function RequestLink({ step, targets = [], regionCode, variant = "link", lang: langProp, className = "", freeOnly = false, about }: { step?: { id: string; title: string; deadline_base?: string | null } | null; targets?: readonly string[]; regionCode?: string | null; variant?: "button" | "row" | "link"; lang?: Lang; className?: string; freeOnly?: boolean; about?: "booking" }) {
  const pageLang = useLang();
  const lang = langProp ?? pageLang;
  if (!requestShown({ freeOnly })) return null;
  if (step && !requestable(step, targets)) return null;
  const href = requestHref(step?.id, regionCode, lang, about);
  const label = requestButtonLabel(lang);
  if (variant === "button") {
    // 印は付けない（付けると、スマホの幅で文字が2行に折れる）
    return <Link href={href} className={`btn btn-ghost w-full px-3 text-base ${className}`}>{label}</Link>;
  }
  if (variant === "row") {
    return (
      <Link href={href} className={`flex min-h-11 items-center justify-between gap-2 text-base font-bold text-indigo-800 ${className}`}>
        {/* 印は付けない（付けると、カードの幅で文字が2行に折れる） */}
        <span className="min-w-0">{label}</span>
        <Icon name="chevron" className="size-5 shrink-0 text-slate-400" />
      </Link>
    );
  }
  return (
    <Link href={href} className={`link ${className}`}>
      <Icon name="mail" className="mr-1.5 size-5" />
      {label}
    </Link>
  );
}
