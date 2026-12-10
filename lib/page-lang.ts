// ページの言語（app/[lang]/… は params.lang、日本語のページは params に lang が無い）。日本語のページと外国語のページで、同じページの部品を使うため
import { isLang, type Lang } from "./i18n";

export type PageProps = { params?: Promise<Record<string, string | string[] | undefined>>; searchParams?: Promise<Record<string, string | string[] | undefined>> };

export async function pageLang(props?: PageProps | null): Promise<Lang> {
  const p = props?.params ? await props.params : null;
  const raw = p?.lang;
  return typeof raw === "string" && isLang(raw) ? raw : "ja";
}
