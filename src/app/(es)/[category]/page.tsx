import { SlugPage, slugMeta, slugParams } from "@/components/pages";
export const dynamicParams = false;
export const generateStaticParams = () => slugParams("es");
export async function generateMetadata({ params }: PageProps<"/[category]">) { return slugMeta("es", (await params).category); }
export default async function Page({ params }: PageProps<"/[category]">) { return <SlugPage lang="es" slug={(await params).category} />; }
