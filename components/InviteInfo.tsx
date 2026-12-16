"use client";

import { useEffect, useState } from "react";
import { ACCESS_GATE, gateStatus, type GateStatus } from "@/lib/access";
import { fmtDate } from "@/lib/ui-i18n";
import Link from "next/link";
import { Icon } from "./Icon";
import { useLang, useT } from "./UiLang";
import { todayLocal } from "./useFamilyState";

/**
 * 招待制（lib/access.ts）の知らせ。始める日が決まるまでは、何も出さない。
 * 日付で切り替わるので、作り置きのページ（トップ・コンタクト）でも、開いた人の端末の日付で決める。
 *  top     … トップ: 2件まではどなたでも・その先は招待制
 *  contact … コンタクト: 招待コードの問い合わせと、企業・団体での利用の問い合わせ（#invite）
 */
export function InviteInfo({ where, contact }: { where: "top" | "contact"; contact?: string }) {
  const t = useT();
  const lang = useLang();
  const [status, setStatus] = useState<GateStatus>("off");
  useEffect(() => setStatus(gateStatus(todayLocal())), []);
  // この枠は開いたあとに出るので、#invite で来た人には、出たところで枠まで送る
  useEffect(() => {
    if (where === "contact" && status !== "off" && window.location.hash === "#invite") document.getElementById("invite")?.scrollIntoView();
  }, [where, status]);
  if (status === "off") return null;
  const free = ACCESS_GATE.freeItems;
  const lead =
    status === "on"
      ? t("「今週やること」は{free}件まで、どなたでも使えます。その先と、「お金の見通し」「助成金Navi」は招待制です。", { free })
      : t("{date}から、「今週やること」は{free}件までどなたでも、その先は招待制になります。", { date: fmtDate(lang, ACCESS_GATE.startsOn!), free });

  if (where === "top") {
    return (
      <p className="notice notice-info text-left">
        {lead} {t("区ごとの手続きの一覧は、どなたでも読めます。招待コードのない方は、お問い合わせください。")}
      </p>
    );
  }

  const mail = (subject: string, body: string) => `mailto:${contact}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return (
    <section id="invite" className="card scroll-mt-4 space-y-3">
      <h2 className="h-section">{t("招待制について")}</h2>
      <p className="text-base text-slate-700">{lead}</p>
      <ul className="list-disc space-y-1 pl-6 text-base text-slate-700">
        <li>{t("お勤め先がTsugirakuを契約しているときは、人事・総務の担当の方から招待コードを受け取れます。")}</li>
        <li>{t("個人で続きを使いたい方、社員向けに導入したい企業・団体の方は、下のボタンからお問い合わせください。")}</li>
      </ul>
      <div className="flex flex-wrap gap-2">
        <a href={mail(t("招待コードについて"), t("住んでいる区・市: "))} className="btn btn-ghost"><Icon name="mail" className="size-5" />{t("招待コードについて")}</a>
        <a href={mail(t("企業・団体での利用（人事・総務の方）"), t("会社・団体の名前: \nご担当の方のお名前: \n社員の人数（おおよそ）: "))} className="btn btn-ghost"><Icon name="building" className="size-5" />{t("企業・団体での利用（人事・総務の方）")}</a>
      </div>
      {/* 企業・団体向けの案内は日本語だけなので、日本語の画面にだけ出す */}
      {lang === "ja" ? (
        <p className="text-base text-slate-700">
          人事・総務の方へ: 導入のメリット・しくみ・流れは、<Link href="/for-companies" className="link-inline">企業・団体の方へ</Link>にまとめています。
        </p>
      ) : null}
    </section>
  );
}
