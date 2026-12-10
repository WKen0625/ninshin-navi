"use client";

import { Analytics } from "@vercel/analytics/next";

// アクセス解析（Vercel Web Analytics。クッキーを使わない。2026-12-10 運営者の指示）。
// 送るのはページの道筋（/tokyo/setagaya など）と、どこから来たかの印（utm_*）・記事の言語（lang）だけ。
// ほかの ?… は消す: パートナーに送るリンク（/share?d=…）には、予定日などの入力が入っているため。
// プライバシーポリシー §7 に書いた内容と合わせる。
const KEEP = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "lang"];

export function stripUrl(raw: string): string {
  const u = new URL(raw);
  const kept = new URLSearchParams();
  for (const k of KEEP) {
    const v = u.searchParams.get(k);
    if (v) kept.set(k, v.slice(0, 100));
  }
  const q = kept.toString();
  return `${u.origin}${u.pathname}${q ? `?${q}` : ""}`;
}

export function SiteAnalytics() {
  return <Analytics beforeSend={(event) => ({ ...event, url: stripUrl(event.url) })} />;
}
