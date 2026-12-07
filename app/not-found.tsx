import type { Metadata } from "next";
import { Suspense } from "react";
import { SystemMessage } from "@/components/SystemMessage";

// ページが見つからないとき。文言はそのページの言語で出す（components/SystemMessage.tsx、lib/i18n.ts の SYSTEM）。
// ここではどの言語のページか分からない（パスを受け取れない）ので、題名と説明は言語によらない形にしておき、題名は画面の側でその言語に直す
export const metadata: Metadata = { title: "404 - Tsugiraku", description: "Tsugiraku", robots: { index: false, follow: true } };

export default function NotFound() {
  return (
    <Suspense fallback={null}>
      <SystemMessage kind="notFound" />
    </Suspense>
  );
}
