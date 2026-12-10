// /tokyo の外国語の版（/<言語>/tokyo）。中身は日本語のページと同じ部品（言語は params.lang。app/[lang]/layout.tsx）
export { default, generateMetadata } from "@/app/tokyo/page";
export const revalidate = 86400;
