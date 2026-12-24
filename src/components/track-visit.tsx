"use client";
import { useEffect } from "react";
import { track } from "@/lib/track";
export function TrackVisit({ place }: { place?: string }) {
  useEffect(() => { track("visit", place); }, [place]);
  return null;
}
