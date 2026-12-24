/** Plain line icons, one weight. */
const PATHS = {
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 4.500 4.500",
  filter: "M4 8h9m5 0h2M4 16h2m5 0h9M15.500 5.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Zm-7 8a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Z",
  heart: "M12 20S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15 12 20 12 20Z",
  share: "M12 15V4m-4 4 4-4 4 4M5 12v7h14v-7",
  close: "m6 6 12 12M18 6 6 18",
  back: "M15 5 8 12l7 7",
  country: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
} as const;
export function Icon({ name, filled = false, className = "size-[22px]" }: { name: keyof typeof PATHS; filled?: boolean; className?: string }) {
  return <svg viewBox="0 0 24 24" aria-hidden className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[name]} /></svg>;
}
