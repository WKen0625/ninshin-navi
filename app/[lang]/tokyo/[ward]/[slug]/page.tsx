// /tokyo/[ward]/[slug] の外国語の版（/<言語>/tokyo/[ward]/[slug]）。中身は日本語のページと同じ部品（言語は params.lang。app/[lang]/layout.tsx）
export { default, generateMetadata, generateStaticParams } from "@/app/tokyo/[ward]/[slug]/page";
export const revalidate = 86400;
export const dynamicParams = false;
