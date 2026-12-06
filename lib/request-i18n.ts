// 「Tsugirakuチームに相談する」の文言（5言語）。2026-12-07 運営者の指示:
// 「特に多言語においては、この『相談する』ボタンを、アクションが必要なところ全てに置いて」。
// いまの形は「案内だけ」（lib/request-service.ts の support_only）: 書類は作らない・いまは無料。
// 返事の言語は日本語と英語（ほかの言語で書いてもらってもよい、と書く。返事の言語を約束しすぎない）。
// メールのひな形には、氏名・住所・マイナンバーを書く欄を作らない（設計原則5。tests/request.test.ts）。

import type { Lang } from "./i18n";

export type RequestText = {
  /** ボタンの名前（手続きのカード・記事・トップ） */
  button: string;
  title: string;
  lead: string;
  /** 書く言語と、返事の言語 */
  langNote: string;
  /** 「相談する手続き」 */
  procedure: string;
  mailButton: string;
  mailHint: string;
  /** メールが開かないとき。{contact} がメールアドレスに置き換わる */
  mailFallback: string;
  canTitle: string;
  can: string[];
  cannotTitle: string;
  cannot: string[];
  flowTitle: string;
  flow: { title: string; body: string }[];
  feeTitle: string;
  fee: string;
  privacyTitle: string;
  privacy: string;
  /** 健康にかかわること（体調・健診の結果）はメールに書かない（設計原則5・10） */
  noHealth: string;
  policy: string;
  disclaimer: string;
  /** メールの件名と本文のひな形 */
  mail: { subject: (title: string | null, region: string) => string; intro: string; procedure: string; ward: string; due: string; trouble: string; note: string };
};

export const REQUEST_TEXT: Record<Lang, RequestText> = {
  ja: {
    button: "Tsugirakuチームに相談する",
    title: "Tsugirakuチームに相談する",
    lead: "手続きで手が止まったら、Tsugirakuチームにメールで相談できます。",
    langNote: "日本語と英語でお返事します。",
    procedure: "相談する手続き",
    mailButton: "メールで相談する",
    mailHint: "メールのアプリが開きます。氏名や住所は、まだ要りません。",
    mailFallback: "開かないときは、{contact} へ直接お送りください。",
    canTitle: "できること",
    can: ["次に何をすればいいかの整理", "必要な書類の洗い出しと、もらえる場所の案内", "書き方の案内（書くのはご本人です）", "提出先・期限・持ち物の確認"],
    cannotTitle: "できないこと",
    cannot: ["書類を代わりに作ること・提出の代行（法律で、行政書士・社会保険労務士などの資格が要ります）", "税の申告（医療費控除など）の相談", "医療の判断、病院のおすすめ"],
    flowTitle: "流れ",
    flow: [
      { title: "メールで相談する", body: "上のボタンから。氏名や住所は、まだ要りません。" },
      { title: "Tsugirakuチームから返信", body: "できることと要るものを、数日以内にお返事します。" },
      { title: "納得してから進める", body: "進め方に納得いただいてから、案内を始めます。途中でやめることもできます。" },
    ],
    feeTitle: "費用",
    fee: "いまは無料です。有料のメニューを始めるときは、先にこの画面でお知らせします。",
    privacyTitle: "個人情報",
    privacy: "この画面からは、サイトに何も保存しません。メールでいただいた内容は、ご相談への対応にだけ使います。",
    noHealth: "体調や健診の結果は、メールに書かないでください。",
    policy: "プライバシーポリシー",
    disclaimer: "医療の判断はしません。最終確認は窓口・医療機関へ。",
    mail: {
      subject: (title, region) => `【相談】${title ?? "妊娠・出産の手続き"}${region ? `（${region}）` : ""}`,
      intro: "（わかる範囲で大丈夫です。このまま送っても届きます）",
      procedure: "■ 相談したい手続き: ",
      ward: "■ お住まいの区: ",
      due: "■ 出産予定日（または出産した日）: ",
      trouble: "■ 困っていること: ",
      note: "※ 氏名・住所・マイナンバーは、まだ書かないでください（必要になったときに、送り方をご案内します）。体調や健診の結果は、書かないでください。",
    },
  },
  en: {
    button: "Ask the Tsugiraku team",
    title: "Ask the Tsugiraku team",
    lead: "Stuck on pregnancy or childbirth paperwork in Tokyo? Email the Tsugiraku team.",
    langNote: "Write in English or Japanese. We reply in English or Japanese.",
    procedure: "Procedure you are asking about",
    mailButton: "Ask by email",
    mailHint: "Your mail app will open. No name or address is needed yet.",
    mailFallback: "If it does not open, write to {contact}.",
    canTitle: "What we can do",
    can: ["Sort out what you need to do next", "List the papers you need and where to get each one", "Explain how to fill in a form (you write it yourself)", "Check where to submit, the deadline and what to bring"],
    cannotTitle: "What we cannot do",
    cannot: ["Prepare or file documents for you (in Japan, this requires a licensed professional such as a gyoseishoshi or sharoshi)", "Tax return advice (such as the medical expense deduction)", "Medical advice or hospital recommendations"],
    flowTitle: "How it works",
    flow: [
      { title: "Email us", body: "Use the button above. No name or address is needed yet." },
      { title: "We reply", body: "Within a few days, we tell you what we can do and what is needed." },
      { title: "You decide", body: "We start only after you agree to the plan. You can stop at any time." },
    ],
    feeTitle: "Cost",
    fee: "It is free for now. If we start a paid option, we will announce it on this page first.",
    privacyTitle: "Personal information",
    privacy: "This page stores nothing on the site. We use what you email us only to answer your question.",
    noHealth: "Please do not write about your health or check-up results in the email.",
    policy: "Privacy policy (Japanese)",
    disclaimer: "This is not medical advice. Always confirm with your ward office or your clinic.",
    mail: {
      subject: (title, region) => `[Question] ${title ?? "Pregnancy and childbirth paperwork"}${region ? ` (${region})` : ""}`,
      intro: "(Fill in what you can. You can also send it as it is.)",
      procedure: "- Procedure: ",
      ward: "- Ward you live in: ",
      due: "- Due date (or date of birth): ",
      trouble: "- What you are stuck on: ",
      note: "* Please do not write your full name, address or My Number yet (if we need them, we will tell you how to send them). Do not write about your health or check-up results.",
    },
  },
  zh: {
    button: "咨询 Tsugiraku 团队",
    title: "咨询 Tsugiraku 团队",
    lead: "在东京办理怀孕、分娩的手续时遇到困难，可以发邮件咨询 Tsugiraku 团队。",
    langNote: "可以用中文、英语或日语写信。我们用英语或日语回复。",
    procedure: "要咨询的手续",
    mailButton: "发邮件咨询",
    mailHint: "将打开邮件应用。现在还不需要填写姓名和地址。",
    mailFallback: "如果没有打开，请直接发邮件到 {contact}。",
    canTitle: "我们能做的",
    can: ["整理接下来该做什么", "列出需要的文件，并告知在哪里领取", "说明填写方法（由本人填写）", "确认提交地点、期限和需携带的物品"],
    cannotTitle: "我们不能做的",
    cannot: ["代为制作或提交文件（在日本，这需要行政书士、社会保险劳务士等资格）", "报税咨询（如医疗费扣除）", "医疗判断、推荐医院"],
    flowTitle: "流程",
    flow: [
      { title: "发邮件咨询", body: "点击上方按钮。现在还不需要姓名和地址。" },
      { title: "Tsugiraku 团队回复", body: "我们会在几天内告知能做的事和需要的东西。" },
      { title: "同意后再开始", body: "在您同意方案后才开始。可以随时中止。" },
    ],
    feeTitle: "费用",
    fee: "目前免费。如开始收费项目，会先在本页面通知。",
    privacyTitle: "个人信息",
    privacy: "本页面不会在网站上保存任何内容。邮件中的内容仅用于答复您的咨询。",
    noHealth: "请不要在邮件中写身体状况或产检结果。",
    policy: "隐私政策（日语）",
    disclaimer: "不提供医疗判断。最终请向区役所窗口或医疗机构确认。",
    mail: {
      subject: (title, region) => `【咨询】${title ?? "怀孕・分娩的手续"}${region ? `（${region}）` : ""}`,
      intro: "（请填写知道的部分。直接发送也可以。）",
      procedure: "■ 要咨询的手续: ",
      ward: "■ 居住的区: ",
      due: "■ 预产期（或出生日期）: ",
      trouble: "■ 遇到的困难: ",
      note: "※ 请先不要填写姓名、地址和个人编号（My Number）（需要时，我们会告知发送方法）。请不要写身体状况或产检结果。",
    },
  },
  ko: {
    button: "Tsugiraku 팀에 상담하기",
    title: "Tsugiraku 팀에 상담하기",
    lead: "도쿄에서 임신·출산 절차를 진행하다 막히면, Tsugiraku 팀에 메일로 상담할 수 있습니다.",
    langNote: "한국어, 영어, 일본어로 써 주세요. 답장은 영어 또는 일본어로 드립니다.",
    procedure: "상담할 절차",
    mailButton: "메일로 상담하기",
    mailHint: "메일 앱이 열립니다. 이름과 주소는 아직 필요 없습니다.",
    mailFallback: "열리지 않으면 {contact} 로 직접 보내 주세요.",
    canTitle: "할 수 있는 일",
    can: ["다음에 무엇을 하면 되는지 정리", "필요한 서류 정리와 받는 곳 안내", "작성 방법 안내(작성은 본인이 합니다)", "제출처·기한·준비물 확인"],
    cannotTitle: "할 수 없는 일",
    cannot: ["서류를 대신 작성하거나 제출하는 일(일본에서는 행정서사·사회보험노무사 등의 자격이 필요합니다)", "세금 신고 상담(의료비 공제 등)", "의료적 판단, 병원 추천"],
    flowTitle: "진행 순서",
    flow: [
      { title: "메일로 상담하기", body: "위의 버튼을 누르세요. 이름과 주소는 아직 필요 없습니다." },
      { title: "Tsugiraku 팀의 답장", body: "할 수 있는 일과 필요한 것을 며칠 안에 알려 드립니다." },
      { title: "동의한 뒤 시작", body: "진행 방법에 동의하신 뒤에 시작합니다. 도중에 그만둘 수 있습니다." },
    ],
    feeTitle: "비용",
    fee: "지금은 무료입니다. 유료 메뉴를 시작할 때는 먼저 이 화면에서 알려 드립니다.",
    privacyTitle: "개인정보",
    privacy: "이 화면에서는 사이트에 아무것도 저장하지 않습니다. 메일로 보내 주신 내용은 상담 답변에만 사용합니다.",
    noHealth: "몸 상태나 검진 결과는 메일에 적지 마세요.",
    policy: "개인정보 처리방침(일본어)",
    disclaimer: "의료적 판단은 하지 않습니다. 최종 확인은 구청 창구·의료기관에서 하세요.",
    mail: {
      subject: (title, region) => `【상담】${title ?? "임신·출산 절차"}${region ? `（${region}）` : ""}`,
      intro: "(아는 범위에서 적어 주세요. 그대로 보내셔도 됩니다.)",
      procedure: "■ 상담할 절차: ",
      ward: "■ 사는 구: ",
      due: "■ 출산 예정일(또는 출산일): ",
      trouble: "■ 막힌 부분: ",
      note: "※ 이름·주소·마이넘버는 아직 적지 마세요(필요해지면 보내는 방법을 안내해 드립니다). 몸 상태나 검진 결과는 적지 마세요.",
    },
  },
  ru: {
    button: "Спросить команду Tsugiraku",
    title: "Спросить команду Tsugiraku",
    lead: "Застряли с документами при беременности и родах в Токио? Напишите команде Tsugiraku.",
    langNote: "Пишите на русском, английском или японском. Мы отвечаем на английском или японском.",
    procedure: "Процедура, о которой вы спрашиваете",
    mailButton: "Спросить по почте",
    mailHint: "Откроется почтовое приложение. Имя и адрес пока не нужны.",
    mailFallback: "Если оно не открылось, напишите на {contact}.",
    canTitle: "Что мы можем",
    can: ["Разобрать, что делать дальше", "Составить список нужных документов и подсказать, где их получить", "Объяснить, как заполнить форму (заполняете вы сами)", "Проверить, куда подавать, срок и что взять с собой"],
    cannotTitle: "Чего мы не можем",
    cannot: ["Составлять или подавать документы за вас (в Японии для этого нужна лицензия: гёсэй-сёси или сяроси)", "Консультации по налоговой декларации (например, вычет медицинских расходов)", "Медицинские советы и рекомендации больниц"],
    flowTitle: "Как это работает",
    flow: [
      { title: "Напишите нам", body: "Нажмите кнопку выше. Имя и адрес пока не нужны." },
      { title: "Мы отвечаем", body: "В течение нескольких дней сообщим, чем можем помочь и что потребуется." },
      { title: "Вы решаете", body: "Начинаем только после вашего согласия. Остановиться можно в любой момент." },
    ],
    feeTitle: "Стоимость",
    fee: "Сейчас бесплатно. Если появится платная услуга, мы сначала сообщим об этом на этой странице.",
    privacyTitle: "Личные данные",
    privacy: "Эта страница ничего не сохраняет на сайте. Содержание письма используется только для ответа на ваш вопрос.",
    noHealth: "Пожалуйста, не пишите в письме о состоянии здоровья и результатах обследований.",
    policy: "Политика конфиденциальности (на японском)",
    disclaimer: "Это не медицинская консультация. Окончательно уточняйте в администрации района и в клинике.",
    mail: {
      subject: (title, region) => `[Вопрос] ${title ?? "Документы при беременности и родах"}${region ? ` (${region})` : ""}`,
      intro: "(Заполните, что знаете. Можно отправить и как есть.)",
      procedure: "- Процедура: ",
      ward: "- Район проживания: ",
      due: "- Предполагаемая дата родов (или дата рождения): ",
      trouble: "- В чём трудность: ",
      note: "* Пожалуйста, пока не указывайте полное имя, адрес и номер My Number (если они понадобятся, мы объясним, как их отправить). Не пишите о состоянии здоровья и результатах обследований.",
    },
  },
};
