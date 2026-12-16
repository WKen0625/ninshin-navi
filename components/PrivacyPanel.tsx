"use client";

import { useState } from "react";
import { useAccess } from "./useAccess";
import { countBookings } from "@/lib/archive";
import { useT } from "./UiLang";
import { forgetDeviceId, getDeviceId, getNotifyRegistration, setNotifyRegistration, useArchive, useFamilyState } from "./useFamilyState";

const button = "btn btn-ghost";

export function PrivacyPanel() {
  const t = useT();
  const { state, loaded, save } = useFamilyState();
  const { archive, saveArchive } = useArchive();
  const [message, setMessage] = useState("");
  const { access, clear: clearAccess } = useAccess();

  async function withdraw() {
    const deviceId = getDeviceId(false);
    if (deviceId) {
      const res = await fetch("/api/reports", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ device_id: deviceId }) }).catch(() => null);
      if (!res?.ok) return setMessage(t("消せませんでした。少し待ってからもう一度押してください。"));
      const { deleted } = (await res.json()) as { deleted: number };
      forgetDeviceId();
      setMessage(t("同意を取り消し、この端末から送った記録を{n}件消しました。", { n: deleted }));
    } else {
      setMessage(t("同意を取り消しました。この端末から送った記録はありません。"));
    }
    if (state) save({ ...state, consent_survey: false, consent_sensitive: false });
  }

  async function eraseAll() {
    // メール通知を登録していれば、サーバーで預かっている内容も一緒に消す
    const reg = getNotifyRegistration();
    if (reg) {
      const res = await fetch("/api/notifications", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: reg.token }) }).catch(() => null);
      if (!res?.ok) return setMessage(t("メール通知の登録を消せませんでした。少し待ってからもう一度押してください。"));
      setNotifyRegistration(null);
    }
    save(null);
    setMessage(reg ? t("この端末の入力と、メール通知の登録を消しました。") : t("この端末に保存していた入力を消しました。"));
  }

  if (!loaded) return <p className="text-base">{t("読み込み中…")}</p>;
  return (
    <section className="space-y-4">
      <h2 className="h-section">{t("いまの状態")}</h2>
      <ul className="list-disc space-y-1 pl-6 text-base">
        <li>{t("この端末への入力の保存: {value}", { value: state ? t("あり") : t("なし") })}</li>
        <li>{t("記録（アンケート）への同意: {value}", { value: state?.consent_survey ? t("同意している") : t("同意していない") })}</li>
        <li>{t("分娩方法など任意項目への同意: {value}", { value: state?.consent_sensitive ? t("同意している") : t("同意していない") })}</li>
        <li>{t("「わからない」の印: {n}件（この端末）", { n: state?.stuck.length ?? 0 })}</li>
        <li>{t("分娩予約の記録のアーカイブ: {n}件（この端末。妊娠{times}回分）", { n: countBookings(archive), times: archive.pregnancies.length })}</li>
        {access ? <li>{t("招待コード: この端末に保存しています")}</li> : null}
      </ul>
      <div className="flex flex-wrap gap-3">
        <button type="button" className={button} onClick={withdraw}>{t("同意を取り消して、送った記録を消す")}</button>
        <button type="button" className={button} onClick={eraseAll}>{t("この端末の入力をすべて消す")}</button>
        {countBookings(archive) > 0 ? (
          <button type="button" className={button} onClick={() => { saveArchive({ pregnancies: [] }); setMessage(t("分娩予約の記録のアーカイブを、この端末から消しました。")); }}>{t("予約の記録のアーカイブを消す")}</button>
        ) : null}
        {access ? (
          <button type="button" className={button} onClick={() => { clearAccess(); setMessage(t("招待コードを、この端末から消しました。")); }}>{t("招待コードを消す")}</button>
        ) : null}
      </div>
      {message ? <p role="status" className="notice notice-done">{message}</p> : null}
    </section>
  );
}
