"use client";

import { Suspense } from "react";
import { SystemMessage } from "@/components/SystemMessage";

// うまく表示できなかったとき（描画の途中でエラーが起きたとき）。文言はそのページの言語で出す（components/SystemMessage.tsx）。
// エラーの中身は画面に出さない（内部の情報を見せない）。もう一度ためすボタンと、トップへのリンクだけ
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Suspense fallback={null}>
      <SystemMessage kind="error" onRetry={reset} />
    </Suspense>
  );
}
