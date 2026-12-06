"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/i18n";
import { REQUEST_TEXT } from "@/lib/request-i18n";
import { requestMailto } from "@/lib/request-service";
import type { Rules } from "@/lib/rules";
import { Icon } from "./Icon";
import { useFamilyState } from "./useFamilyState";

/**
 * 相談のはじめの1枚: どの手続きの相談か（わかれば）と、「メールで相談する」ボタン。
 * URL からは手続きの id と区のコードだけを受け取り、題名は制度データから引く（URL の文字をそのまま画面に出さない）。
 * 制度データは日本語なので、外国語の画面でも手続きの名前は日本語のまま出す（窓口で見せられる）。
 * サイトには何も保存しない。押すと、件名と本文のひな形（その言語）が入ったメールが開く。
 */
export function RequestStart({ contact, lang }: { contact: string; lang: Lang }) {
  const t = REQUEST_TEXT[lang];
  const params = useSearchParams();
  const { state } = useFamilyState();
  const stepId = params.get("step");
  const region = params.get("region") ?? state?.region_code ?? null;
  const [info, setInfo] = useState<{ title: string | null; regionName: string | null }>({ title: null, regionName: null });
  useEffect(() => {
    if (!region || !/^\d{5}$/.test(region)) return;
    let stale = false;
    fetch(`/api/rules?region=${region}`)
      .then((r) => r.json())
      .then((r: Rules) => {
        if (stale) return;
        const step = stepId ? r.steps.find((s) => s.id === stepId) : null;
        setInfo({ title: step?.title ?? null, regionName: r.regions.find((x) => x.code === region)?.name ?? null });
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [region, stepId]);
  const [before, after] = t.mailFallback.split("{contact}");
  return (
    <section className="card card-hero space-y-4">
      {info.title ? (
        <div>
          <p className="text-base font-bold text-indigo-800">{t.procedure}</p>
          <p className="text-lg leading-snug font-bold text-ink" lang="ja">{info.title}</p>
          {info.regionName ? <p className="text-base text-slate-600" lang="ja">{info.regionName.replace(/^東京都/, "")}</p> : null}
        </div>
      ) : null}
      <a href={requestMailto(contact, { ...info, lang })} className="btn btn-primary w-full px-4">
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
