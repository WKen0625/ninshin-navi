"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { localizeHref } from "@/lib/lang-href";
import { useLang } from "./UiLang";

/**
 * サイトの中のリンク。いまのページの言語の版へ送る（/todo → /en/todo）。next/link の代わりに使う（import Link from "@/components/LangLink"）。
 * 日本語のページでは、next/link と同じ。
 */
export default function LangLink({ href, ...rest }: ComponentProps<typeof Link>) {
  const lang = useLang();
  const to = typeof href === "string" ? localizeHref(href, lang) : href;
  return <Link href={to} {...rest} />;
}
