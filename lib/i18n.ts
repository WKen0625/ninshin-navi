// 言語（5言語。すべてのページにある。2026-12-10）。上の部分・下の部分・コラムなど、共通の小さな文言の表はここ。部品の文言は t()（lib/ui-i18n.ts）。
// 2026-09-23: 英語に加えて 中国語（簡体字）・韓国語・ロシア語。
//
// ■ 1ページ＝1言語（2026-12-07 運営者の指示「各言語で、言語を変えるボタン（これだけは英語）以外は、すべて同じ言語に」）
// - ページの言語は URL で決まる（/en・/zh…、コラムは ?lang=）。ブラウザの言語では、文言を変えない。
// - 例外は、右上の言語ボタン（LANG_SWITCH = "Language"。どの言語のページでも英語）と、その中の言語の名前（LANG_NAME。その言語の文字）だけ。
// - サイトの中のリンクは、いまのページの言語の版へ（lib/lang-href.ts の localizeHref、components/LangLink.tsx）。
// - 中国語・韓国語の文言に、日本語の記号（・〜「」、韓国語は全角のかっこも）を使わない。
// 調べる道具: pnpm lang:check <調べる先>（scripts/lang-check.cjs）。文言の検査は tests/i18n.test.ts。

export const LANGS = ["ja", "en", "zh", "ko", "ru"] as const;
export type Lang = (typeof LANGS)[number];
export const isLang = (v: string | null | undefined): v is Lang => LANGS.includes(v as Lang);
/** 日本語以外（/<lang> のトップページがある言語） */
export const FOREIGN_LANGS = LANGS.filter((l) => l !== "ja") as Exclude<Lang, "ja">[];

/** 言語の名前（言語ボタンの中に出す）。その言語の文字で書く（読めない言語のページからでも、自分の言語を見つけられる） */
export const LANG_NAME: Record<Lang, string> = { ja: "日本語", en: "English", zh: "中文", ko: "한국어", ru: "Русский" };
/** 言語ボタンの名前。どの言語のページでも英語（ページの言語が読めない人が、言語を変える所を見つけられるように。これだけが英語） */
export const LANG_SWITCH = "Language";

/** いまの言語: /<lang> のトップページならその言語。コラム（/articles?lang=）は ?lang=。それ以外は日本語 */
export function langOf(path: string, query: string | null): Lang {
  const first = path.split("/")[1];
  if (isLang(first)) return first;
  return path.startsWith("/articles") && isLang(query) ? query : "ja";
}

/**
 * 画面下の共通の文言（設計原則10「最終確認は窓口・医療機関へ」は全画面）。
 * 外国語: about はその言語の「Tsugiraku とは」のコラム（ABOUT_ARTICLE）、contact はその言語のコンタクト（contactOf）へ。
 * 日本語だけのページ（区の一覧・記録と同意・規約）へのリンクには「（日本語）」と書く
 */
export const FOOTER: Record<Lang, { disclaimer: string; about: string; contact: string; privacy: string; terms: string; policy: string; draft: string; wards: string; yokohama: string; junbi: string }> = {
  ja: { disclaimer: "最終確認は窓口・医療機関へ。", about: "このサイトについて", contact: "コンタクト", privacy: "記録と同意（保存するもの・取り消し）", terms: "利用規約", policy: "プライバシーポリシー", draft: "（下書き）", wards: "東京23区の手続き一覧", yokohama: "横浜市の手続き一覧", junbi: "出産準備リスト" },
  en: { disclaimer: "Always confirm with your ward office or your clinic.", about: "About this site", contact: "Contact", privacy: "Records & consent (what is stored, how to withdraw)", terms: "Terms of use", policy: "Privacy policy", draft: " (draft)", wards: "Procedures in Tokyo's 23 wards", yokohama: "Procedures in Yokohama", junbi: "Birth preparation checklist" },
  zh: { disclaimer: "最终请向区政府窗口或医疗机构确认。", about: "关于本站", contact: "联系", privacy: "记录与同意（保存内容，撤回）", terms: "使用条款", policy: "隐私政策", draft: "（草案）", wards: "东京23区的手续一览", yokohama: "横滨市的手续一览", junbi: "分娩准备清单" },
  ko: { disclaimer: "최종 확인은 구청 창구·의료기관에서 하세요.", about: "이 사이트에 대해", contact: "문의", privacy: "기록과 동의(저장 항목·철회)", terms: "이용약관", policy: "개인정보 처리방침", draft: "(초안)", wards: "도쿄 23구의 절차 목록", yokohama: "요코하마시의 절차 목록", junbi: "출산 준비 목록" },
  ru: { disclaimer: "Окончательно уточняйте в администрации района и в клинике.", about: "О сайте", contact: "Контакт", privacy: "Записи и согласие (что хранится, как отозвать)", terms: "Условия использования", policy: "Политика конфиденциальности", draft: " (черновик)", wards: "Процедуры в 23 районах Токио", yokohama: "Процедуры в Иокогаме", junbi: "Список подготовки к родам" },
};

/** 下のタブ（アプリの画面。components/Nav.tsx） */
export const NAV: Record<Lang, { home: string; hospitals: string; money: string; subsidies: string; label: string }> = {
  ja: { home: "ホーム", hospitals: "病院", money: "お金", subsidies: "助成", label: "画面の切り替え" },
  en: { home: "Home", hospitals: "Hospitals", money: "Money", subsidies: "Benefits", label: "Switch screens" },
  zh: { home: "首页", hospitals: "医院", money: "费用", subsidies: "补助", label: "切换页面" },
  ko: { home: "홈", hospitals: "병원", money: "돈", subsidies: "지원", label: "화면 전환" },
  ru: { home: "Главная", hospitals: "Роддома", money: "Деньги", subsidies: "Пособия", label: "Переключение экранов" },
};

/**
 * ページの題名（ブラウザのタブ・検索結果）。区切りの記号は、その言語のもの: 日本語と中国語は全角の「｜」、英語・韓国語・ロシア語は半角の " | "
 */
export const pageTitle = (lang: Lang, title: string) => (lang === "ja" || lang === "zh" ? `${title}｜Tsugiraku` : `${title} | Tsugiraku`);

/**
 * ページが見つからないとき（app/not-found.tsx）と、うまく表示できなかったとき（app/error.tsx）の文言。
 * 用意しないと、Next.js の英語の文（This page could not be found.）が、どの言語のページにも出る
 */
export const SYSTEM: Record<Lang, { notFound: string; notFoundBody: string; error: string; errorBody: string; retry: string; home: string }> = {
  ja: { notFound: "ページが見つかりません", notFoundBody: "アドレスが変わったか、まちがっているかもしれません。", error: "うまく表示できませんでした", errorBody: "少し待ってから、もう一度お試しください。", retry: "もう一度ためす", home: "トップへもどる" },
  en: { notFound: "Page not found", notFoundBody: "The address may have changed or may be wrong.", error: "Something went wrong", errorBody: "Please wait a moment and try again.", retry: "Try again", home: "Back to the top page" },
  zh: { notFound: "找不到页面", notFoundBody: "地址可能已更改，或输入有误。", error: "页面未能正常显示", errorBody: "请稍等片刻后再试一次。", retry: "再试一次", home: "返回首页" },
  ko: { notFound: "페이지를 찾을 수 없습니다", notFoundBody: "주소가 바뀌었거나 잘못되었을 수 있습니다.", error: "화면을 제대로 표시하지 못했습니다", errorBody: "잠시 후 다시 시도해 주세요.", retry: "다시 시도", home: "홈으로 돌아가기" },
  ru: { notFound: "Страница не найдена", notFoundBody: "Возможно, адрес изменился или введён с ошибкой.", error: "Не удалось показать страницу", errorBody: "Подождите немного и попробуйте ещё раз.", retry: "Попробовать ещё раз", home: "На главную" },
};

/**
 * 翻訳の注記（英語・中国語・韓国語・ロシア語のすべてのページの上に出す）。2026-12-10 運営者の決定で、AI の翻訳を公開する。
 * 期限・金額の訳し違いに気づけるよう、日本語の版と窓口で確かめることを、その言語で書く。link はこのページの日本語の版へのリンクの文字
 */
export const TRANSLATION_NOTE: Record<Exclude<Lang, "ja">, { text: string; link: string }> = {
  en: { text: "AI translation. Check deadlines and amounts on the Japanese page or at the office.", link: "Japanese page" },
  zh: { text: "本页为AI翻译。期限和金额请以日语页面或窗口的说明为准。", link: "日语页面" },
  ko: { text: "AI 번역입니다. 기한과 금액은 일본어 페이지나 창구에서 확인하세요.", link: "일본어 페이지" },
  ru: { text: "Перевод ИИ. Сроки и суммы сверяйте с японской страницей или в окне приёма.", link: "Японская страница" },
};

/** トップページの場所。日本語は /、ほかは /<lang> */
export const homeOf = (lang: Lang) => (lang === "ja" ? "/" : `/${lang}`);
/** コラム一覧の場所 */
export const columnsOf = (lang: Lang, stage?: string) => {
  const q = new URLSearchParams({ ...(lang === "ja" ? {} : { lang }), ...(stage && stage !== "all" ? { stage } : {}) }).toString();
  return `/articles${q ? `?${q}` : ""}`;
};
export const articleOf = (slug: string, lang: Lang) => `/articles/${slug}${lang === "ja" ? "" : `?lang=${lang}`}`;

export type Stage = "all" | "early" | "mid" | "late" | "birth" | "postpartum";
export const STAGES: Stage[] = ["all", "early", "mid", "late", "birth", "postpartum"];
export const isStage = (v: string | null | undefined): v is Stage => STAGES.includes(v as Stage);
export const STAGE_LABEL: Record<Lang, Record<Stage, string>> = {
  ja: { all: "いつでも", early: "妊娠初期（〜15週）", mid: "妊娠中期（16〜27週）", late: "妊娠後期（28週〜）", birth: "出産・入院", postpartum: "産後" },
  en: { all: "Any time", early: "1st trimester (–15w)", mid: "2nd trimester (16–27w)", late: "3rd trimester (28w–)", birth: "Birth & hospital stay", postpartum: "After birth" },
  zh: { all: "任何时期", early: "孕早期（～15周）", mid: "孕中期（16～27周）", late: "孕晚期（28周～）", birth: "分娩与住院", postpartum: "产后" },
  ko: { all: "언제든지", early: "임신 초기(~15주)", mid: "임신 중기(16~27주)", late: "임신 후기(28주~)", birth: "출산·입원", postpartum: "산후" },
  ru: { all: "В любое время", early: "1-й триместр (до 15 нед.)", mid: "2-й триместр (16–27 нед.)", late: "3-й триместр (с 28 нед.)", birth: "Роды и больница", postpartum: "После родов" },
};

/** 上の部分の文言。タブは、どの言語も Tsugiraku Navi／コラム／コンタクト（その言語のページへ。components/SiteHeader.tsx） */
export const HEADER: Record<Lang, { tagline: string; start: string; columns: string; contact: string }> = {
  ja: { tagline: "次にやることが、すぐわかる", start: "Tsugiraku Navi", columns: "負担軽減|コラム", contact: "コンタクト" },
  en: { tagline: "Know your next step", start: "Tsugiraku Navi", columns: "Columns", contact: "Contact" },
  zh: { tagline: "马上知道下一步该做什么", start: "Tsugiraku Navi", columns: "专栏", contact: "联系" },
  ko: { tagline: "다음에 할 일을 바로 알 수 있다", start: "Tsugiraku Navi", columns: "칼럼", contact: "문의" },
  ru: { tagline: "Знайте свой следующий шаг", start: "Tsugiraku Navi", columns: "Статьи", contact: "Контакт" },
};

/** コラム一覧の文言。lead は画面の1行（文字を減らす）、description は検索エンジン向けの説明、note は一覧の下の注記（出典と確認日・PRの印） */
export const LIST: Record<Lang, { title: string; lead: string; description: string; note: string; pr: string; none: string; all: string; filter: string }> = {
  ja: { title: "負担軽減コラム", lead: "手続きと準備の負担を軽くする読みもの。時期で選べます。", description: "妊娠・出産の手続きと準備の負担を軽くするための読みものです。周期（妊娠初期・中期・後期・出産・産後）で絞れます。制度の数字には出典と確認日を添え、製品を紹介するコラムは先頭に「PR」と明記します。", note: "制度の数字には出典と確認日を添えています。「PR」の印があるコラムは、製品の紹介を含みます。", pr: "PR", none: "コラムはまだありません。", all: "すべて", filter: "周期で絞る" },
  en: { title: "Columns", lead: "Short reads to lighten pregnancy and childbirth paperwork in Tokyo. Pick your stage.", description: "Practical columns to lighten the load of pregnancy and childbirth paperwork in Tokyo, filterable by stage. Every figure links to its official source with the date we checked it. Columns that mention products are marked “PR” at the top.", note: "Every figure links to its official source with the date we checked it. Columns marked “PR” mention products.", pr: "PR", none: "No columns yet.", all: "All", filter: "Filter by stage" },
  zh: { title: "专栏", lead: "帮助减轻在东京怀孕、分娩的手续与准备负担的文章。可按孕期选择。", description: "帮助减轻在东京怀孕、分娩相关手续与准备负担的文章，可按孕期筛选。所有制度数字都附有官方出处和核对日期。介绍商品的专栏在开头标明“PR”。", note: "所有制度数字都附有官方出处和核对日期。标有“PR”的专栏含商品介绍。", pr: "PR", none: "暂无专栏。", all: "全部", filter: "按孕期筛选" },
  ko: { title: "칼럼", lead: "도쿄에서의 임신·출산 절차와 준비의 부담을 덜어 주는 글입니다. 시기별로 고를 수 있습니다.", description: "도쿄에서의 임신·출산 관련 절차와 준비의 부담을 덜어 주는 글입니다. 시기별로 골라 볼 수 있습니다. 제도의 숫자에는 공식 출처와 확인일을 붙이고, 상품을 소개하는 칼럼은 첫머리에 “PR”이라고 밝힙니다.", note: "제도의 숫자에는 공식 출처와 확인일을 붙였습니다. “PR” 표시가 있는 칼럼은 상품 소개를 포함합니다.", pr: "PR", none: "아직 칼럼이 없습니다.", all: "전체", filter: "시기로 고르기" },
  ru: { title: "Статьи", lead: "Короткие статьи о документах и подготовке к родам в Токио. Выберите свой срок.", description: "Практические статьи о документах и подготовке к родам в Токио, с фильтром по сроку беременности. Каждая цифра ведёт на официальный источник с датой проверки. Статьи с товарами помечены «PR» в начале.", note: "Каждая цифра ведёт на официальный источник с датой проверки. Статьи с пометкой «PR» упоминают товары.", pr: "PR", none: "Статей пока нет.", all: "Все", filter: "Фильтр по сроку" },
};

export const ARTICLE: Record<Lang, { prBody: string; sources: string; checked: string; published: string; updated: string; back: string; disclaimer: string; navi: string; /** 章（閉じた見出しの並び）の上のひとこと */ hint: string; openAll: string; closeAll: string; /** 記事に出てくる商品の並びの題 */ products: string; related: string }> = {
  ja: { prBody: "この記事には製品の紹介とアフィリエイトリンクが含まれます。リンク先で購入があると、運営に紹介料が入ることがあります。紹介料の有無で、手続きの案内や病院の情報は変わりません。", sources: "出典", checked: "確認日", published: "公開", updated: "更新", back: "コラムの一覧へ", disclaimer: "この記事は手続きと準備の案内です。医療の判断はしません。最終確認は窓口・医療機関へ。", navi: "あなたの「次にやること」を見る", hint: "見出しを押すと開きます", openAll: "ぜんぶ開く", closeAll: "ぜんぶ閉じる", products: "この記事に出てくるもの", related: "あわせて読みたい" },
  en: { prBody: "This article mentions products and contains affiliate links. If you buy through them, Tsugiraku may receive a commission. Commissions never change the procedure guidance or the hospital information we show.", sources: "Sources", checked: "checked", published: "Published", updated: "Updated", back: "All columns", disclaimer: "This article explains paperwork and preparation. It is not medical advice. Please confirm with your ward office or your clinic.", navi: "See your next step in the Navi", hint: "Tap a heading to open it", openAll: "Open all", closeAll: "Close all", products: "Items in this article", related: "Read next" },
  zh: { prBody: "本文含商品介绍和联盟链接。通过链接购买时，运营方可能获得佣金。佣金不会改变手续指南和医院信息。", sources: "出处", checked: "核对日期", published: "发布", updated: "更新", back: "返回专栏列表", disclaimer: "本文是关于手续与准备的说明，不提供医疗判断。最终请向区役所窗口或医疗机构确认。", navi: "在 Navi 中查看你的下一步", hint: "点击标题即可展开", openAll: "全部展开", closeAll: "全部收起", products: "本文提到的物品", related: "推荐阅读" },
  ko: { prBody: "이 글에는 상품 소개와 제휴 링크가 포함되어 있습니다. 링크를 통해 구매하면 운영자에게 수수료가 들어올 수 있습니다. 수수료 여부로 절차 안내나 병원 정보가 바뀌지는 않습니다.", sources: "출처", checked: "확인일", published: "공개", updated: "갱신", back: "칼럼 목록으로", disclaimer: "이 글은 절차와 준비에 관한 안내입니다. 의료적 판단은 하지 않습니다. 최종 확인은 구청 창구·의료기관에서 하세요.", navi: "Navi에서 내 다음 할 일 보기", hint: "제목을 누르면 열립니다", openAll: "모두 펼치기", closeAll: "모두 접기", products: "이 글에 나오는 물건", related: "함께 읽기" },
  ru: { prBody: "В статье упоминаются товары и есть партнёрские ссылки. При покупке по ним оператор может получить комиссию. Комиссия никак не влияет на описание процедур и информацию о больницах.", sources: "Источники", checked: "проверено", published: "Опубликовано", updated: "Обновлено", back: "Все статьи", disclaimer: "Эта статья — о документах и подготовке. Это не медицинская консультация. Уточняйте в администрации района и в клинике.", navi: "Посмотреть свой следующий шаг в Navi", hint: "Нажмите на заголовок, чтобы открыть", openAll: "Открыть все", closeAll: "Закрыть все", products: "Товары в статье", related: "Читайте также" },
};

/** アフィリエイトの仕組みごとに、規約が求める文言 */
export const PROGRAM_TEXT: Record<Lang, Record<string, string>> = {
  ja: { amazon: "Amazonのアソシエイトとして、Tsugirakuは適格販売により収入を得ています。", rakuten: "楽天アフィリエイトのリンクを含みます。", yahoo: "Yahoo!ショッピングのアフィリエイトリンクを含みます。", other: "アフィリエイトサービスのリンクを含みます。" },
  en: { amazon: "As an Amazon Associate, Tsugiraku earns from qualifying purchases.", rakuten: "Contains Rakuten affiliate links.", yahoo: "Contains Yahoo! Shopping affiliate links.", other: "Contains affiliate links." },
  zh: { amazon: "作为 Amazon 联盟成员，Tsugiraku 通过符合条件的购买获得收入。", rakuten: "含乐天联盟链接。", yahoo: "含 Yahoo! 购物联盟链接。", other: "含联盟服务链接。" },
  ko: { amazon: "Amazon 어소시에이트로서 Tsugiraku는 적격 판매를 통해 수입을 얻습니다.", rakuten: "라쿠텐 제휴 링크가 포함되어 있습니다.", yahoo: "Yahoo! 쇼핑 제휴 링크가 포함되어 있습니다.", other: "제휴 서비스 링크가 포함되어 있습니다." },
  ru: { amazon: "Как участник партнёрской программы Amazon, Tsugiraku получает доход от соответствующих покупок.", rakuten: "Содержит партнёрские ссылки Rakuten.", yahoo: "Содержит партнёрские ссылки Yahoo! Shopping.", other: "Содержит партнёрские ссылки." },
};


