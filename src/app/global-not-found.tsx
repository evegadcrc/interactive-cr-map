import type { Metadata } from "next";
import { RootShell } from "@/components/root-shell";
import { NotFoundPage } from "@/components/pages";

export const metadata: Metadata = { title: "Esta página no existe | ¿Adónde vamos?", robots: { index: false } };
/** Unknown addresses. The page can't know the language, so it says it in both. */
export default function GlobalNotFound() {
  return <RootShell lang="es"><NotFoundPage /></RootShell>;
}
