"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/i18n";
import { REQUEST_TEXT } from "@/lib/request-i18n";
import { bookingStepOf, requestMailto } from "@/lib/request-service";
import type { Rules } from "@/lib/rules";
import { wardNameIn } from "@/lib/wards";
import { Icon } from "./Icon";
import { useFamilyState } from "./useFamilyState";

/**
 * 相談のはじめの1枚: どの手続きの相談か（わかれば）と、「メールで相談する」ボタン。
 * URL からは手続きの id と区のコードだけを受け取り、題名は制度データから引く（URL の文字をそのまま画面に出さない）。
 * 制度データ（手続きの名前）は日本語だけなので、画面に出すのは日本語の受付だけ。外国語の受付には出さない（1ページ＝1言語。lib/i18n.ts）。
 * 外国語のメールのひな形には、手続きの番号と、その言語の区の名前を入れる（lib/request-service.ts の requestMailto）。
 * サイトには何も保存しない。押すと、件名と本文のひな形（その言語）が入ったメールが開く。
 */
export function RequestStart({ contact, lang }: { contact: string; lang: Lang }) {
  const t = REQUEST_TEXT[lang];
  const params = useSearchParams();
  const { state } = useFamilyState();
  const stepId = params.get("step");
  // 「病院と締切」の画面から来たとき（手続きの id は無い）。分娩予約の手続きの相談として開く
  const booking = params.get("about") === "booking";
  const raw = params.get("region") ?? state?.region_code ?? null;
  const region = raw && /^\d{5}$/.test(raw) ? raw : null;
  const [info, setInfo] = useState<{ title: string | null; stepId: string | null; regionName: string | null; loss: boolean }>({ title: null, stepId: null, regionName: null, loss: false });
  useEffect(() => {
    if (!region) return;
    let stale = false;
    fetch(`/api/rules?region=${region}`)
      .then((r) => r.json())
      .then((r: Rules) => {
        if (stale) return;
        const step = stepId ? r.steps.find((s) => s.id === stepId) : booking ? bookingStepOf(r.steps) : null;
        setInfo({ title: step?.title ?? null, stepId: step?.id ?? null, regionName: r.regions.find((x) => x.code === region)?.name ?? null, loss: step?.requires === "loss" });
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [region, stepId, booking]);
  const [before, after] = t.mailFallback.split("{contact}");
  // 区の名前: 日本語は制度データの名前、外国語はその言語の名前（23区のほかは入れない）
  const regionName = lang === "ja" ? info.regionName : region ? wardNameIn(region, lang) : null;
  return (
    <section className="card card-hero space-y-4">
      {lang === "ja" && info.title ? (
        <div>
          <p className="text-base font-bold text-indigo-800">相談する手続き</p>
          <p className="text-lg leading-snug font-bold text-ink">{info.title}</p>
          {info.regionName ? <p className="text-base text-slate-600">{info.regionName.replace(/^東京都/, "")}</p> : null}
        </div>
      ) : null}
      {/* 流産・死産のあとの手続きの相談では、ひな形で「出産予定日」をたずねない */}
      <a href={requestMailto(contact, { title: info.title, stepId: info.stepId, regionName, regionCode: regionName ? region : null, lang, loss: info.loss || state?.loss === true })} className="btn btn-primary w-full px-4">
        <Icon name="mail" className="size-5 shrink-0" />
        {t.mailButton}
      </a>
      <p className="text-base text-slate-600">{t.mailHint}</p>
      <p className="text-base text-slate-600">{t.langNote}</p>
      <p className="text-base text-slate-600">
        {before}<a href={`mailto:${contact}`} className="link-inline">{contact}</a>{after ?? ""}
      </p>
    </section>
  );
}
