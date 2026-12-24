import { PlacePage, placeMeta, placeParams } from "@/components/pages";
export const dynamicParams = false;
export const generateStaticParams = () => placeParams("en");
export async function generateMetadata({ params }: PageProps<"/en/[category]/[place]">) { const p = await params; return placeMeta("en", p.category, p.place); }
export default async function Page({ params }: PageProps<"/en/[category]/[place]">) { const p = await params; return <PlacePage lang="en" category={p.category} id={p.place} />; }
