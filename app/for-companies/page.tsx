import type { Metadata } from "next";
import Link from "next/link";
import { Icon, IconTile, SectionHeading, type IconName } from "@/components/Icon";
import { classifyApplyTo } from "@/lib/apply-to";
import { getPublicModel } from "@/lib/rules";
import { loadServiceArea } from "@/lib/service-area";

// 企業・団体（人事・総務）向けの案内。2026-12-16 運営者の指示「企業を先に。人事にアプローチしたい」。
// ■ いまは下書き: 検索に出さない（noindex）・サイトのどこからもリンクしない。運営者の確認のあとで公開する。
// ■ 日本語だけ（読むのは日本の会社の人事・総務）。外国語の版は作っていない。
// ■ 書いてよいこと（docs/marketing/promotion-rules.md）
//   - 対応地域は「東京23区と横浜市」。社員の住んでいる場所で決まる（勤務地ではない）
//   - 法律の話は、厚生労働省のページで確かめたことだけ（LAW の url と verified）。会社の義務を Tsugiraku が代わりに果たすようには書かない
//   - 効果の数字（問い合わせが何割減る、など）・導入企業の声は書かない（実績が無いものを作らない）
//   - 料金は決まっていないので書かない
//   - メリット（2026-12-16 運営者の指示で一番上に）: 「申請の代行」とは書かない（書類の作成・提出は資格のある人だけ。lib/request-service.ts は support_only）。
//     「社員一人ひとりの状況を会社が把握できる」とも書かない（だれが使ったかは会社に伝えない約束。会社に渡すのは端末の数だけ）。
//     「必ず防げる・必ず減る」とは書かない（助けになる、まで）
//   - ほかの区・市は「ご要望があれば追加します」（運営者の指示）。いま対応しているようには書かない
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "企業・団体の方へ｜社員の妊娠・出産の手続きを福利厚生に｜Tsugiraku",
  description: "東京23区と横浜市に住む社員とご家族が、妊娠・出産の手続きを期限つきで確かめられる Tsugiraku を、会社の招待コードで使えるようにします。だれが使ったかは、会社に伝わりません。",
  robots: { index: false, follow: false },
};

/** 厚生労働省のページで確かめたこと（verified の日に読んだ。数字や義務の中身を足すときは、先にページを読む） */
const LAW = {
  childcare: { label: "厚生労働省 育児休業制度特設サイト「育児休業」", url: "https://www.mhlw.go.jp/seisakunitsuite/bunya/koyou_roudou/koyoukintou/ryouritsu/ikuji/childcare/", verified: "2026年12月16日" },
  amendment: { label: "厚生労働省 育児休業制度特設サイト「法改正のポイント」", url: "https://www.mhlw.go.jp/seisakunitsuite/bunya/koyou_roudou/koyoukintou/ryouritsu/ikuji/law-amendment/", verified: "2026年12月16日" },
} as const;

function Source({ s }: { s: { label: string; url: string; verified: string } }) {
  return (
    <p className="text-sm text-slate-600">
      出典: <a href={s.url} target="_blank" rel="noopener noreferrer" className="link-inline">{s.label}</a>（{s.verified}に確認）
    </p>
  );
}

/** 一番上に出すメリット（社員・会社）。運営者の指示の3点・2点を、できることの範囲で書く */
const MERITS_EMPLOYEE: { icon: IconName; title: string; body: string }[] = [
  { icon: "money", title: "助成金・給付の申請もれを防ぐ", body: "住んでいる区と状況から、対象になりうる助成・給付と、申請の期限・窓口が一覧に出ます。知らないまま期限を過ぎることを防ぐ助けになります。" },
  { icon: "heart", title: "手続きの負担を軽くする", body: "必要な書類・窓口・持ち物を、1か所で確かめられます。迷ったときは、Tsugirakuチームにメールで相談できます（案内のみ。書類を書いて出すのはご本人です）。" },
  { icon: "flag", title: "自分の状況に合った「次にやること」がわかる", body: "区・予定日・手元にある書類に合わせて、申請する項目と次の一手が、期限の順に出ます。" },
];
const MERITS_COMPANY: { icon: IconName; title: string; body: string }[] = [
  { icon: "phone", title: "産休・育休中の社員からの問い合わせを減らす", body: "役所の手続きや給付など、身の回りの手続きを、社員が自分で確かめられます。人事・総務への問い合わせを減らす助けになります。" },
  { icon: "building", title: "使われている状況を、数で把握できる", body: "会社のコードを使い始めた端末の数をお知らせします。だれが使ったかや、一人ひとりの手続きの状況は、会社には伝わりません（社員が安心して使えるようにするためです）。" },
];

const POINTS: { icon: IconName; title: string; body: string }[] = [
  { icon: "flag", title: "次にやることが、期限の順にわかる", body: "住んでいる区と出産予定日を入れると、妊娠届から産後の助成まで、いまやる手続きが期限の日付つきで出ます。" },
  { icon: "document", title: "公式の情報だけ。出典と確認日つき", body: "区・市・都県・国の公式ページを読んで載せています。金額と期限には、出典へのリンクと確認した日を必ず添えています。" },
  { icon: "briefcase", title: "勤務先・健康保険に出す手続きも入る", body: "出産手当金、育児休業給付金、産休・育休中の社会保険料の免除など、会社や健康保険が窓口になる手続きも、同じ一覧に並びます。" },
  { icon: "share", title: "パートナーと同じ一覧を見られる", body: "リンクを送るだけで、配偶者・パートナーのスマホにも同じ一覧を写せます。男性の社員が、自分の家庭の手続きを確かめるのにも使えます。" },
  { icon: "globe", title: "5つの言語", body: "日本語・英語・中国語・韓国語・ロシア語で読めます（外国語はAIによる訳です。金額と期限は日本語のページか窓口で確かめるよう案内しています）。" },
  { icon: "lock", title: "登録なし。入力は社員の端末の中だけ", body: "社員は、メールアドレスも名前も登録しません。予定日などの入力は、本人の端末の中に保存され、Tsugiraku のサーバーにも会社にも送られません。" },
];

const STEPS: { title: string; body: string }[] = [
  { title: "お問い合わせ", body: "会社・団体の名前、社員のおおよその人数、社員の方が多く住んでいる区・市をお知らせください。使い方と条件をご案内します。" },
  { title: "会社専用の招待コードを発行", body: "会社ごとに1つのコードをお渡しします。使える期間と、使える端末の数の上限を決められます。" },
  { title: "社内にお知らせ", body: "社内報・イントラネット・産休や育休の説明のときなどに、コードとサイトの場所を伝えてください。お知らせの文のひな形をお渡しします。" },
  { title: "社員がコードを1回入れる", body: "社員やご家族が、自分のスマホでコードを1回入れると、その端末ですべての機能が使えます。" },
];

export default async function ForCompaniesPage() {
  const area = loadServiceArea();
  const m = await getPublicModel("ja");
  const wardSteps = [...m.wardSteps.values()].flat().length;
  const employer = m.sharedSteps.filter((p) => classifyApplyTo(p.step.channel, p.step.region_code).includes("employer")).length;
  const subject = "企業・団体での利用（人事・総務の方）";
  const body = "会社・団体の名前: \nご担当の方のお名前: \n社員の人数（おおよそ）: \n追加してほしい区・市（あれば）: ";
  const mailto = `mailto:${area.contact}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <div className="space-y-8">
      <p className="notice notice-warn">このページは下書きです（公開前。検索には出ません）。</p>

      {/* 1. 何のページか */}
      <section className="overflow-hidden rounded-[1.25rem] border-2 border-indigo-200 bg-white shadow-card">
        <div className="relative overflow-hidden bg-gradient-to-br from-indigo-800 to-indigo-600 px-5 py-7 text-white">
          <span aria-hidden="true" className="pointer-events-none absolute -top-12 -right-10 size-40 rounded-full bg-white/10" />
          <p className="relative inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-bold">
            <Icon name="building" className="size-4" />
            企業・団体の人事・総務の方へ
          </p>
          <h1 className="relative mt-3 text-[1.7rem] leading-snug font-bold tracking-tight">社員の妊娠・出産の手続きを、会社の福利厚生に</h1>
          <p className="relative mt-3 text-base leading-relaxed text-white/90">
            Tsugiraku（つぎらく）は、{area.label}に住む人が、妊娠・出産の手続きを「次にやること」の一覧で確かめられるサイトです。会社の招待コードがあれば、社員とご家族がすべての機能を使えます。
          </p>
        </div>
        <div className="space-y-3 p-5">
          <a href={mailto} className="btn btn-primary w-full"><Icon name="mail" className="size-5" />導入について問い合わせる</a>
          <p className="text-center text-base text-slate-600">返事に数日かかることがあります。</p>
        </div>
      </section>

      {/* 1-2. メリット（一番上で強く。社員 → 会社） */}
      <section aria-labelledby="merits" className="space-y-4">
        <h2 id="merits" className="text-[1.4rem] leading-snug font-bold tracking-tight text-ink">導入のメリット</h2>
        {([["社員とご家族のメリット", MERITS_EMPLOYEE, "hero"], ["会社・人事のメリット", MERITS_COMPANY, "green"]] as const).map(([heading, list, tone]) => (
          <div key={heading} className="overflow-hidden rounded-[1.25rem] border-2 border-indigo-200 bg-white shadow-card">
            <p className={`px-5 py-3 text-lg font-bold ${tone === "hero" ? "bg-indigo-700 text-white" : "bg-emerald-700 text-white"}`}>{heading}</p>
            <ol className="space-y-4 p-5">
              {list.map((x, i) => (
                <li key={x.title} className="flex items-start gap-3">
                  <span className="max-[359px]:hidden"><IconTile name={x.icon} tone={tone === "hero" ? "indigo" : "green"} size="size-11" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg leading-snug font-bold text-ink">{i + 1}. {x.title}</span>
                    <span className="block text-base text-slate-700">{x.body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>

      {/* 2. 会社が知らせること・社員が自分で調べること */}
      <section className="space-y-3">
        <SectionHeading icon="help" tone="violet">会社が知らせることと、社員が自分で調べること</SectionHeading>
        <div className="card space-y-3">
          <p className="text-base font-bold text-ink">会社が知らせること（法律で決まっていること）</p>
          <ul className="list-disc space-y-2 pl-6 text-base">
            <li>本人や配偶者の妊娠・出産を申し出た社員には、育児休業などの制度を個別に知らせ、取るかどうかの意向を面談などで確かめることが、事業主の義務です。</li>
            <li>2025年10月1日からは、妊娠・出産の申し出のときと、子が3歳になる前に、勤務時間や勤務地などの希望を個別に聞き、配慮することも義務になりました。</li>
          </ul>
          <Source s={LAW.childcare} />
          <Source s={LAW.amendment} />
        </div>
        <div className="card space-y-3">
          <p className="text-base font-bold text-ink">社員が自分で調べること</p>
          <p className="text-base">
            妊娠届、妊婦健診の受診票、出生届、児童手当、自治体の助成など、区役所・市役所に出す手続きは、上の「会社が知らせること」には入っていません（厚生労働省のページに挙がっている事項で確認）。区や市によって窓口・期限・金額が違い、社員は自分で調べることになります。
          </p>
          <p className="text-base">Tsugiraku は、この「社員が自分で調べる」部分を、公式の情報をもとに一覧にします。</p>
        </div>
      </section>

      {/* 3. できること */}
      <section className="space-y-3">
        <SectionHeading icon="check">Tsugiraku でできること</SectionHeading>
        <ul className="grid gap-3 min-[600px]:grid-cols-2">
          {POINTS.map((p) => (
            <li key={p.title} className="flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
              <span className="max-[359px]:hidden"><IconTile name={p.icon} tone="hero" size="size-10" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-bold text-ink">{p.title}</span>
                <span className="block text-base text-slate-600">{p.body}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="text-base text-slate-700">
          いま載せているのは、東京23区の区ごとの手続き{wardSteps}件、国・東京都の共通の手続き{m.sharedSteps.length}件（うち勤務先・健康保険が窓口のもの{employer}件）と、横浜市の手続きです。数は公式ページの変更に合わせて変わります。
        </p>
        <p className="flex flex-wrap gap-x-4 text-base">
          <Link href="/tokyo" className="link">東京23区の手続き一覧を見る</Link>
          <Link href="/yokohama" className="link">横浜市の手続き一覧を見る</Link>
        </p>
      </section>

      {/* 4. 社員の情報の扱い */}
      <section className="space-y-3">
        <SectionHeading icon="shield" tone="green">会社に伝わること・伝わらないこと</SectionHeading>
        <div className="card space-y-2">
          <ul className="list-disc space-y-2 pl-6 text-base">
            <li><b>会社に伝わるのは、コードを使い始めた端末の数だけ</b>です（人数ではありません。1人が2台で使えば2と数えます）。</li>
            <li><b>だれが使ったかは、会社にも Tsugiraku にも伝わりません。</b>社員の名前やメールアドレスを集めないためです。妊娠をまだ会社に伝えていない社員も、安心して使えます。</li>
            <li>予定日・住んでいる区・手続きの進み具合は、社員の端末の中にだけ保存されます。</li>
          </ul>
          <p className="text-base"><Link href="/policy" className="link">プライバシーポリシー</Link></p>
        </div>
      </section>

      {/* 5. 導入の流れ */}
      <section className="space-y-3">
        <SectionHeading icon="next" tone="blue">導入の流れ</SectionHeading>
        <ol className="space-y-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="card card-quiet flex items-start gap-3 p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-indigo-700 text-base font-bold text-white">{i + 1}</span>
              <span className="min-w-0">
                <span className="block text-base font-bold text-ink">{s.title}</span>
                <span className="block text-base text-slate-600">{s.body}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="text-base text-slate-700">社員の登録の作業や、名簿の受け渡しは要りません。</p>
      </section>

      {/* 6. 対応地域・しないこと */}
      <section className="space-y-3">
        <SectionHeading icon="pin" tone="sky">先に知っておいていただきたいこと</SectionHeading>
        <div className="card space-y-2">
          <ul className="list-disc space-y-2 pl-6 text-base">
            <li><b>対応している地域は{area.label}です。</b>会社の場所ではなく、社員が住んでいる区・市で決まります。<b>ほかの区・市は、ご要望があれば追加します。</b>社員の方が住んでいる区・市をお知らせください。</li>
            <li><b>会社の制度の説明の代わりにはなりません。</b>育児休業などの社内の制度を個別に知らせ、意向を確かめることは、これまでどおり会社で行ってください。</li>
            <li><b>医療の判断はしません。</b>体調や受診についての相談は受けません。</li>
            <li><b>書類の作成や提出の代行はしません。</b>手続きの案内だけを行い、書くのはご本人です。</li>
            <li>最終の確認は、区・市の窓口、医療機関、加入している健康保険でお願いしています。</li>
          </ul>
        </div>
      </section>

      {/* 7. 問い合わせ */}
      <section className="card space-y-3 text-center">
        <h2 className="text-xl font-bold text-ink">導入のご相談</h2>
        <p className="text-base text-slate-700">料金と契約の形は、お問い合わせのうえでご案内します。</p>
        <a href={mailto} className="btn btn-primary w-full"><Icon name="mail" className="size-5" />メールで問い合わせる</a>
        <p className="text-base text-slate-600">{area.contact}（Tsugiraku事務局）</p>
      </section>
    </div>
  );
}
