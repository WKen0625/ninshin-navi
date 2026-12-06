"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { requestMailto } from "@/lib/request-service";
import type { Rules } from "@/lib/rules";
import { Icon } from "./Icon";
import { useFamilyState } from "./useFamilyState";

/**
 * 依頼のはじめの1枚: どの手続きの依頼か（わかれば）と、「メールで依頼する」ボタン。
 * URL からは手続きの id と区のコードだけを受け取り、題名は制度データから引く（URL の文字をそのまま画面に出さない）。
 * サイトには何も保存しない。押すと、件名と本文のひな形が入ったメールが開く。
 */
export function RequestStart({ contact }: { contact: string }) {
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
  return (
    <section className="card card-hero space-y-4">
      {info.title ? (
        <div>
          <p className="text-base font-bold text-indigo-800">依頼する手続き</p>
          <p className="text-lg leading-snug font-bold text-ink">{info.title}</p>
          {info.regionName ? <p className="text-base text-slate-600">{info.regionName.replace(/^東京都/, "")}</p> : null}
        </div>
      ) : null}
      <a href={requestMailto(contact, info)} className="btn btn-primary w-full">
        <Icon name="mail" className="size-5 shrink-0" />
        メールで依頼する
      </a>
      <p className="text-base text-slate-600">メールのアプリが開きます。氏名や住所は、まだ要りません。</p>
      <p className="text-base text-slate-600">
        開かないときは、<a href={`mailto:${contact}`} className="link-inline">{contact}</a> へ直接お送りください。
      </p>
    </section>
  );
}
