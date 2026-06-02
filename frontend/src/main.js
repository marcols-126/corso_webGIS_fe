import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import "leaflet.markercluster";
import poiData from "./data/poi-padova.geojson?url";
import "leaflet-draw/dist/leaflet.draw.css";
import "leaflet-draw";

const PADOVA = [45.4076, 11.8748];

const map = L.map("map").setView(PADOVA, 14);

const cluster = L.markerClusterGroup({
  // Opzioni per il cluster (vedi documentazione)
  showCoverageOnHover: false,
  maxClusterRadius: 50,
});

// Carico il GeoJSON via fetch e per ogni Feature creo un marker con popup
fetch(poiData)
  .then((r) => r.json())
  .then((geojson) => {
    L.geoJSON(geojson, {
      // onEachFeature: callback chiamata per ogni Feature del GeoJSON.
      // Ricevo la feature e il layer (qui un marker) e gli attacco un popup HTML.
      onEachFeature: (feature, layer) => {
        const p = feature.properties;
        layer.bindPopup(`
          <h3>${p.name}</h3>
          <p><strong>${p.category}</strong></p>
          <p>${p.description}</p>
        `);
      },
    })
      // Aggiungo ogni marker al cluster (NON direttamente alla mappa)
      .eachLayer((layer) => cluster.addLayer(layer));

    // Solo dopo aggiungo il cluster intero alla mappa
    map.addLayer(cluster);
  });

// Tutti i disegni dell'utente vanno in questo FeatureGroup
const drawnItems = new L.FeatureGroup();
map.addLayer(drawnItems);

const drawControl = new L.Control.Draw({
  draw: {
    polygon: true,
    polyline: true,
    rectangle: true,
    marker: false, // disabilitati: già abbiamo i POI come marker
    circle: false,
    circlemarker: false,
  },
  edit: { featureGroup: drawnItems },
});
map.addControl(drawControl);

// Quando l'utente finisce di disegnare, salvo la geometria in drawnItems
// e la stampo in console (è già un GeoJSON valido — pronto per essere
// inviato a un server o salvato).
map.on(L.Draw.Event.CREATED, (e) => {
  drawnItems.addLayer(e.layer);
  console.log("Disegnato:", e.layer.toGeoJSON());
});

// === BASEMAP MULTIPLE (per il layer control) ===
const osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "© OpenStreetMap contributors",
});

const positron = L.tileLayer(
  "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
  { attribution: "© CARTO © OpenStreetMap" },
);

const topo = L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
  attribution: "© OpenTopoMap",
});

// OSM è la basemap di partenza
osm.addTo(map);

// === LAYER CONTROL ===
// Primo argomento: basemap (selezione esclusiva, una sola attiva alla volta)
// Secondo argomento: overlay (multipli simultanei)
L.control
  .layers(
    {
      OpenStreetMap: osm,
      "CARTO Positron": positron,
      OpenTopoMap: topo,
    },
    {
      "Punti di interesse": cluster,
    },
  )
  .addTo(map);
