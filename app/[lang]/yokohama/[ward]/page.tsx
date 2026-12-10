// /yokohama/<区> の外国語の版
export { default, generateMetadata, generateStaticParams } from "@/app/yokohama/[ward]/page";
export const revalidate = 86400;
export const dynamicParams = false;
