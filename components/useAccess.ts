"use client";

import { useCallback, useEffect, useState } from "react";
import { accessValid, isCodeShape, needsRecheck, normalizeCode, parseAccess, type Access, type AccessKind } from "@/lib/access";
import { todayLocal } from "./useFamilyState";

/** 招待コードで開けた印。入力（tsugiraku.family）とは別に持つ: 入力を消しても、コードを入れ直さずに済むように */
export const ACCESS_KEY = "tsugiraku.access";

type Reply = { ok?: boolean; kind?: AccessKind; until?: string | null };
const ask = (code: string, first: boolean) =>
  fetch("/api/access", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, first }) });

export type RedeemResult = "ok" | "invalid" | "busy" | "failed";

/**
 * 招待制（lib/access.ts）: この端末が、招待コードで開いてあるか。
 * loaded になるまでは「まだわからない」。30日ごとと、端末に残した期限を過ぎたときに、コードがまだ有効かを確かめ直す（つながらないときは、そのまま）。
 */
export function useAccess() {
  const [access, setAccess] = useState<Access | null>(null);
  const [loaded, setLoaded] = useState(false);
  /** 確かめ直したら、この端末のコードが使えなくなっていた（期限が切れた・止められた）。この画面を開いているあいだだけ覚えておく */
  const [ended, setEnded] = useState(false);
  const today = todayLocal();

  const store = useCallback((next: Access | null) => {
    setAccess(next);
    try {
      if (next) window.localStorage.setItem(ACCESS_KEY, JSON.stringify(next));
      else window.localStorage.removeItem(ACCESS_KEY);
    } catch {}
  }, []);

  useEffect(() => {
    let a: Access | null = null;
    try {
      a = parseAccess(window.localStorage.getItem(ACCESS_KEY));
    } catch {}
    setAccess(a);
    setLoaded(true);
    if (!a || !needsRecheck(a, todayLocal())) return;
    const saved = a;
    ask(saved.code, false)
      .then(async (res) => {
        if (res.status === 404) {
          setEnded(true);
          return store(null);
        }
        if (!res.ok) return;
        const r = (await res.json()) as Reply;
        if (r.ok && r.kind) store({ code: saved.code, kind: r.kind, until: r.until ?? null, checked: todayLocal() });
      })
      .catch(() => {});
  }, [store]);

  const redeem = useCallback(
    async (input: string): Promise<RedeemResult> => {
      const code = normalizeCode(input);
      if (!isCodeShape(code)) return "invalid";
      try {
        const res = await ask(code, true);
        if (res.status === 404 || res.status === 400) return "invalid";
        if (res.status === 429) return "busy";
        if (!res.ok) return "failed";
        const r = (await res.json()) as Reply;
        if (!r.ok || !r.kind) return "invalid";
        store({ code, kind: r.kind, until: r.until ?? null, checked: todayLocal() });
        setEnded(false);
        return "ok";
      } catch {
        return "failed";
      }
    },
    [store],
  );

  return { loaded, access, unlocked: accessValid(access, today), ended, redeem, clear: () => store(null) };
}
