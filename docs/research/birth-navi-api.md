# 出産なび（厚労省）の施設データを JSON で取る方法  確認日: 2026-12-10

出産なび https://birth-navi.mhlw.go.jp/ の検索画面は、サイト自身の公開 JSON を呼んでいる（ブラウザの画面表示と同じデータ）。横浜市（14100）の施設行は、これで引いた値を転記した。
ほかのスクリプトで使うときは `scripts/birth-navi.ts`（データファイルは書き換えない）。

```
pnpm tsx scripts/birth-navi.ts 13112          # 読みやすい表示
pnpm tsx scripts/birth-navi.ts 13112 --json   # 加工用
pnpm tsx scripts/birth-navi.ts 14100          # 政令市は14101〜14118の各区をまとめて引く
```

## 呼び方

```
POST https://birth-navi.mhlw.go.jp/api/facilities/area_search.json
Content-Type: application/json

{"facilityMunicipalityCodes": ["13112"], "hasDelivery": "true", "page": "2"}
```

- `facilityMunicipalityCodes`: 5桁の市区町村コードの配列（出産なびの地域コードは総務省コードの先頭5桁と同じ。横浜は区ごと 14101〜14118。14100 そのものでは引けない）。複数まとめても可。
- `hasDelivery: "true"`: 出産（分娩取扱あり）の施設だけ。付けないと妊婦健診だけの施設も混ざる。文字列の "true"。
- `page`: 1頁20件。**文字列**で渡す（数値 2 だと無視されて1頁目が返る）。応答の `facilitySearch.pagination` に `currentPage / totalPages / totalCount / perPage`。
- 未知のキーは `{"message":"Unknown fields: …"}` で拒否される（`perPage` `limit` `offset` `currentPage` は不可）。
- 件数だけ欲しいときは `POST /api/facilities/area_search/count.json`（同じ本文）→ `{"count":51}`。
- 施設の詳細ページ（/facilities/<id>）は画面側で描画されるので、HTML を取っても中身は無い。値は上の API 応答にある（画面の費用欄と同じ数字であることを、成育医療研究センターで画面と突き合わせて確認した）。
- 検索条件の他のキー（`hasHospital` `hasPainlessDelivery` など）は応答の `searchMetadata.filtersApplied` に一覧がある。

## 応答 → YAML の対応

`facilitySearch.facilities[]` の各要素:

| API | YAML | 備考 |
|---|---|---|
| `id` | `birth_navi_url` / `source_url` = `https://birth-navi.mhlw.go.jp/facilities/<id>` | |
| `name` | `name` | 表記のまま（全角スペースもそのまま） |
| `address` | `address` | 表記のまま（全角数字・欠けもそのまま） |
| `latitude` / `longitude`（文字列） | `lat` / `lng`（数値） | |
| `type` | `facility_type` | 1 病院 / 2 有床診療所 / 3 無床診療所 / 4 有床助産所 / 5 無床助産所（4・5 は世田谷の既存行との突き合わせによる） |
| `externalSites[type=1].url` | `website_url` | type 1 = ホームページ |
| `painlessDelivery.painlessDeliveryPolicy` | `has_epidural` | 1=「希望による無痛分娩可能」→ true。2=「医学的適応のみ対応可能」→ null（コメントに書く）。100 など=「ー」→ null |
| `painlessDelivery.availabilityHour` | `epidural_24h` | 無痛ありのときだけ。1=「24時間対応可能」→ true、2=「24時間は対応していない」→ false、他は null |
| `deliveryCost.totalCostAverage` / `Median` | `total_avg_yen` / `total_median_yen` | |
| `deliveryCost.deliveryCostAverage` / `Median` | `basic_avg_yen` / `basic_median_yen` | 画面の「基本的な分娩費用」 |
| `deliveryCost.roomDifferenceAverage` / `Median` | `room_diff_avg_yen` / `room_diff_median_yen` | |
| `hospitalizationDay.hospitalizationDaysAverage` / `Median`（文字列） | `stay_days_avg` / `stay_days_median` | 数値にする（5.1 のような小数あり） |
| `lastModifiedAt` | （使わない） | 出産なび側の更新日時の目安 |

- 費用の `as_of` と `period` は、応答に入っていない。画面の費用欄の注記（「※2025年4月～2025年9月の間に…」）に書いてある期間で、全施設共通の固定文言（FacilityDetail の JS 内）。今回は `as_of: 2025-09-30` / `period: 2025年4月〜2025年9月`。出産なびが更新されたら画面の注記を見て直す（`scripts/birth-navi.ts` の `PERIOD` / `AS_OF`）。
- `deliveryCost` が無い、または中身が空（`{}`）の施設がある（横浜では1件が無し、5件が空）。その施設は `costs` を付けない。
- `Q1` / `Q3`（費用の幅）も応答にあるが、YAML のスキーマには列が無いので使っていない。
- 単位は円で、1,000円未満は出産なび側で四捨五入済み。出産育児一時金を引く前の額。
- 世田谷（13112）を今回のスクリプトで引くと、既存 YAML（2026-09-19 取得）と費用の数字が違う施設がある（例: 成育医療研究センターの総額平均 969,000 → 1,078,000）。出産なび側が 2026-10 に更新されたため。画面でも 1,078,000円と出る。東京の区を再確認するときは、この差を見て更新する。

## 回数・間隔

- 今回の調査で API を 50回ほど呼んだ（横浜18区を続けて引く、頁指定の試行など）。HTTP 429 も遮断も無し。公式の制限の記載は見つけていない。
- スクリプトは区ごとに 0.3 秒あけて呼ぶ。大量に引くときも間隔を空けること。
- API は公式に公開された仕様ではなく、サイトの画面が使っているもの。形が変わる可能性があるので、取り込んだ行の `source_url` は必ず画面の URL（`/facilities/<id>`）にし、数字は画面でも数件突き合わせる。
