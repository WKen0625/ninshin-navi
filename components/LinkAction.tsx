"use client";

import { useState } from "react";
import Link from "./LangLink";
import { useT } from "./UiLang";
import { setNotifyRegistration } from "./useFamilyState";

/** メールのリンク先。リンクを開いただけでは何もせず、ボタンを押したときだけ実行する（メールソフトの自動の下見で誤作動しないように）。 */
export function LinkAction({ purpose, id, sig }: { purpose: "confirm" | "unsubscribe"; id: string; sig: string }) {
  const t = useT();
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const confirm = purpose === "confirm";

  async function run() {
    setState("busy");
    const res = await fetch(`/api/notifications/${purpose}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, sig }) }).catch(() => null);
    if (res?.ok) {
      if (!confirm) setNotifyRegistration(null);
      return setState("done");
    }
    setError(((await res?.json().catch(() => null)) as { error?: string } | null)?.error ?? t("うまくいきませんでした。少し待ってからもう一度お試しください。"));
    setState("error");
  }

  if (state === "done") {
    return (
      <div className="space-y-4">
        <p role="status" className="notice notice-done">
          {confirm ? t("登録が完了しました。申請の期限が近いときなどに、週1回までメールでお知らせします。") : t("通知をやめました。メールアドレスと、預かっていた内容を消しました。")}
        </p>
        <Link href="/todo" className="link">{t("今週やることを見る")}</Link>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {state === "error" ? <p role="alert" className="notice notice-warn">{error}</p> : null}
      <button type="button" onClick={run} disabled={state === "busy"} className="btn btn-primary w-full text-lg">
        {state === "busy" ? t("処理しています…") : confirm ? t("登録を完了する") : t("通知をやめる（登録を消す）")}
      </button>
    </div>
  );
}
