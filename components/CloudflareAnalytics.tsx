// アクセス解析（Cloudflare Web Analytics。クッキーなし。プライバシーポリシー §7）。本番は Cloudflare で動くので、こちらを使う。
// Cloudflare の「自動で入れる」設定は、Workers が返すページには効かなかったため、ここで読み込む（2026-12-12）。
// ? より後ろ（パートナーに送るリンク /share?d=… の入力など）は、Cloudflare 側で記録しない（公式の FAQ）。
// token は公開してよい値（ページの中にそのまま載る）。
const BEACON = JSON.stringify({ token: "5c7098fce65d40a8957f18bcc52407bb" });

export function CloudflareAnalytics() {
  return <script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={BEACON} />;
}
