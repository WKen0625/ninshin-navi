"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isAppPath } from "@/lib/app-paths";
import { Icon, type IconName } from "./Icon";

/** 下のタブ（東京アプリの型: 画面の下に浮かぶ白い帯、アイコン＋短い言葉）。入力の変更はホームの「変更」から */
const ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/todo", label: "ホーム", icon: "home" },
  { href: "/hospitals", label: "病院", icon: "hospital" },
  { href: "/money", label: "お金", icon: "money" },
  { href: "/subsidies", label: "助成", icon: "document" },
];

/** 画面下に浮かぶタブ。親指の届く位置に置く（スマホ優先）。タップ領域は 44px 以上。アプリの画面（lib/app-paths.ts）だけに出す */
export function Nav() {
  const path = usePathname();
  // 入力（/navi）の間は出さない。1画面に1問だけ見せる（東京アプリの手続きの画面と同じ。閉じるは右上の×）
  if (!isAppPath(path) || path === "/navi") return null;
  return (
    <nav aria-label="画面の切り替え" className="fixed inset-x-0 bottom-0 z-20 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] print:hidden">
      <div className="mx-auto flex max-w-md gap-1 rounded-full border border-slate-200 bg-white p-1.5 shadow-card">
        {ITEMS.map((i) => {
          const active = path === i.href;
          return (
            <Link
              key={i.href}
              href={i.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[0.85rem] font-bold whitespace-nowrap transition ${active ? "bg-indigo-50 text-indigo-800" : "text-slate-500 hover:bg-slate-50"}`}
            >
              <Icon name={i.icon} className="size-6" />
              <span>{i.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
