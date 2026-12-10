import Link from "next/link";
import { getArticle, type ArticleMeta } from "@/lib/articles";
import { splitTitle } from "@/lib/article-title";
import { articleOf } from "@/lib/i18n";
import { Icon, IconTile, type IconName, type Tone } from "./Icon";

/** 題名の左の印。話題（tags）から大づかみに決める。色だけに頼らず、形も変える。上から順に当てはめる */
const MARKS: { tags: string[]; icon: IconName; tone: Tone }[] = [
  { tags: ["ベビー用品", "買い物", "準備", "出産祝い", "おむつ", "寝る場所", "防災", "備蓄"], icon: "bag", tone: "amber" },
  { tags: ["お金", "出産費用", "税金", "一時金"], icon: "money", tone: "green" },
  { tags: ["仕事", "育休"], icon: "briefcase", tone: "blue" },
  { tags: ["保育園", "入園準備"], icon: "building", tone: "sky" },
  { tags: ["出生届", "戸籍", "名前", "妊娠届", "窓口", "外国籍", "ひとり親"], icon: "document", tone: "indigo" },
  { tags: ["陣痛", "出産", "退院", "分娩予約", "入院"], icon: "hospital", tone: "sky" },
  { tags: ["産後", "家事", "分担", "父親", "食事", "里帰り", "パートナー"], icon: "home", tone: "violet" },
  { tags: ["はじめに"], icon: "flag", tone: "indigo" },
];
export const markOf = (tags: string[]): { icon: IconName; tone: Tone } => MARKS.find((m) => m.tags.some((t) => tags.includes(t))) ?? { icon: "book", tone: "slate" };

/**
 * コラムの一覧（東京アプリの一覧の型）: 1枚の白いカードの中に、印＋短い題名＋「›」の行を並べる。説明文は出さない（文字を減らす）。
 * 題名は最初の区切りまで（lib/article-title.ts）。
 * 製品を紹介するコラムは、一覧でも「PR」の印を付ける（設計原則8）。
 */
export function ArticleRows({ articles, prLabel = "PR" }: { articles: ArticleMeta[]; prLabel?: string }) {
  return (
    <ul className="divide-y divide-slate-100 overflow-hidden rounded-[1.25rem] border border-slate-200/80 bg-white">
      {articles.map((a) => {
        // 印は日本語の版の話題で決める（外国語の版の話題が英語のままの記事があっても、どの言語でも同じ印にする）
        const mark = markOf(a.lang === "ja" ? a.tags : (getArticle(a.slug, "ja")?.tags ?? a.tags));
        const { short, rest } = splitTitle(a.title);
        return (
          <li key={a.slug}>
            <Link href={articleOf(a.slug, a.lang)} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-slate-50">
              <IconTile name={mark.icon} tone={mark.tone} size="size-10" />
              <span className="min-w-0 flex-1 text-base leading-snug font-bold text-ink">
                {a.pr ? <span className="mr-2 inline-block rounded-md border border-amber-300 bg-amber-50 px-1.5 text-sm font-bold text-amber-800">{prLabel}</span> : null}
                {short}
                {/* 題名の続きは、読み上げと検索エンジン向けに見えない形で残す（リンクの文字は題名ぜんたい） */}
                {rest ? <span className="sr-only">{rest}</span> : null}
              </span>
              <Icon name="chevron" className="size-5 shrink-0 text-slate-400" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
