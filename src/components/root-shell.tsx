import "@/app/globals.css";
import { Hanken_Grotesk } from "next/font/google";
import type { Lang } from "@/lib/i18n";

const hanken = Hanken_Grotesk({ variable: "--font-hanken", subsets: ["latin", "latin-ext"] });
export function RootShell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <html lang={lang === "es" ? "es-CR" : "en"} className={hanken.variable}><body>{children}</body></html>;
}
