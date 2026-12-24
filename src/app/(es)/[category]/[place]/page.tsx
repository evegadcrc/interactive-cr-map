import { PlacePage, placeMeta, placeParams } from "@/components/pages";
export const dynamicParams = false;
export const generateStaticParams = () => placeParams("es");
export async function generateMetadata({ params }: PageProps<"/[category]/[place]">) { const p = await params; return placeMeta("es", p.category, p.place); }
export default async function Page({ params }: PageProps<"/[category]/[place]">) { const p = await params; return <PlacePage lang="es" category={p.category} id={p.place} />; }
