import { ICON } from "@/lib/icons";
export function Icon({ name, className = "size-5" }: { name: keyof typeof ICON; className?: string }) {
  return <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor" fillRule="evenodd"><path d={ICON[name]} /></svg>;
}
