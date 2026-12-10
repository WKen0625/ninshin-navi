// /yokohama/city/<話題> の外国語の版
export { default, generateMetadata, generateStaticParams } from "@/app/yokohama/city/[slug]/page";
export const revalidate = 86400;
export const dynamicParams = false;
