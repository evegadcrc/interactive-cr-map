import type { StyleSpecification } from "maplibre-gl";

export const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const DEM = {
  type: "raster-dem" as const, encoding: "terrarium" as const, tileSize: 256, maxzoom: 13,
  tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
  attribution: '<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Terrain: Mapzen, AWS</a>',
};

/** Repaints the OpenFreeMap "liberty" style: tinted relief, quiet roads, no shop icons. */
export function restyle(style: StyleSpecification): StyleSpecification {
  const drop = /^(natural_earth|poi_|building-3d|highway-shield-us|road_shield_us|road_one_way|landuse_(residential|school|hospital|cemetery|pitch|track)|road_area|boundary_disputed)/;
  const layers = style.layers.filter((l) => !drop.test(l.id)).map((layer) => {
    const l = structuredClone(layer) as { id: string; type: string; paint?: Record<string, unknown>; layout?: Record<string, unknown> };
    const paint = (p: Record<string, unknown>) => { l.paint = { ...l.paint, ...p }; };
    if (l.id === "background") paint({ "background-color": "#e9eddc" });
    if (l.id === "water") paint({ "fill-color": "#8fc3cf" });
    if (l.id.startsWith("waterway") && l.type === "line") paint({ "line-color": "#6fb0c0" });
    if (l.id === "park") paint({ "fill-color": "#4f9a5b", "fill-opacity": 0.16 });
    if (l.id === "park_outline") paint({ "line-color": "#2f7a45", "line-opacity": 0.5 });
    if (l.id === "landcover_wood" || l.id === "landcover_grass") paint({ "fill-color": "#5d9a57", "fill-opacity": 0.14 });
    if (l.type === "line" && /^(road|bridge|tunnel)_/.test(l.id)) {
      const big = /motorway|trunk/.test(l.id);
      paint({ "line-color": l.id.includes("casing") ? "#b9b79f" : big ? "#fff3c4" : "#ffffff" });
    }
    if (l.type === "symbol" && l.id.startsWith("label_")) paint({ "text-color": "#24372d", "text-halo-color": "rgba(247,249,238,.9)", "text-halo-width": 1.4 });
    return l as unknown as StyleSpecification["layers"][number];
  });
  const at = layers.findIndex((l) => l.id === "water");
  layers.splice(at, 0,
    { id: "relief", type: "color-relief", source: "dem", paint: { "color-relief-opacity": 0.75, "color-relief-color": ["interpolate", ["linear"], ["elevation"], 0, "#dfe8c4", 300, "#bcd59b", 900, "#8fbb78", 1600, "#6a9c66", 2400, "#7f8f62", 3100, "#a8916a", 3800, "#e3d9c3"] } } as never,
    { id: "shade", type: "hillshade", source: "dem-shade", paint: { "hillshade-exaggeration": 0.45, "hillshade-shadow-color": "#21402f", "hillshade-highlight-color": "#fffbe6", "hillshade-accent-color": "#3f6a4c" } },
  );
  // Separate sources: MapLibre recommends not sharing one between terrain and hillshade.
  return { ...style, sources: { ...style.sources, dem: DEM, "dem-shade": DEM }, layers };
}
