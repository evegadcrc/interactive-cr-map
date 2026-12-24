import type { StyleSpecification } from "maplibre-gl";

export const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const DEM = {
  type: "raster-dem" as const, encoding: "terrarium" as const, tileSize: 256, maxzoom: 13,
  tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
  attribution: '<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Terrain: Mapzen, AWS</a>',
};

/** Repaints the OpenFreeMap "liberty" style: pale land and sea, soft relief, few labels, so the places stand out. */
export function restyle(style: StyleSpecification): StyleSpecification {
  const drop = /^(natural_earth|poi_|airport|highway-shield|waterway_line_label|label_state|building-3d|highway-shield-us|road_shield_us|road_one_way|landuse_(residential|school|hospital|cemetery|pitch|track)|road_area|boundary_disputed)/;
  const layers = style.layers.filter((l) => !drop.test(l.id)).map((layer) => {
    const l = structuredClone(layer) as { id: string; type: string; paint?: Record<string, unknown>; layout?: Record<string, unknown> };
    const paint = (p: Record<string, unknown>) => { l.paint = { ...l.paint, ...p }; };
    if (l.id === "background") paint({ "background-color": "#f3f4ef" });
    if (l.id === "water") paint({ "fill-color": "#cfdcdd" });
    if (l.id.startsWith("waterway") && l.type === "line") paint({ "line-color": "#c3d3d5" });
    if (l.id === "park") paint({ "fill-color": "#6f8f76", "fill-opacity": 0.1 });
    if (l.id === "park_outline") paint({ "line-color": "#6f8f76", "line-opacity": 0.25 });
    if (l.id === "landcover_wood" || l.id === "landcover_grass") paint({ "fill-color": "#7f9a80", "fill-opacity": 0.1 });
    if (l.type === "line" && /^(road|bridge|tunnel)_/.test(l.id)) {
      paint({ "line-color": l.id.includes("casing") ? "#dcded6" : "#ffffff" });
    }
    if (l.type === "symbol" && l.id.startsWith("label_")) paint({ "text-color": "#66716b", "text-halo-color": "rgba(245,246,241,.9)", "text-halo-width": 1.2 });
    return l as unknown as StyleSpecification["layers"][number];
  });
  const at = layers.findIndex((l) => l.id === "water");
  layers.splice(at, 0,
    { id: "relief", type: "color-relief", source: "dem", paint: { "color-relief-opacity": 0.9, "color-relief-color": ["interpolate", ["linear"], ["elevation"], 0, "#f0f2ea", 600, "#e2e8db", 1600, "#cfdac9", 2800, "#bccab8", 3800, "#e8ebe2"] } } as never,
    { id: "shade", type: "hillshade", source: "dem-shade", paint: { "hillshade-exaggeration": 0.38, "hillshade-shadow-color": "#4b6256", "hillshade-highlight-color": "#ffffff", "hillshade-accent-color": "#8ba091" } },
  );
  // Separate sources: MapLibre recommends not sharing one between terrain and hillshade.
  return { ...style, sources: { ...style.sources, dem: DEM, "dem-shade": DEM }, layers };
}
