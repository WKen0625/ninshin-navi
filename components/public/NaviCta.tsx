import Link from "@/components/LangLink";
import type { Lang } from "@/lib/i18n";
import { getT } from "@/lib/ui-dict";
import { wardNameIn, type Ward } from "@/lib/wards";
import { Icon } from "../Icon";
import { RequestLink } from "../RequestLink";

/** 公開ページから Navi へ: 自分の予定日で期限を出す（区を選んだ状態で入口を開く）。lang はページの言語 */
export function NaviCta({ ward, step, targets, lang = "ja" }: { ward: Ward | null; /** 手続き1件のページでは、その手続きの相談として送る */ step?: { id: string; title: string; deadline_base?: string | null }; targets?: readonly string[]; lang?: Lang }) {
  const t = getT(lang);
  return (
    <section className="card card-hero space-y-3">
      <p className="text-xl font-bold text-ink">{ward ? t("{ward}で、あなたの予定日から期限を出す", { ward: wardNameIn(ward.code, lang) ?? ward.name }) : t("あなたの区と予定日から、期限を出す")}</p>
      <p className="text-base text-slate-700">{t("予定日と手元の紙を入れると、いまやることを1件ずつ、期限の日付つきで出します。名前もログインも要りません。約2分です。")}</p>
      <Link href={ward ? `/navi?region=${ward.code}` : "/navi"} className="btn btn-primary btn-wide">
        <Icon name="next" className="size-6" />
        {t("Tsugiraku Naviで期限を出す")}
      </Link>
      {/* 手続きで手が止まった人へ（lib/request-service.ts）。クライアントの部品へは、要る欄だけを渡す */}
      <RequestLink variant="button" step={step ? { id: step.id, title: step.title, deadline_base: step.deadline_base ?? null } : undefined} targets={targets} regionCode={ward?.code} lang={lang} />
    </section>
  );
}
