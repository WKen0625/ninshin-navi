"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RequestLink } from "./RequestLink";

/**
 * Navi本体は日本語。日本語が難しい人に、英語の案内と「画面全体の翻訳」を1行で知らせる。
 * ブラウザの言語が日本語の人には出さない（文字を減らす。東京アプリの画面に倣い、要る人にだけ出す）
 */
export function LangHint() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
    setShow(!langs.some((l) => /^ja\b/i.test(l ?? "")));
  }, []);
  if (!show) return null;
  return (
    <p className="notice notice-muted text-base" lang="ja">
      <Link href="/en" hrefLang="en" lang="en" className="link-inline font-bold">English guide</Link>
      <span className="mx-2">／</span>
      日本語が難しいときは、ブラウザの翻訳機能（Chrome・Safariの「このページを翻訳」）で画面全体を翻訳できます。
      {/* その人の言語で「Tsugirakuチームに相談する」（lib/request-service.ts） */}
      <span className="mt-1 block"><RequestLink /></span>
    </p>
  );
}
