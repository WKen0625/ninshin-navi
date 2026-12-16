import type { Metadata } from "next";
import Link from "next/link";
import { Disclosure } from "@/components/Disclosure";
import { Icon, IconTile, SectionHeading, type IconName, type Tone } from "@/components/Icon";
import { classifyApplyTo } from "@/lib/apply-to";
import { getPublicModel } from "@/lib/rules";
import { loadServiceArea } from "@/lib/service-area";
import { OG_IMAGE } from "@/lib/site";

// 企業・団体（人事・総務）向けの案内。2026-12-16 運営者の指示「企業を先に。人事にアプローチしたい」。
// ■ 2026-12-17 に公開（運営者の指示「人事向けページを公開して」）: 検索に出す・サイトマップに入れる・日本語の画面下とコンタクトからリンクする。
// ■ 日本語だけ（読むのは日本の会社の人事・総務）。外国語の版は作っていない。だから、外国語の画面からはリンクしない（1ページ＝1言語）。
// ■ 書いてよいこと（docs/marketing/promotion-rules.md）
//   - 対応地域は「東京23区と横浜市」。社員の住んでいる場所で決まる（勤務地ではない）
//   - 法律の話は、厚生労働省のページで確かめたことだけ（LAW の url と verified）。会社の義務を Tsugiraku が代わりに果たすようには書かない
//   - 効果の数字（問い合わせが何割減る、など）・導入企業の声は書かない（実績が無いものを作らない）
//   - 料金は決まっていないので書かない
// ■ 見た目は、ほかの画面と同じ東京アプリの型（2026-12-16 運営者の指示）: 白いカード・アイコンのタイル・短い文・数字3つ・押すと開く質問
//   - メリット（2026-12-16 運営者の指示で一番上に）: 「申請の代行」とは書かない（書類の作成・提出は資格のある人だけ。lib/request-service.ts は support_only）。
//     「社員一人ひとりの状況を会社が把握できる」とも書かない（だれが使ったかは会社に伝えない約束。会社に渡すのは端末の数だけ）。
//     「必ず防げる・必ず減る」とは書かない（助けになる、まで）
//   - ほかの区・市は「ご要望があれば追加します」（運営者の指示）。いま対応しているようには書かない
export const revalidate = 86400;

const TITLE = "企業・団体の方へ｜社員の妊娠・出産の手続きを福利厚生に｜Tsugiraku";
const DESCRIPTION = "東京23区と横浜市に住む社員とご家族が、妊娠・出産の手続きを期限つきで確かめられる Tsugiraku を、会社の招待コードで使えるようにします。だれが使ったかは、会社に伝わりません。";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/for-companies" },
  openGraph: { images: [OG_IMAGE], title: TITLE, description: DESCRIPTION, url: "/for-companies" },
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
  { icon: "money", title: "助成金・給付の申請もれを防ぐ", body: "対象になりうる助成・給付と、申請の期限・窓口が一覧に出ます。知らないまま期限を過ぎることを防ぐ助けになります。" },
  { icon: "heart", title: "手続きの負担を軽くする", body: "必要な書類・窓口・持ち物を、1か所で確かめられます。迷ったときはメールで相談できます（案内のみ。書いて出すのはご本人です）。" },
  { icon: "flag", title: "自分の状況に合った「次にやること」がわかる", body: "区・予定日・手元にある書類に合わせて、申請する項目と次の一手が、期限の順に出ます。" },
];
const MERITS_COMPANY: { icon: IconName; title: string; body: string }[] = [
  { icon: "phone", title: "産休・育休中の社員からの問い合わせを減らす", body: "役所の手続きや給付など、身の回りの手続きを、社員が自分で確かめられます。人事・総務への問い合わせを減らす助けになります。" },
  { icon: "building", title: "使われている状況を、数で把握できる", body: "会社のコードを使い始めた端末の数をお知らせします。だれが使ったかや、一人ひとりの状況は、会社には伝わりません。" },
];

const POINTS: { icon: IconName; title: string; body: string }[] = [
  { icon: "flag", title: "次にやることが、期限の順にわかる", body: "区と出産予定日を入れると、いまやる手続きが期限の日付つきで出ます。" },
  { icon: "document", title: "公式の情報だけ。出典と確認日つき", body: "区・市・都県・国の公式ページから。金額と期限には、出典と確認した日を添えています。" },
  { icon: "briefcase", title: "勤務先・健康保険に出す手続きも入る", body: "出産手当金、育児休業給付金、産休・育休中の社会保険料の免除なども、同じ一覧に並びます。" },
  { icon: "share", title: "パートナーと同じ一覧を見られる", body: "リンクを送るだけで、配偶者のスマホにも同じ一覧を写せます。男性の社員にも使えます。" },
  { icon: "globe", title: "5つの言語", body: "日本語・英語・中国語・韓国語・ロシア語（外国語はAIによる訳。金額と期限は日本語のページか窓口で確認）。" },
  { icon: "lock", title: "登録なし。入力は社員の端末の中だけ", body: "社員は、名前もメールアドレスも登録しません。予定日などの入力は、本人の端末の中にだけ保存されます。" },
];

const STEPS: { title: string; body: string }[] = [
  { title: "お問い合わせ", body: "会社の名前、社員のおおよその人数、社員の方が多く住んでいる区・市をお知らせください。" },
  { title: "会社専用の招待コードを発行", body: "会社ごとに1つ。使える期間（契約の終わる日まで）と、使い始められる端末の数の上限を決めます。" },
  { title: "社内にお知らせ", body: "コードとサイトの場所を伝えるだけ。お知らせの文のひな形をお渡しします。" },
  { title: "社員がコードを1回入れる", body: "自分のスマホで1回入れると、その端末ですべての機能が使えます。" },
];

/** ページの中の行き先（東京アプリの上のタブの型: 短い名前を横に並べる） */
const TABS = [
  { href: "#merits", label: "メリット" },
  { href: "#how", label: "しくみ" },
  { href: "#privacy", label: "個人情報" },
  { href: "#steps", label: "流れ" },
];

/** 会社に伝わること・伝わらないこと（東京アプリの「重要なお知らせ」の型: 印＋短い題＋1行） */
const SHARED: { ok: boolean; title: string; body: string }[] = [
  { ok: true, title: "会社に伝わる: 使い始めた端末の数", body: "人数ではありません。1人が2台で使えば、2と数えます。" },
  { ok: false, title: "伝わらない: だれが使ったか", body: "社員の名前もメールアドレスも集めないので、会社にも Tsugiraku にもわかりません。" },
  { ok: false, title: "伝わらない: 予定日・住んでいる区・手続きの進み具合", body: "社員の端末の中にだけ保存されます。" },
];

/** よくある質問（押すと開く。先に知っておいていただきたいこと） */
const FAQ: { q: string; a: string }[] = [
  { q: "対応している地域は？", a: "東京23区と横浜市です。会社の場所ではなく、社員が住んでいる区・市で決まります。ほかの区・市は、ご要望があれば追加します。社員の方が住んでいる区・市をお知らせください。" },
  { q: "会社の制度の説明の代わりになりますか？", a: "なりません。育児休業などの社内の制度を個別に知らせ、意向を確かめることは、これまでどおり会社で行ってください。Tsugiraku が案内するのは、区役所・市役所や健康保険など、会社の外の手続きです。" },
  { q: "医療の相談や、書類の作成はできますか？", a: "できません。医療の判断はしません。書類の作成や提出の代行もしません。手続きの案内だけを行い、書いて出すのはご本人です。最終の確認は、区・市の窓口、医療機関、加入している健康保険でお願いしています。" },
  { q: "妊娠を会社に伝えていない社員も使えますか？", a: "使えます。だれが使ったかは会社に伝わらないので、会社に伝える前でも安心して使えます。配偶者・パートナーが社員の場合も、同じコードで使えます。" },
  { q: "契約を続けるとき、コードは変わりますか？", a: "変わりません。同じコードのまま、使える期間を延ばします。社員の方がコードを入れ直す必要はありません。端末の数の上限も、あとから増やせます。" },
  { q: "コードが社外に伝わったときは？", a: "新しいコードをお作りして、古いコードを止めます。古いコードで使っていた端末は、止めてから30日以内に閉じます。社員の方には、新しいコードを入れ直していただきます。だれが使っているかを持たないしくみなので、特定の方（退職した方など）の端末だけを止めることはできません。" },
  { q: "料金は？", a: "料金と契約の形は、お問い合わせのうえでご案内します。" },
];

function Tile({ icon, tone, title, body }: { icon: IconName; tone: Tone; title: string; body: string }) {
  return (
    <li className="card flex h-full items-start gap-3 p-4 min-[600px]:flex-col">
      <IconTile name={icon} tone={tone} size="size-11" />
      <span className="min-w-0">
        <span className="block text-base leading-snug font-bold text-ink">{title}</span>
        <span className="mt-1 block text-sm leading-relaxed text-slate-600">{body}</span>
      </span>
    </li>
  );
}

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
      {/* 1. 何のページか（東京アプリの最初の画面の型: 何の案内か1行・大きなボタン1つ） */}
      <section className="card space-y-5 px-5 py-7 text-center">
        <p className="text-base font-bold text-indigo-800">企業・団体の人事・総務の方へ</p>
        <h1 className="text-[1.75rem] leading-snug font-bold tracking-tight text-ink max-[359px]:text-[1.5rem]">社員の妊娠・出産の<br />手続きを、福利厚生に</h1>
        <p className="text-base text-slate-600">会社の招待コードで、{area.label}に住む社員とご家族が、手続きの「次にやること」を期限つきで確かめられます。</p>
        <a href={mailto} className="btn btn-primary w-full"><Icon name="mail" className="size-5" />導入を相談する</a>
        <p className="text-base text-slate-500">社員の登録も、名簿の受け渡しも要りません。</p>
      </section>

      {/* ページの中の行き先 */}
      <nav aria-label="このページの内容" className="flex gap-1 rounded-full border border-slate-200 bg-white p-1">
        {TABS.map((tab) => (
          <a key={tab.href} href={tab.href} className="grid min-h-11 flex-1 place-items-center rounded-full px-1 text-center text-[0.8125rem] leading-tight font-bold whitespace-nowrap text-slate-700 hover:bg-indigo-50 hover:text-indigo-800">{tab.label}</a>
        ))}
      </nav>

      {/* 2. メリット（一番上で強く。社員 → 会社） */}
      <section id="merits" aria-labelledby="merits-h" className="scroll-mt-4 space-y-5">
        <h2 id="merits-h" className="text-[1.4rem] leading-snug font-bold tracking-tight text-ink">導入のメリット</h2>
        <div className="space-y-3">
          <SectionHeading as="h3" icon="heart" tone="indigo">社員とご家族</SectionHeading>
          <ul className="grid gap-3 min-[600px]:grid-cols-3">
            {MERITS_EMPLOYEE.map((x) => <Tile key={x.title} icon={x.icon} tone="indigo" title={x.title} body={x.body} />)}
          </ul>
        </div>
        <div className="space-y-3">
          <SectionHeading as="h3" icon="building" tone="green">会社・人事</SectionHeading>
          <ul className="grid gap-3 min-[600px]:grid-cols-2">
            {MERITS_COMPANY.map((x) => <Tile key={x.title} icon={x.icon} tone="green" title={x.title} body={x.body} />)}
          </ul>
        </div>
      </section>

      {/* 3. 会社が知らせること・社員が自分で調べること */}
      <section aria-labelledby="gap-h" className="space-y-3">
        <SectionHeading id="gap-h" icon="help" tone="violet">Tsugiraku が補うところ</SectionHeading>
        <div className="grid gap-3 min-[600px]:grid-cols-2">
          <div className="card space-y-2 p-4">
            <p className="flex items-center gap-2 text-base font-bold text-ink"><IconTile name="briefcase" tone="slate" size="size-9" />会社が知らせること</p>
            <p className="text-base text-slate-700">育児休業などの<b>社内の制度</b>。妊娠・出産を申し出た社員に個別に知らせ、意向を確かめることは、法律で会社の義務です。</p>
          </div>
          <div className="card card-hero space-y-2 p-4">
            <p className="flex items-center gap-2 text-base font-bold text-ink"><IconTile name="flag" tone="hero" size="size-9" />社員が自分で調べること</p>
            <p className="text-base text-slate-700">妊娠届、妊婦健診の受診票、出生届、児童手当、自治体の助成など、<b>区役所・市役所の手続き</b>。区や市で窓口・期限・金額が違います。<b className="text-indigo-800">ここを Tsugiraku が一覧にします。</b></p>
          </div>
        </div>
        <Disclosure summary="法律で決まっていること（出典）">
          <ul className="list-disc space-y-2 pl-5">
            <li>本人や配偶者の妊娠・出産を申し出た社員には、育児休業などの制度を個別に知らせ、取るかどうかの意向を面談などで確かめることが、事業主の義務です。</li>
            <li>2025年10月1日からは、妊娠・出産の申し出のときと、子が3歳になる前に、勤務時間や勤務地などの希望を個別に聞き、配慮することも義務になりました。</li>
            <li>区役所・市役所に出す手続きは、上の「会社が知らせること」には入っていません（下のページに挙がっている事項で確認）。</li>
          </ul>
          <Source s={LAW.childcare} />
          <Source s={LAW.amendment} />
        </Disclosure>
      </section>

      {/* 4. しくみ（2列のタイル） */}
      <section id="how" aria-labelledby="how-h" className="scroll-mt-4 space-y-3">
        <SectionHeading id="how-h" icon="check">Tsugiraku のしくみ</SectionHeading>
        {/* 数字3つ（東京アプリの「いま・のこり・済み」の型） */}
        <dl className="card grid grid-cols-3 divide-x divide-slate-200 px-2 py-4 text-center">
          {[
            { n: wardSteps, unit: "件", label: "東京23区の手続き" },
            { n: employer, unit: "件", label: "勤務先・健保の手続き" },
            { n: 5, unit: "言語", label: "対応する言語" },
          ].map((x) => (
            <div key={x.label} className="px-2">
              <dd className="text-[1.6rem] leading-none font-bold text-ink">{x.n}<span className="ml-0.5 text-sm">{x.unit}</span></dd>
              <dt className="mt-1.5 text-sm leading-snug text-slate-600">{x.label}</dt>
            </div>
          ))}
        </dl>
        <ul className="grid grid-cols-1 gap-3 min-[440px]:grid-cols-2">
          {POINTS.map((p) => (
            <li key={p.title} className="card flex h-full items-start gap-3 p-4">
              <IconTile name={p.icon} tone="sky" size="size-10" />
              <span className="min-w-0">
                <span className="block text-base leading-snug font-bold text-ink">{p.title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-slate-600">{p.body}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-slate-600">数は公式ページの変更に合わせて変わります。勤務先・健康保険が窓口の手続きは、国・東京都の共通の手続き{m.sharedSteps.length}件のうちの数です。横浜市の手続きも載せています。</p>
        <p className="flex flex-wrap gap-x-4 text-base">
          <Link href="/tokyo" className="link">東京23区の手続き一覧を見る</Link>
          <Link href="/yokohama" className="link">横浜市の手続き一覧を見る</Link>
        </p>
      </section>

      {/* 5. 社員の情報の扱い（「重要なお知らせ」の型） */}
      <section id="privacy" aria-labelledby="privacy-h" className="scroll-mt-4 space-y-3">
        <SectionHeading id="privacy-h" icon="shield" tone="green">会社に伝わること・伝わらないこと</SectionHeading>
        <ul className="card space-y-1 px-2 py-3">
          {SHARED.map((x) => (
            <li key={x.title} className="flex items-start gap-3 rounded-2xl px-3 py-2">
              <span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-full ${x.ok ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-700"}`}><Icon name={x.ok ? "check" : "lock"} className="size-5" /></span>
              <span className="min-w-0">
                <span className="block text-base leading-snug font-bold text-ink">{x.title}</span>
                <span className="block text-base text-slate-600">{x.body}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="notice notice-done">妊娠をまだ会社に伝えていない社員も、安心して使えます。</p>
      </section>

      {/* 6. 導入の流れ */}
      <section id="steps" aria-labelledby="steps-h" className="scroll-mt-4 space-y-3">
        <SectionHeading id="steps-h" icon="next" tone="blue">導入の流れ</SectionHeading>
        <ol className="card space-y-0 p-5">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative flex items-start gap-4 pb-5 last:pb-0">
              {/* 番号をつなぐ線 */}
              {i < STEPS.length - 1 ? <span aria-hidden="true" className="absolute top-10 bottom-0 left-[1.2rem] w-0.5 bg-indigo-100" /> : null}
              <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-indigo-700 text-base font-bold text-white">{i + 1}</span>
              <span className="min-w-0 pt-1.5">
                <span className="block text-base leading-snug font-bold text-ink">{s.title}</span>
                <span className="mt-0.5 block text-base text-slate-600">{s.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      {/* 7. よくある質問（押すと開く） */}
      <section aria-labelledby="faq-h" className="space-y-3">
        <SectionHeading id="faq-h" icon="help" tone="violet">よくある質問</SectionHeading>
        <div className="space-y-2">
          {FAQ.map((f) => (
            <Disclosure key={f.q} summary={f.q}><p>{f.a}</p></Disclosure>
          ))}
        </div>
        <p className="text-base"><Link href="/policy" className="link">プライバシーポリシー</Link></p>
      </section>

      {/* 8. 問い合わせ */}
      <section className="card card-hero space-y-4 px-5 py-6 text-center">
        <h2 className="text-xl font-bold text-ink">導入のご相談</h2>
        <p className="text-base text-slate-700">会社の名前と、社員のおおよその人数をお知らせください。</p>
        <a href={mailto} className="btn btn-primary w-full"><Icon name="mail" className="size-5" />メールで問い合わせる</a>
        <p className="text-base text-slate-600">{area.contact}（Tsugiraku事務局）<br />返事に数日かかることがあります。</p>
      </section>
    </div>
  );
}
