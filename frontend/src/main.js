// MapLibre GL JS — la libreria mappa
import maplibregl from "maplibre-gl";
// Il suo CSS, fondamentale per i controlli (zoom, scala, popup)
import "maplibre-gl/dist/maplibre-gl.css";

// Path al GeoJSON dei POI. ?url è la sintassi di Vite per ottenere
// un URL da poter passare come 'data' a una source MapLibre.
import poiUrl from "./data/poi-padova.geojson?url";

// ATTENZIONE: in MapLibre le coordinate sono [longitudine, latitudine].
// Esattamente l'opposto di Leaflet. Trabocchetto numero 2 del corso.
// Style raster MapLibre che usa i tile OpenStreetMap.
// Lo definiamo inline per evitare di dipendere da style URL esterni
// (demotiles.maplibre.org mostra solo i confini dei paesi su sfondo giallo —
// inutile per una mappa di città).
const OSM_RASTER_STYLE = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
      maxzoom: 19,
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
};

const PADOVA_CENTRO = [11.8748, 45.4076];

const map = new maplibregl.Map({
  container: "map", // id del <div> in index.html
  style: OSM_RASTER_STYLE, // style minimale fornito dal team MapLibre
  center: PADOVA_CENTRO,
  zoom: 13,
});

// Controlli standard: zoom + bussola, e barra di scala in metri
map.addControl(new maplibregl.NavigationControl());
map.addControl(new maplibregl.ScaleControl({ maxWidth: 100, unit: "metric" }));

// La mappa carica gli stili in modo asincrono. TUTTO quello che vuoi
// aggiungere — source, layer, eventi — va dentro questo callback.
map.on("load", () => {
  // === SOURCE: il dato (riusabile da molti layer) ===
  // Diciamo a MapLibre "questo dato è un GeoJSON, prendilo da quell'URL".
  // promoteId: "id" promuove il campo top-level "id" delle Feature
  // a chiave del feature-state — ci servirà nel V7 per l'hover.
  map.addSource("poi", {
    type: "geojson",
    data: poiUrl,
    promoteId: "id",
  });

  // === LAYER: la rappresentazione visiva (cerchi data-driven) ===
  map.addLayer({
    id: "poi-circle",
    type: "circle",
    source: "poi",
    paint: {
      // Raggio cresce con lo zoom (interpolate lineare)
      // A zoom 10 → raggio 4. A zoom 14 → 8. A zoom 18 → 16. Valori intermedi interpolati.
      "circle-radius": [
        "interpolate",
        ["linear"],
        ["zoom"],
        10,
        4,
        14,
        8,
        18,
        16,
      ],
      // Colore in base alla categoria (match esatto sul campo "category" della Feature).
      // L'ultimo valore (senza coppia precedente) è il default.
      "circle-color": [
        "match",
        ["get", "category"],
        "monumento",
        "#B85042", // terracotta
        "piazza",
        "#065A82", // deep blue
        "parco",
        "#0D9488", // teal verde
        "istituzione",
        "#7C3AED", // viola
        "trasporti",
        "#64748B", // grigio
        "#94A3B8", // default per categorie sconosciute
      ],
      "circle-stroke-color": "#FFFFFF",
      "circle-stroke-width": 2,
    },
  });
});
