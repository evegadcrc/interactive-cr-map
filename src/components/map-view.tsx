"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as MlMap, StyleSpecification } from "maplibre-gl";
import type { Card } from "@/lib/places";
import { restyle, STYLE_URL } from "@/lib/map-style";
import { DICT, type Lang } from "@/lib/i18n";

const BOUNDS: [[number, number], [number, number]] = [[-85.95, 8.0], [-82.55, 11.2]];
const ES = {
  "AttributionControl.ToggleAttribution": "Mostrar u ocultar créditos", "AttributionControl.MapFeedback": "Comentarios sobre el mapa",
  "GeolocateControl.FindMyLocation": "Buscar mi ubicación", "GeolocateControl.LocationNotAvailable": "Ubicación no disponible", "Map.Title": "Mapa",
  "NavigationControl.ResetBearing": "Arrastre para girar el mapa, toque para volver al norte", "NavigationControl.ZoomIn": "Acercar", "NavigationControl.ZoomOut": "Alejar",
};
/** Leaves room for the search button above and the view switch below on a phone. */
const around = () => innerWidth < 900 ? { top: 90, bottom: 110, left: 0, right: 0 } : { top: 10, bottom: 10, left: 10, right: 10 };
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A photo in a white ring, or a plain dark dot for places without one. */
function pin(photo: ImageBitmap | null, active: boolean) {
  const S = 2, size = photo ? 48 : 22, c = document.createElement("canvas"), mid = size / 2;
  c.width = c.height = size * S;
  const g = c.getContext("2d")!;
  g.scale(S, S);
  g.beginPath(); g.arc(mid, mid, mid - 1, 0, 7); g.fillStyle = active ? "#13201b" : "#ffffff"; g.fill();
  g.beginPath(); g.arc(mid, mid, mid - (photo ? 3.5 : 4), 0, 7);
  if (photo) { g.clip(); g.drawImage(photo, 3, 3, size - 6, size - 6); } else { g.fillStyle = active ? "#ffffff" : "#13201b"; g.fill(); }
  return g.getImageData(0, 0, size * S, size * S);
}

const toGeo = (cards: Card[]) => ({
  type: "FeatureCollection" as const,
  features: cards.map((c) => ({
    type: "Feature" as const, geometry: { type: "Point" as const, coordinates: [c.lon, c.lat] },
    properties: { id: c.id, name: c.name, icon: c.photo ? c.id : "dot" },
  })),
});

export default function MapView({ cards, lang, flat, selected, onSelect, onAway, resetKey }: {
  cards: Card[]; lang: Lang; flat: boolean; selected: string | null; onSelect: (id: string | null) => void; onAway: (away: boolean) => void; resetKey: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const select = useRef(onSelect);
  const all = useRef(cards);
  const home = useRef(99);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const t = DICT[lang];
  useEffect(() => { select.current = onSelect; }, [onSelect]);

  useEffect(() => {
    let gone = false;
    (async () => {
      const ml = await import("maplibre-gl");
      ml.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
      const res = await fetch(STYLE_URL);
      if (!res.ok) throw new Error(`style ${res.status}`);
      const style = restyle((await res.json()) as StyleSpecification);
      if (gone || !box.current) return;
      const known = new Set(all.current.filter((c) => c.photo).map((c) => c.id));
      const m = new ml.Map({
        container: box.current, style, bounds: BOUNDS, fitBoundsOptions: { padding: around() }, pitch: 40, maxPitch: 75, minZoom: 5.5, maxZoom: 17,
        maxBounds: [[-90, 4.5], [-79, 14]], attributionControl: false, locale: lang === "es" ? ES : undefined,
      });
      map.current = m;
      // Credits sit in a corner the place card never covers.
      m.addControl(new ml.AttributionControl({ compact: true }), innerWidth < 900 ? "top-left" : "bottom-right");
      m.addControl(new ml.GeolocateControl({ positionOptions: { enableHighAccuracy: true } }), "top-right");
      m.on("moveend", () => onAway(m.getZoom() > home.current + 0.6));
      m.on("load", () => {
        if (gone) return;
        // On a phone the credits start folded behind their (i) button.
        if (innerWidth < 900) box.current?.querySelector(".maplibregl-compact-show")?.classList.remove("maplibregl-compact-show");
        home.current = m.getZoom();
        for (const on of [false, true]) m.addImage(`dot${on ? "-on" : ""}`, pin(null, on), { pixelRatio: 2 });
        // Photo pins load when the map first needs them.
        m.on("styleimagemissing", async ({ id }) => {
          const place = id.replace(/-on$/, "");
          if (!known.has(place)) return;
          m.addImage(id, pin(null, false), { pixelRatio: 2 });
          const img = await fetch(`/pins/${place}.webp`).then((r) => r.blob()).then(createImageBitmap).catch(() => null);
          if (gone || !img) return;
          m.removeImage(id); m.addImage(id, pin(img, id.endsWith("-on")), { pixelRatio: 2 });
        });
        const font = ["Noto Sans Bold"];
        m.addSource("places", { type: "geojson", data: toGeo([]), cluster: true, clusterRadius: 44, clusterMaxZoom: 11 });
        m.addSource("selected", { type: "geojson", data: toGeo([]) });
        m.addLayer({ id: "clusters", type: "circle", source: "places", filter: ["has", "point_count"], paint: { "circle-color": "#ffffff", "circle-radius": ["step", ["get", "point_count"], 18, 10, 22, 25, 27] } });
        m.addLayer({ id: "cluster-count", type: "symbol", source: "places", filter: ["has", "point_count"], layout: { "text-field": ["get", "point_count_abbreviated"], "text-font": font, "text-size": 14, "text-allow-overlap": true }, paint: { "text-color": "#13201b" } });
        const label = { "text-font": font, "text-size": 13, "text-offset": [0, 1.9] as [number, number], "text-anchor": "top" as const, "text-max-width": 9 };
        const halo = { "text-color": "#13201b", "text-halo-color": "#ffffff", "text-halo-width": 1.6 };
        m.addLayer({ id: "pins", type: "symbol", source: "places", filter: ["!", ["has", "point_count"]], layout: { "icon-image": ["get", "icon"], "icon-allow-overlap": true, "text-field": ["step", ["zoom"], "", 9, ["get", "name"]], "text-optional": true, ...label }, paint: halo });
        m.addLayer({ id: "pin-selected", type: "symbol", source: "selected", layout: { "icon-image": ["concat", ["get", "icon"], "-on"], "icon-size": 1.2, "icon-allow-overlap": true, "icon-ignore-placement": true, "text-field": ["get", "name"], "text-allow-overlap": true, ...label }, paint: halo });
        m.on("click", async (e) => {
          const hit = m.queryRenderedFeatures([[e.point.x - 6, e.point.y - 6], [e.point.x + 6, e.point.y + 6]], { layers: ["pins", "clusters"] })[0];
          if (!hit) return select.current(null);
          if (hit.properties.cluster_id === undefined) return select.current(hit.properties.id);
          const zoom = await m.getSource<GeoJSONSource>("places")!.getClusterExpansionZoom(hit.properties.cluster_id);
          m.easeTo({ center: (hit.geometry as unknown as { coordinates: [number, number] }).coordinates, zoom: zoom + 0.4, animate: !calm() });
        });
        for (const id of ["pins", "clusters"]) {
          m.on("mouseenter", id, () => { m.getCanvas().style.cursor = "pointer"; });
          m.on("mouseleave", id, () => { m.getCanvas().style.cursor = ""; });
        }
        setReady(true);
      });
    })().catch((e) => { console.error("map failed", e); if (!gone) setFailed(true); });
    return () => { gone = true; map.current?.remove(); map.current = null; };
  }, [lang, onAway]);

  useEffect(() => {
    if (!ready) return;
    const m = map.current!;
    m.getSource<GeoJSONSource>("places")!.setData(toGeo(cards));
    m.getSource<GeoJSONSource>("selected")!.setData(toGeo(cards.filter((c) => c.id === selected)));
  }, [cards, selected, ready]);

  useEffect(() => {
    if (!ready) return;
    const m = map.current!;
    if (flat) { m.setTerrain(null); m.dragRotate.disable(); m.touchZoomRotate.disableRotation(); m.touchPitch.disable(); m.easeTo({ pitch: 0, bearing: 0, animate: !calm() }); }
    else { m.setTerrain({ source: "dem", exaggeration: 1.5 }); m.dragRotate.enable(); m.touchZoomRotate.enableRotation(); m.touchPitch.enable(); m.easeTo({ pitch: 40, animate: !calm() }); }
  }, [flat, ready]);

  useEffect(() => {
    if (!ready) return;
    if (!selected) { map.current!.easeTo({ padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 300, animate: !calm() }); return; }
    const c = cards.find((x) => x.id === selected);
    if (!c) return;
    // Keep the pin above the card that covers the bottom of a phone screen.
    const phone = innerWidth < 900;
    map.current!.easeTo({ center: [c.lon, c.lat], zoom: Math.max(map.current!.getZoom(), 10.5), padding: { top: phone ? 60 : 0, bottom: phone ? Math.round(map.current!.getContainer().clientHeight * 0.52) : 0, left: 0, right: 0 }, duration: 900, animate: !calm() });
    // Only when the selection changes, not on every filter change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, ready]);

  useEffect(() => {
    if (!ready || !resetKey) return;
    map.current!.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
    map.current!.fitBounds(BOUNDS, { padding: around(), pitch: flat ? 0 : 40, bearing: 0, animate: !calm() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  return (
    <div className="absolute inset-0 bg-[#cfdcdd]">
      <div ref={box} className="size-full" data-ready={ready} data-testid="map" />
      {failed && <p role="alert" className="absolute inset-x-6 top-1/2 mx-auto max-w-sm rounded-2xl bg-white p-5 text-center">{t.mapError}</p>}
    </div>
  );
}
