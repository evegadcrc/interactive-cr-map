import { SlugPage, slugMeta, slugParams } from "@/components/pages";
export const dynamicParams = false;
export const generateStaticParams = () => slugParams("en");
export async function generateMetadata({ params }: PageProps<"/en/[category]">) { return slugMeta("en", (await params).category); }
export default async function Page({ params }: PageProps<"/en/[category]">) { return <SlugPage lang="en" slug={(await params).category} />; }
