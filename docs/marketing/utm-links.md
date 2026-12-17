# 宣伝のリンクの効果の測り方（2026-12-11 運営者の指示）

宣伝に載せるリンクには、必ず印（utm）を付ける。印ごとに、リンクが開かれた回数を数える。

- **見かた**: `pnpm utm:report`（直近30日）、`pnpm utm:report --days=7`（直近7日）
- **数字の意味**: リンクが開かれた回数。人数ではない（同じ人が2回開けば2回）。リンクの下見（カードの表示）や検索の巡回は除く
- **残すもの**: 日付・印・開いたページ・回数だけ。だれが開いたかは残さない（プライバシーポリシー §7）
- **仕組み**: `cloudflare/utm.mjs` → Supabase の `utm_visits`。Cloudflare で動くときだけ数える

## 印の付け方

`https://www.tsugiraku.jp/?utm_source=どこ&utm_medium=種類&utm_campaign=企画`

| 印 | 意味 | 使う言葉 |
|---|---|---|
| utm_source | どこに載せたか | instagram / threads / x / line / whatsapp / facebook / tiktok / youtube / note / flyer / email / form |
| utm_medium | 載せ方 | social（投稿・プロフィール）/ message（LINE などのメッセージ）/ qr（チラシなど紙）/ ad（広告） |
| utm_campaign | 企画の名前 | intro（紹介動画）/ profile（プロフィール欄）/ 企画ごとに決める |
| utm_content | 細かい区別（任意） | story1 / post2 など |

- 英数字の小文字で書く。**個人の名前やメールアドレスは入れない**
- 外国語の人に送るときは、言語のページに付ける: `/en?utm_source=…`、`/zh?…`、`/ko?…`、`/ru?…`

## そのまま使えるリンク

| 使う場所 | リンク |
|---|---|
| Instagram のプロフィール | https://www.tsugiraku.jp/?utm_source=instagram&utm_medium=social&utm_campaign=profile |
| Instagram の紹介動画・QR（すでに使用中） | https://www.tsugiraku.jp/?utm_source=instagram&utm_medium=social&utm_campaign=intro |
| Threads | https://www.tsugiraku.jp/?utm_source=threads&utm_medium=social&utm_campaign=profile |
| X | https://www.tsugiraku.jp/?utm_source=x&utm_medium=social&utm_campaign=profile |
| LINE で送る | https://www.tsugiraku.jp/?utm_source=line&utm_medium=message&utm_campaign=intro |
| WhatsApp で送る（英語） | https://www.tsugiraku.jp/en?utm_source=whatsapp&utm_medium=message&utm_campaign=intro |
| Facebook のグループ（英語） | https://www.tsugiraku.jp/en?utm_source=facebook&utm_medium=social&utm_campaign=intro |
| チラシの QR | https://www.tsugiraku.jp/?utm_source=flyer&utm_medium=qr&utm_campaign=intro |
| 企業向けのメール（人事・総務あて） | https://www.tsugiraku.jp/for-companies?utm_source=email&utm_medium=message&utm_campaign=hr-outreach |
| 企業のお問い合わせフォームに書く | https://www.tsugiraku.jp/for-companies?utm_source=form&utm_medium=message&utm_campaign=hr-outreach |
