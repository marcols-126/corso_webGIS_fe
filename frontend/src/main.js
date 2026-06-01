// main.js — entry point della WebGIS "Esplora Padova".
//
// Stato iniziale del corso (branch v0-setup): file vuoto.
// Da qui, il Video 2 ti guida nel costruire la prima mappa Leaflet centrata
// su Padova. I video successivi aggiungono GeoJSON, GeoServer, MapLibre, ecc.
//
// Coordinate Padova centro storico: lat 45.4076, lon 11.8748

// === V2 — Prima mappa Leaflet di Padova ===
// Branch: v2-prima-mappa

// Importiamo Leaflet (già in package.json → è in node_modules)
import L from "leaflet";
// Importiamo anche il suo CSS, fondamentale per icone, controlli, attribution
import "leaflet/dist/leaflet.css";

// Coordinate del centro di Padova (Piazza dei Signori).
// ATTENZIONE: Leaflet usa l'ordine [lat, lon].
// GeoJSON e MapLibre usano l'ordine opposto [lon, lat].
const PADOVA = [45.4076, 11.8748];

// Creiamo la mappa nel <div id="map"> di index.html, centrata su Padova a zoom 14
const map = L.map("map").setView(PADOVA, 14);

// Aggiungiamo il "fondo cartografico" — i tile raster di OpenStreetMap.
// {s}/{z}/{x}/{y} sono placeholder che Leaflet sostituisce: subdomain, zoom, x, y.
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  // L'attribution è OBBLIGATORIA: i tile OSM sono ODbL.
  attribution:
    '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);

// L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png", {
//   maxZoom: 19,
//   attribution: "© CARTO © OpenStreetMap",
// }).addTo(map);
