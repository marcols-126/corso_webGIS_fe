// MapLibre GL JS — la libreria mappa
import maplibregl from "maplibre-gl";
// Il suo CSS, fondamentale per i controlli (zoom, scala, popup)
import "maplibre-gl/dist/maplibre-gl.css";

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
  // ===========================================================================
  // QUARTIERI — raster WMS dal nostro GeoServer
  // ===========================================================================
  map.addSource("quartieri-wms", {
    type: "raster",
    tiles: [
      "/geoserver/padova/wms" +
        "?service=WMS&version=1.3.0&request=GetMap" +
        "&layers=padova:quartieri" +
        "&bbox={bbox-epsg-3857}" +
        "&crs=EPSG:3857" +
        "&width=256&height=256" +
        "&format=image/png&transparent=true",
    ],
    tileSize: 256,
  });

  map.addLayer({
    id: "quartieri-wms",
    type: "raster",
    source: "quartieri-wms",
    paint: {
      "raster-opacity": 0.5,
    },
  });
  // ===========================================================================
  // POI — vector tiles MVT dal nostro GeoServer
  // ===========================================================================
  map.addSource("poi-vt", {
    type: "vector",
    tiles: [
      `${window.location.origin}/geoserver/gwc/service/tms/1.0.0/` +
        `padova:poi@EPSG:900913@pbf/{z}/{x}/{y}.pbf`,
    ],
    scheme: "tms",
    minzoom: 0,
    maxzoom: 22,
    promoteId: "id",
  });

  // === LAYER: la rappresentazione visiva (cerchi data-driven) ===
  map.addLayer({
    id: "poi-circle",
    type: "circle",
    source: "poi-vt",
    "source-layer": "poi",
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
      "circle-stroke-width": [
        "case",
        ["boolean", ["feature-state", "hover"], false],
        4,
        2,
      ],
    },
  });

  // === EVENTI - hover/cursore sui POI ===
  let hoveredId = null;

  map.on("mouseenter", "poi-circle", () => {
    map.getCanvas().style.cursor = "pointer";
  });

  map.on("mousemove", "poi-circle", (e) => {
    if (hoveredId !== null) {
      map.setFeatureState(
        { source: "poi-vt", sourceLayer: "poi", id: hoveredId },
        { hover: false },
      );
    }

    hoveredId = e.features[0].id;

    map.setFeatureState(
      { source: "poi-vt", sourceLayer: "poi", id: hoveredId },
      { hover: true },
    );
  });

  map.on("mouseleave", "poi-circle", () => {
    map.getCanvas().style.cursor = "";

    if (hoveredId !== null) {
      map.setFeatureState(
        { source: "poi-vt", sourceLayer: "poi", id: hoveredId },
        { hover: false },
      );
    }

    hoveredId = null;
  });

  // === EVENTI — click → popup ===
  map.on("click", "poi-circle", (e) => {
    const feature = e.features[0];
    // .slice() crea una COPIA delle coordinate.
    // Trabocchetto MapLibre: senza, modifiche successive farebbero spostare il popup.
    const coords = feature.geometry.coordinates.slice();
    const p = feature.properties;

    new maplibregl.Popup({ closeButton: true, maxWidth: "300px" })
      .setLngLat(coords)
      .setHTML(
        `
        <h3 style="margin: 0 0 8px; color: #21295C">${p.name}</h3>
        <p style="margin: 0 0 6px; font-size: 11px; color: #64748B; text-transform: uppercase; letter-spacing: 1px">${p.category}</p>
        <p style="margin: 0; font-size: 13px; color: #1E293B">${p.description}</p>
      `,
      )
      .addTo(map);
  });

  // === BOTTONE VISTA 3D — fuori da map.on('load') ===
  // flyTo combina center, zoom, pitch, bearing in una singola animazione fluida
  document.getElementById("btn-3d").addEventListener("click", () => {
    map.flyTo({
      center: [11.8761, 45.3989], // Prato della Valle [lon, lat]
      zoom: 17,
      pitch: 60, // inclinazione: 0=verticale, 60=quasi orizzontale
      bearing: -30, // rotazione gradi: 0=nord in alto, -30=ruota a sx
      duration: 2000, // 2 secondi di animazione
    });
  });
});
