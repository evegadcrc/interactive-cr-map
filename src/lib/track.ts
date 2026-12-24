/** First-party, cookieless counts. No personal data is sent. */
export const EVENTS = ["visit", "place_open", "favorite", "directions", "share", "contact", "video"] as const;
export type EventName = (typeof EVENTS)[number];
export function track(event: EventName, place?: string) {
  try { navigator.sendBeacon("/api/event", JSON.stringify({ event, place: place ?? null })); } catch { /* counting must never break the page */ }
}
