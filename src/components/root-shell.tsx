import "@/app/globals.css";
import { Overpass } from "next/font/google";
import type { Lang } from "@/lib/i18n";

const overpass = Overpass({ variable: "--font-overpass", subsets: ["latin", "latin-ext"] });
export function RootShell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <html lang={lang === "es" ? "es-CR" : "en"} className={overpass.variable}><body>{children}</body></html>;
}
