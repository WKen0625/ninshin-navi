// コンタクトの文言（英語・中国語・韓国語・ロシア語。app/[lang]/contact/page.tsx）。日本語は app/contact/page.tsx。
// 2026-12-07 運営者の指示「各言語で、言語を変えるボタン以外は、すべて同じ言語に」。
// それまで、外国語のページの「コンタクト」は日本語のページ（/contact）へ送っていた。外国語の人が、その言語のまま連絡先にたどり着けるようにする。
// 中身は日本語のコンタクトと同じ事実だけ（運営者・メール・用件・健康のことは書かない・相談・よくある質問）。
// 名前を出さない「まちがいを知らせる」の入力欄（日本語の画面の部品）は、外国語には置かない。まちがいはメールで受ける。

import type { Lang } from "./i18n";

export type ContactText = {
  title: string;
  /** 運営者と、返事にかかる日数 */
  lead: string;
  mailTitle: string;
  mailHint: string;
  /** 用件（押すと、件名の入ったメールが開く）。label が件名、body が本文の書き出し */
  subjects: { label: string; body: string }[];
  /** 健康にかかわることはメールに書かない（設計原則5・10） */
  noHealth: string;
  askTitle: string;
  askBody: string;
  faqTitle: string;
  faq: { q: string; a: string }[];
};

export const CONTACT: Record<Exclude<Lang, "ja">, ContactText> = {
  en: {
    title: "Contact",
    lead: "Tsugiraku is run by the Tsugiraku Office (an individual). Replies may take a few days.",
    mailTitle: "Email us",
    mailHint: "Pick a topic and your mail app opens with the subject filled in.",
    subjects: [
      { label: "Request another area", body: "City or ward you would like us to add: " },
      { label: "Report a mistake", body: "Which page, which information, and what is wrong: " },
      { label: "Press, partnership, other", body: "" },
    ],
    noHealth: "Please do not write about your health, check-up results or your handbook number in the email. For medical questions, please ask your clinic.",
    askTitle: "Questions about paperwork",
    askBody: "Stuck on a procedure? You can ask the Tsugiraku team by email.",
    faqTitle: "Frequently asked questions",
    faq: [
      { q: "Who checks the information?", a: "We read the official pages (your ward, Tokyo, the national government and the health ministry’s directory of birth facilities) and publish each figure with its source and the date we checked it. Those pages are watched automatically once a week; when one changes, a person reads it before we update anything." },
      { q: "Do you take money from hospitals or companies?", a: "Not from hospitals, and there are no ads on the hospital screen. A column that mentions products is marked “PR” at the top." },
      { q: "Where is what I enter stored?", a: "On your own device. It is saved on our server, for statistics, only if you choose to agree to “records”." },
    ],
  },
  zh: {
    title: "联系",
    lead: "本站由 Tsugiraku 事务局（个人）运营。回复可能需要几天。",
    mailTitle: "发邮件联系",
    mailHint: "选择事项后，会打开已填好标题的邮件。",
    subjects: [
      { label: "希望增加的地区", body: "希望增加的市区町村: " },
      { label: "信息有误", body: "哪个页面的哪条信息，有什么不对: " },
      { label: "采访、合作及其他", body: "" },
    ],
    noHealth: "请不要在邮件中写身体状况、产检结果、母子手册编号等与健康有关的内容。医疗方面的问题，请咨询医疗机构。",
    askTitle: "手续咨询",
    askBody: "办手续时遇到困难，可以发邮件咨询 Tsugiraku 团队。",
    faqTitle: "常见问题",
    faq: [
      { q: "信息由谁核对？", a: "我们阅读官方页面（区、东京都、国家，以及厚生劳动省的分娩机构查询网站），为每个数字附上出处和核对日期后再发布。这些页面每周自动检查一次，有变化时由人工确认后再更新。" },
      { q: "是否从医院或企业收取费用？", a: "不从医院收取费用，医院页面也不放广告。介绍商品的专栏会在开头标明“PR”。" },
      { q: "我输入的内容保存在哪里？", a: "保存在你自己的设备里。只有在你自愿同意“记录”时，才会为了统计而保存到服务器。" },
    ],
  },
  ko: {
    title: "문의",
    lead: "Tsugiraku 사무국(개인)이 운영합니다. 답장까지 며칠 걸릴 수 있습니다.",
    mailTitle: "메일로 문의하기",
    mailHint: "용건을 고르면 제목이 들어간 메일이 열립니다.",
    subjects: [
      { label: "대상 지역 요청", body: "추가했으면 하는 시구정촌: " },
      { label: "정보 오류", body: "어느 화면의 어떤 정보가 어떻게 다른지: " },
      { label: "취재·제휴·기타", body: "" },
    ],
    noHealth: "메일에는 몸 상태, 검진 결과, 모자수첩 번호 등 건강과 관련된 내용을 적지 마세요. 의료 상담은 의료기관에 하세요.",
    askTitle: "절차 상담",
    askBody: "절차를 진행하다 막히면 Tsugiraku 팀에 메일로 상담할 수 있습니다.",
    faqTitle: "자주 묻는 질문",
    faq: [
      { q: "정보는 누가 확인하나요?", a: "공식 페이지(구·도쿄도·국가, 후생노동성의 분만 시설 검색 사이트)를 읽고, 숫자마다 출처와 확인일을 붙여 싣습니다. 공식 페이지의 변경은 매주 자동으로 감시하고, 바뀌면 사람이 확인한 뒤 갱신합니다." },
      { q: "병원이나 기업에서 돈을 받나요?", a: "병원에서는 받지 않습니다. 병원 화면에는 광고를 두지 않습니다. 상품을 소개하는 칼럼은 첫머리에 “PR”이라고 밝힙니다." },
      { q: "입력한 내용은 어디에 저장되나요?", a: "본인의 기기 안에 저장됩니다. ‘기록’에 동의한 경우에만 통계를 위해 서버에 저장합니다." },
    ],
  },
  ru: {
    title: "Контакт",
    lead: "Сайт ведёт офис Tsugiraku (частное лицо). Ответ может занять несколько дней.",
    mailTitle: "Написать по почте",
    mailHint: "Выберите тему — откроется письмо с готовой темой.",
    subjects: [
      { label: "Запрос на новый район", body: "Город или район, который вы хотели бы добавить: " },
      { label: "Ошибка в информации", body: "На какой странице, какая информация и что в ней неверно: " },
      { label: "Пресса, сотрудничество, другое", body: "" },
    ],
    noHealth: "Пожалуйста, не пишите в письме о состоянии здоровья, результатах обследований и номере книжки матери и ребёнка. С медицинскими вопросами обращайтесь в клинику.",
    askTitle: "Вопросы о документах",
    askBody: "Застряли на какой-то процедуре? Напишите команде Tsugiraku.",
    faqTitle: "Частые вопросы",
    faq: [
      { q: "Кто проверяет информацию?", a: "Мы читаем официальные страницы (района, Токио, государства и каталог роддомов Министерства здравоохранения) и публикуем каждую цифру с источником и датой проверки. Раз в неделю эти страницы проверяются автоматически; если что-то изменилось, человек читает страницу до обновления." },
      { q: "Получаете ли вы деньги от больниц или компаний?", a: "От больниц — нет, и на экране больниц нет рекламы. Статьи, где упоминаются товары, помечены «PR» в начале." },
      { q: "Где хранится то, что я ввожу?", a: "На вашем устройстве. На сервере данные сохраняются только для статистики и только если вы сами согласились на «записи»." },
    ],
  },
};
