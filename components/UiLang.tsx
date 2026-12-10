"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useMemo } from "react";
import { langOf, type Lang } from "@/lib/i18n";
import { translate, type Dict, type T } from "@/lib/ui-i18n";

// 画面の文言の言語と辞書（app/[lang]/layout.tsx が、その言語の辞書だけを渡す）。日本語のページには無い（＝日本語のまま）。
const Ctx = createContext<{ lang: Lang; dict: Dict } | null>(null);

export function UiLangProvider({ lang, dict, children }: { lang: Lang; dict: Dict; children: React.ReactNode }) {
  const value = useMemo(() => ({ lang, dict }), [lang, dict]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** いまのページの言語。辞書の外（上の部分・下のタブ）では URL から決める */
export function useLang(): Lang {
  const ctx = useContext(Ctx);
  const path = usePathname();
  return ctx?.lang ?? langOf(path ?? "/", null);
}

/** 画面の文言を訳す t。日本語のページでは、文をそのまま返す */
export function useT(): T {
  const ctx = useContext(Ctx);
  return useMemo<T>(() => (ja, vars) => translate(ctx?.dict, ja, vars), [ctx]);
}
