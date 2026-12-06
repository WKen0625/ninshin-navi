import Link from "next/link";
import { REQUEST_SERVICE, requestable, requestHref } from "@/lib/request-service";
import { Icon } from "./Icon";

/**
 * 「Tsugirakuチームに依頼する」。書類を出す手続きのカードに出す（lib/request-service.ts の enabled が true のときだけ）。
 * button: カードの中の枠線のボタン（次にやること）／ link: 開閉の中の1行
 */
export function RequestLink({ step, targets, regionCode, variant = "link" }: { step: { id: string; title: string; deadline_base?: string | null }; targets: readonly string[]; regionCode: string; variant?: "button" | "link" }) {
  if (!REQUEST_SERVICE.enabled || !requestable(step, targets)) return null;
  const href = requestHref(step.id, regionCode);
  if (variant === "button") {
    return (
      // 印は付けない（付けると、スマホの幅で文字が2行に折れる）
      <Link href={href} className="btn btn-ghost w-full px-3 text-base">
        Tsugirakuチームに依頼する
      </Link>
    );
  }
  return (
    <Link href={href} className="link">
      <Icon name="mail" className="mr-1.5 size-5" />
      Tsugirakuチームに依頼する
    </Link>
  );
}
