// Bohol – Beyond the Beaches (Revision 03) – map page
// Plain JavaScript + Leaflet. No backend needed.

// If Leaflet did not load (no internet, blocked script), show a message instead of a blank page.
if (typeof L === "undefined" || typeof destinations === "undefined") {
  document.body.insertAdjacentHTML("beforeend",
    '<p style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:2000;' +
    'max-width:360px;padding:16px 20px;background:#164B4A;color:#fff;border-radius:10px;' +
    'font-family:Segoe UI,Arial,sans-serif;text-align:center">' +
    'The map could not load. Check your internet connection and that data.js is in the same folder, then refresh.</p>');
  throw new Error("Leaflet (L) or destinations is not defined");
}

// ---------- Settings ----------
// Rough box around the whole island of Bohol, including Panglao and Balicasag.
const BOHOL_BOUNDS = [[9.42, 123.55], [10.22, 124.65]];
// Pan limit so people cannot drift far away from Bohol.
const MAX_BOUNDS = [[8.9, 122.9], [10.8, 125.3]];

// Map views. If the first tile source of a view is blocked, the next one is used.
const BASE_LAYERS = {
  standard: [
    {
      url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      options: { maxZoom: 17, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }
    },
    {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
      options: { maxZoom: 17, attribution: 'Tiles &copy; Esri' }
    }
  ],
  satellite: [
    {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      options: { maxZoom: 17, attribution: 'Tiles &copy; Esri, Maxar, Earthstar Geographics' }
    }
  ],
  terrain: [
    {
      url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
      options: {
        maxZoom: 17,
        subdomains: "abc",
        attribution: 'Map data &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM | Style &copy; <a href="https://opentopomap.org">OpenTopoMap</a>'
      }
    },
    {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
      options: { maxZoom: 17, attribution: 'Tiles &copy; Esri' }
    }
  ]
};

// ---------- State ----------
let map;
let baseLayer = null;
let tileNote = null;
let markers = {};          // id -> Leaflet marker
let selectedId = null;

// ---------- Page elements ----------
const searchInput = document.getElementById("search-input");
const searchResults = document.getElementById("search-results");
const sidebar = document.getElementById("sidebar");
const listView = document.getElementById("list-view");
const detailView = document.getElementById("detail-view");
const listEl = document.getElementById("destination-list");
const photoEl = document.getElementById("detail-photo");
const nameEl = document.getElementById("detail-name");
const locationEl = document.getElementById("detail-location");
const categoryEl = document.getElementById("detail-category");
const tabContent = document.getElementById("tab-content");
const tabButtons = document.querySelectorAll(".tabs button");
const hintEl = document.getElementById("map-hint");
const layersBtn = document.getElementById("layers-btn");
const layersMenu = document.getElementById("layers-menu");

// ---------- Map ----------
// Bounds that contain the island AND all markers.
function getFullBounds() {
  const bounds = L.latLngBounds(BOHOL_BOUNDS);
  destinations.forEach(function (place) { bounds.extend(place.coords); });
  return bounds;
}

// Leave room for the search bar and buttons at the top left, and the zoom buttons at the right.
function fitOptions() {
  return { paddingTopLeft: [30, 120], paddingBottomRight: [70, 30] };
}

function initializeMap() {
  map = L.map("map", {
    zoomControl: false,
    minZoom: 8,
    maxZoom: 17,
    zoomSnap: 0.25,
    maxBounds: MAX_BOUNDS,
    maxBoundsViscosity: 0.7
  });

  setBaseLayer("standard");

  // Show the full island with all five destinations
  map.fitBounds(getFullBounds(), fitOptions());
}

// ---------- Map views (Street / Satellite / Terrain) ----------
function setBaseLayer(name) {
  if (baseLayer) map.removeLayer(baseLayer);
  if (tileNote) { tileNote.remove(); tileNote = null; }
  addLayerSource(name, 0);

  document.querySelectorAll(".layer-options button").forEach(function (btn) {
    btn.setAttribute("aria-pressed", btn.dataset.layer === name ? "true" : "false");
  });
}

function addLayerSource(name, index) {
  const source = BASE_LAYERS[name][index];
  const layer = L.tileLayer(source.url, source.options);
  let errorCount = 0;

  layer.on("tileerror", function () {
    if (layer !== baseLayer) return;
    errorCount++;
    if (errorCount === 4) {
      if (index + 1 < BASE_LAYERS[name].length) {
        map.removeLayer(layer);
        addLayerSource(name, index + 1);
      } else {
        showMapNote("Map tiles could not load. Check your internet connection or try another view.");
      }
    }
  });

  baseLayer = layer;
  layer.addTo(map);
}

function showMapNote(text) {
  if (tileNote) tileNote.remove();
  tileNote = document.createElement("p");
  tileNote.className = "map-note";
  tileNote.textContent = text;
  document.querySelector(".map-wrap").appendChild(tileNote);
}

// ---------- Markers ----------
// Custom SVG marker: teal disc, white pin, hand-drawn chalk outline, plus a name label.
function createChalkIcon(place) {
  const svg =
    '<svg viewBox="0 0 48 48" aria-hidden="true">' +
      '<circle class="bg" cx="24" cy="24" r="20" />' +
      '<path class="pin" d="M24 10.5 C18.4 10.5 14.5 14.6 14.5 19.6 C14.5 26.4 24 37 24 37 C24 37 33.5 26.4 33.5 19.6 C33.5 14.6 29.6 10.5 24 10.5 Z" />' +
      '<circle class="pin-hole" cx="24" cy="19.6" r="3.8" />' +
      '<path class="ring" d="M24 2.5 C36 1.5 46 11 45.5 24 C45 36.5 34.5 46.5 22 45.5 C10 45 2 35 2.5 22.5 C3 11 12.5 3 25 3.8" />' +
      '<path class="ring2" d="M25 -2 C40 -3 51 9 50 24.5 C49 40 36 51 20.5 50 C6 49 -3 37 -2 21 C-1 7 10 -2 26 0" />' +
      '<path class="arrow" d="M58 -10 L40 6 M40 -2 L40 6 L48 6" />' +
    '</svg>';

  const label =
    '<span class="marker-label">' + place.name +
      '<svg viewBox="0 0 100 5" preserveAspectRatio="none"><path d="M2 3 C25 1, 50 4, 98 2" /></svg>' +
    '</span>';

  return L.divIcon({
    className: "chalk-marker",
    html: '<div class="marker-inner">' + svg + label + '</div>',
    iconSize: [46, 46],
    iconAnchor: [23, 23]
  });
}

// The photo card shown when hovering a marker
function createHoverCard(place) {
  const card = document.createElement("div");

  const img = document.createElement("img");
  img.src = place.photo;
  img.alt = "";
  img.onerror = function () { img.style.visibility = "hidden"; };

  const text = document.createElement("div");
  text.className = "hc-text";
  const strong = document.createElement("strong");
  strong.textContent = place.name;
  const span = document.createElement("span");
  span.textContent = place.location;
  text.append(strong, span);

  card.append(img, text);
  return card;
}

// Hover highlight (used by markers and by list / search items)
function setHover(id, on) {
  const marker = markers[id];
  if (!marker) return;
  marker.getElement().classList.toggle("hover", on);
  marker.setZIndexOffset(on || id === selectedId ? 1000 : 0);
}

// Open or close the photo card from the sidebar or search results
function previewCard(id, on) {
  setHover(id, on);
  if (on && id !== selectedId) markers[id].openTooltip();
  else markers[id].closeTooltip();
}

function addMarkers() {
  destinations.forEach(function (place) {
    const marker = L.marker(place.coords, {
      icon: createChalkIcon(place),
      keyboard: true
    }).addTo(map);

    marker.bindTooltip(createHoverCard(place), {
      direction: "top",
      offset: [0, -30],
      opacity: 1,
      className: "hover-card"
    });

    marker.getElement().setAttribute("aria-label", place.name + ", " + place.location);

    // click: open the details and zoom in
    marker.on("click", function () { selectDestination(place.id); });

    // mouseover: highlight the marker (Leaflet shows the photo card itself)
    marker.on("mouseover", function () { setHover(place.id, true); });
    marker.on("mouseout", function () { setHover(place.id, false); });

    markers[place.id] = marker;
  });
}

// ---------- Sidebar: list ----------
function findDestination(id) {
  return destinations.find(function (place) { return place.id === id; });
}

function createThumb(place) {
  const img = document.createElement("img");
  img.src = place.photo;
  img.alt = "";
  img.loading = "lazy";
  img.onerror = function () { img.style.visibility = "hidden"; };
  return img;
}

// One clickable row (photo, name, subtitle, right-hand text)
function createListItem(place, subtitle, rightText) {
  const li = document.createElement("li");
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "dest-item";

  const text = document.createElement("span");
  text.className = "text";
  const strong = document.createElement("strong");
  strong.textContent = place.name;
  const small = document.createElement("small");
  small.textContent = subtitle;
  text.append(strong, small);

  btn.append(createThumb(place), text);

  if (rightText) {
    const dist = document.createElement("span");
    dist.className = "dist";
    dist.textContent = rightText;
    btn.appendChild(dist);
  } else {
    btn.insertAdjacentHTML("beforeend",
      '<svg class="arrow" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 15 L15 5 M7 5 H15 V13" /></svg>');
  }

  btn.addEventListener("click", function () { selectDestination(place.id); });
  btn.addEventListener("mouseover", function () { previewCard(place.id, true); });
  btn.addEventListener("mouseout", function () { previewCard(place.id, false); });
  btn.addEventListener("focus", function () { setHover(place.id, true); });
  btn.addEventListener("blur", function () { setHover(place.id, false); });

  li.appendChild(btn);
  return li;
}

function renderList() {
  listEl.innerHTML = "";
  destinations.filter(matchesActiveGroup).forEach(function (place) {
    listEl.appendChild(createListItem(place, place.location + " · " + place.category));
  });
}

// ---------- Sidebar: details ----------
// Straight-line distance in km between two [lat, lng] points
function distanceKm(a, b) {
  const R = 6371;
  const rad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * rad;
  const dLng = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.sqrt(h));
}

function renderTab(place, tab) {
  tabButtons.forEach(function (btn) {
    btn.setAttribute("aria-selected", btn.dataset.tab === tab ? "true" : "false");
  });
  tabContent.innerHTML = "";

  if (tab === "overview") {
    const p = document.createElement("p");
    p.textContent = place.description;
    tabContent.appendChild(p);

    tabContent.insertAdjacentHTML("beforeend",
      '<div class="fact"><span>Type</span><span>' + place.category + '</span></div>' +
      '<div class="fact"><span>Area</span><span>' + place.location + '</span></div>' +
      '<p class="tip"><b>Visitor tip</b><br>' + place.tip + '</p>');

  } else if (tab === "nearby") {
    const others = destinations
      .filter(function (d) { return d.id !== place.id; })
      .map(function (d) { return { place: d, km: distanceKm(place.coords, d.coords) }; })
      .sort(function (x, y) { return x.km - y.km; });

    const intro = document.createElement("p");
    intro.className = "note";
    intro.textContent = "Distances are in a straight line, not by road.";
    tabContent.appendChild(intro);

    const ul = document.createElement("ul");
    ul.className = "dest-list";
    others.forEach(function (item) {
      ul.appendChild(createListItem(item.place, item.place.location, item.km.toFixed(1) + " km"));
    });
    tabContent.appendChild(ul);

  } else if (tab === "directions") {
    const lat = place.coords[0];
    const lng = place.coords[1];

    const p = document.createElement("p");
    p.textContent = "Opens Google Maps in a new tab. Choose your starting point there.";
    tabContent.appendChild(p);

    const dir = document.createElement("a");
    dir.className = "bb-btn bb-small";
    dir.target = "_blank";
    dir.rel = "noopener";
    dir.href = "https://www.google.com/maps/dir/?api=1&destination=" + lat + "," + lng;
    dir.textContent = "Get directions";

    const view = document.createElement("a");
    view.className = "bb-btn bb-small";
    view.target = "_blank";
    view.rel = "noopener";
    view.href = "https://www.google.com/maps/search/?api=1&query=" + lat + "," + lng;
    view.textContent = "Open in Google Maps";

    tabContent.append(dir, view);
  }
}

function clearSelection() {
  if (selectedId && markers[selectedId]) {
    markers[selectedId].getElement().classList.remove("selected");
    markers[selectedId].setZIndexOffset(0);
  }
  selectedId = null;
}

function setHash(id) {
  try {
    history.replaceState(null, "", id ? "#" + id : location.pathname + location.search);
  } catch (e) { /* ignore: not important for the map to work */ }
}

function showLocation(id) {
  const place = findDestination(id);
  if (!place) return;

  clearSelection();

  // Highlight the marker
  selectedId = id;
  markers[id].closeTooltip();
  markers[id].getElement().classList.add("selected");
  markers[id].setZIndexOffset(1000);

  // Fill in the sidebar
  photoEl.onerror = function () { photoEl.style.visibility = "hidden"; };
  photoEl.style.visibility = "visible";
  photoEl.src = place.photo;
  photoEl.alt = place.name;
  nameEl.textContent = place.name;
  locationEl.textContent = place.location;
  categoryEl.textContent = place.category;
  renderTab(place, "overview");
  onLocationShown(place);   // Revision 03: gallery, buttons, recent history

  listView.hidden = true;
  detailView.hidden = false;
  sidebar.scrollTop = 0;

  hintEl.classList.add("hidden");
  setHash(id);
}

function hideLocation() {
  clearSelection();
  detailView.hidden = true;
  listView.hidden = false;
  sidebar.scrollTop = 0;
  setHash(null);
}

function zoomToLocation(id) {
  const place = findDestination(id);
  if (!place) return;
  map.flyTo(place.coords, 13, { duration: 0.8 });
}

function selectDestination(id) {
  showLocation(id);
  zoomToLocation(id);
}

function resetMap() {
  hideLocation();
  map.fitBounds(getFullBounds(), fitOptions());
}

// ---------- Search ----------
function searchLocation(query) {
  const text = query.trim().toLowerCase();
  searchResults.innerHTML = "";

  if (text === "") {
    searchResults.hidden = true;
    return;
  }

  const matches = destinations.filter(function (place) {
    return place.name.toLowerCase().includes(text) ||
           place.location.toLowerCase().includes(text) ||
           place.category.toLowerCase().includes(text);
  });

  if (matches.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "No destination found. Try “cave” or “island”.";
    searchResults.appendChild(empty);
  }

  matches.forEach(function (place) {
    const item = document.createElement("li");
    item.tabIndex = 0;
    item.textContent = place.name;
    const small = document.createElement("small");
    small.textContent = place.location;
    item.appendChild(small);

    item.addEventListener("click", function () { chooseResult(place); });
    item.addEventListener("keydown", function (e) {
      if (e.key === "Enter") chooseResult(place);
    });
    // mouseover: preview the photo card while hovering a result
    item.addEventListener("mouseover", function () { previewCard(place.id, true); });
    item.addEventListener("mouseout", function () { previewCard(place.id, false); });

    searchResults.appendChild(item);
  });

  searchResults.hidden = false;
}

function chooseResult(place) {
  previewCard(place.id, false);
  searchInput.value = place.name;
  searchResults.hidden = true;
  selectDestination(place.id);
}

// ---------- Events ----------
function closeLayersMenu() {
  layersMenu.hidden = true;
  layersBtn.setAttribute("aria-expanded", "false");
}

function setupEvents() {
  // Search
  searchInput.addEventListener("input", function () {
    searchLocation(searchInput.value);
  });
  searchInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      const first = searchResults.querySelector("li:not(.empty)");
      if (first) first.click();
    } else if (e.key === "Escape") {
      searchResults.hidden = true;
    }
  });

  // Close pop-ups when clicking elsewhere
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".search-box")) searchResults.hidden = true;
    if (!e.target.closest("#layers-menu") && !e.target.closest("#layers-btn")) closeLayersMenu();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeLayersMenu();
  });

  // Zoom and reset
  document.getElementById("zoom-in").addEventListener("click", function () { map.zoomIn(); });
  document.getElementById("zoom-out").addEventListener("click", function () { map.zoomOut(); });
  document.getElementById("reset-map").addEventListener("click", function () {
    searchInput.value = "";
    searchResults.hidden = true;
    closeLayersMenu();
    resetMap();
  });

  // Layers menu
  layersBtn.addEventListener("click", function () {
    const open = layersMenu.hidden;
    layersMenu.hidden = !open;
    layersBtn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  document.querySelectorAll(".layer-options button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setBaseLayer(btn.dataset.layer);
      closeLayersMenu();
    });
  });

  // Sidebar
  document.getElementById("back-btn").addEventListener("click", resetMap);
  document.getElementById("info-zoom").addEventListener("click", function () {
    if (selectedId) zoomToLocation(selectedId);
  });
  tabButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (selectedId) renderTab(findDestination(selectedId), btn.dataset.tab);
    });
  });
}

// =====================================================================
// REVISION 03 ADDITIONS
// Favorites, itinerary, recent history, categories, gallery, sharing,
// collapsible sidebar and map settings. Existing functions above are
// only touched by three small hooks (renderList, showLocation, Start).
// =====================================================================

// ---------- Revision 03: settings ----------
const STORAGE_KEYS = {
  favorites: "bohol.favorites",
  itinerary: "bohol.itinerary",
  recent: "bohol.recent"
};
const MAX_RECENT = 5;
const CATEGORY_GROUPS = [
  "Nature and Landscapes",
  "Beaches and Islands",
  "Historical Landmarks",
  "Caves and Natural Attractions"
];

// Optional second map appearance. To use a different provider, change url/options here.
// Leave url empty ("") to turn the "Alternate map style" switch off.
const ALT_TILE = {
  name: "Light, simple style",
  url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
  options: {
    maxZoom: 17,
    subdomains: "abcd",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
  }
};
const LABELS_ZOOM = 12;   // from this zoom level, every destination label is shown
const DEFAULT_SETTINGS = { labels: true, markers: true, alt: false };

// Shown when a photo cannot be loaded
const FALLBACK_PHOTO = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260">' +
  '<rect width="400" height="260" fill="#65AAA0"/>' +
  '<path d="M0 205 L110 112 L190 182 L262 122 L400 222 V260 H0 Z" fill="#164B4A" opacity="0.35"/>' +
  '<circle cx="300" cy="68" r="26" fill="#F8F6EF"/>' +
  '<text x="200" y="244" text-anchor="middle" font-family="Segoe Script, Brush Script MT, cursive" font-size="22" fill="#FFFFFF">Photo not available</text>' +
  '</svg>'
);

// ---------- Revision 03: state ----------
let favorites = loadIds(STORAGE_KEYS.favorites);
let itinerary = loadIds(STORAGE_KEYS.itinerary);
let recent = loadIds(STORAGE_KEYS.recent);
let activeGroup = "all";
let settings = Object.assign({}, DEFAULT_SETTINGS);
let tripLine = null;
let galleryPhotos = [];
let galleryIndex = 0;
let galleryToken = 0;
let dragFromIndex = -1;
let toastTimer = null;

// ---------- Revision 03: page elements ----------
const appEl = document.querySelector(".app");
const favBtn = document.getElementById("fav-btn");
const tripBtn = document.getElementById("trip-btn");
const lightbox = document.getElementById("lightbox");
const lbImg = document.getElementById("lb-img");
const settingsBtn = document.getElementById("settings-btn");
const settingsMenu = document.getElementById("settings-menu");

// ---------- localStorage helpers ----------
// Saved lists hold destination ids. Unknown or repeated ids are dropped.
function loadIds(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter(function (id, index) {
      return findDestination(id) && raw.indexOf(id) === index;
    });
  } catch (e) {
    return [];
  }
}

function saveIds(key, ids) {
  try { localStorage.setItem(key, JSON.stringify(ids)); } catch (e) { /* storage blocked: lists still work until refresh */ }
}

// ---------- Small helpers: message and clipboard ----------
function showToast(text) {
  const toast = document.getElementById("map-toast");
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { toast.hidden = true; }, 2200);
}

function copyText(text, okMessage) {
  function fallback() {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    area.remove();
    showToast(ok ? okMessage : "Could not copy. Please copy it by hand.");
  }
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(function () { showToast(okMessage); }, fallback);
  } else {
    fallback();
  }
}

// ---------- Categories ----------
function matchesActiveGroup(place) {
  return activeGroup === "all" || place.group === activeGroup;
}

function renderFilters() {
  const box = document.getElementById("category-filters");
  box.innerHTML = "";
  ["all"].concat(CATEGORY_GROUPS).forEach(function (group) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.textContent = group === "all" ? "All" : group;
    btn.setAttribute("aria-pressed", group === activeGroup ? "true" : "false");
    btn.addEventListener("click", function () { setGroupFilter(group); });
    box.appendChild(btn);
  });
}

// Show only the markers of the chosen category (the selected marker always stays visible)
function applyMarkerFilter() {
  destinations.forEach(function (place) {
    const marker = markers[place.id];
    if (marker) marker.getElement().classList.toggle("filtered-out", !matchesActiveGroup(place));
  });
}

function setGroupFilter(group) {
  activeGroup = group;
  renderFilters();
  renderList();
  applyMarkerFilter();
}

// ---------- Sidebar panels: All / Saved / Trip / Recent ----------
function setPanel(name) {
  document.querySelectorAll(".list-tabs button").forEach(function (btn) {
    btn.setAttribute("aria-selected", btn.dataset.panel === name ? "true" : "false");
  });
  document.querySelectorAll(".list-panel").forEach(function (panel) {
    panel.hidden = panel.dataset.panel !== name;
  });
}

function updateTabCounts() {
  [["saved", favorites], ["trip", itinerary], ["recent", recent]].forEach(function (pair) {
    const badge = document.getElementById("count-" + pair[0]);
    badge.textContent = pair[1].length;
    badge.hidden = pair[1].length === 0;
  });
}

function createMiniButton(label, text, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "mini-btn";
  btn.setAttribute("aria-label", label);
  btn.title = label;
  btn.textContent = text;
  btn.addEventListener("click", onClick);
  return btn;
}

// ---------- Favorites ----------
function isFavorite(id) { return favorites.indexOf(id) !== -1; }

function toggleFavorite(id) {
  const place = findDestination(id);
  if (isFavorite(id)) {
    favorites = favorites.filter(function (x) { return x !== id; });
    showToast(place.name + " removed from saved places");
  } else {
    favorites.push(id);
    showToast(place.name + " saved");
  }
  saveIds(STORAGE_KEYS.favorites, favorites);
  refreshLists();
}

function renderFavorites() {
  const ul = document.getElementById("favorites-list");
  ul.innerHTML = "";
  document.getElementById("favorites-empty").hidden = favorites.length > 0;

  favorites.forEach(function (id) {
    const place = findDestination(id);
    // Clicking the row opens the destination and zooms to its marker
    const li = createListItem(place, place.location + " · " + place.category);
    li.classList.add("row-item");
    const actions = document.createElement("div");
    actions.className = "item-actions";
    actions.appendChild(createMiniButton("Remove " + place.name + " from saved places", "✕", function () { toggleFavorite(id); }));
    li.appendChild(actions);
    ul.appendChild(li);
  });
}

// ---------- Itinerary ----------
function isInTrip(id) { return itinerary.indexOf(id) !== -1; }

function toggleTrip(id) {
  const place = findDestination(id);
  if (isInTrip(id)) {
    itinerary = itinerary.filter(function (x) { return x !== id; });
    showToast(place.name + " removed from itinerary");
  } else {
    itinerary.push(id);
    showToast(place.name + " added to itinerary");
  }
  saveIds(STORAGE_KEYS.itinerary, itinerary);
  refreshLists();
}

function moveTrip(from, to) {
  if (from < 0 || to < 0 || from >= itinerary.length || to >= itinerary.length || from === to) return;
  const moved = itinerary.splice(from, 1)[0];
  itinerary.splice(to, 0, moved);
  saveIds(STORAGE_KEYS.itinerary, itinerary);
  refreshLists();
}

function clearTrip() {
  itinerary = [];
  saveIds(STORAGE_KEYS.itinerary, itinerary);
  refreshLists();
}

function renderItinerary() {
  const ul = document.getElementById("itinerary-list");
  ul.innerHTML = "";
  document.getElementById("itinerary-empty").hidden = itinerary.length > 0;
  document.getElementById("trip-note").hidden = itinerary.length < 2;
  document.getElementById("clear-trip").hidden = itinerary.length === 0;

  itinerary.forEach(function (id, index) {
    const place = findDestination(id);
    const li = createListItem(place, place.location);
    li.classList.add("row-item");

    const num = document.createElement("span");
    num.className = "trip-num";
    num.textContent = index + 1;
    num.title = "Drag to reorder";
    li.insertBefore(num, li.firstChild);

    const actions = document.createElement("div");
    actions.className = "item-actions";
    const up = createMiniButton("Move " + place.name + " up", "▲", function () { moveTrip(index, index - 1); });
    const down = createMiniButton("Move " + place.name + " down", "▼", function () { moveTrip(index, index + 1); });
    const remove = createMiniButton("Remove " + place.name + " from itinerary", "✕", function () { toggleTrip(id); });
    up.disabled = index === 0;
    down.disabled = index === itinerary.length - 1;
    actions.append(up, down, remove);
    li.appendChild(actions);

    // Drag and drop to rearrange
    li.draggable = true;
    li.addEventListener("dragstart", function (e) {
      dragFromIndex = index;
      li.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
      try { e.dataTransfer.setData("text/plain", String(index)); } catch (err) { /* ignore */ }
    });
    li.addEventListener("dragover", function (e) {
      if (dragFromIndex < 0) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      li.classList.add("drag-over");
    });
    li.addEventListener("dragleave", function () { li.classList.remove("drag-over"); });
    li.addEventListener("drop", function (e) {
      e.preventDefault();
      li.classList.remove("drag-over");
      moveTrip(dragFromIndex, index);
    });
    li.addEventListener("dragend", function () {
      li.classList.remove("dragging");
      dragFromIndex = -1;
    });

    ul.appendChild(li);
  });

  // Straight-line length of the whole route (uses the existing distanceKm)
  let total = 0;
  for (let i = 1; i < itinerary.length; i++) {
    total += distanceKm(findDestination(itinerary[i - 1]).coords, findDestination(itinerary[i]).coords);
  }
  document.getElementById("trip-summary").textContent =
    itinerary.length > 1 ? "Route length in a straight line: " + total.toFixed(1) + " km" : "";
}

// Chalk circle + number on itinerary markers, and a dashed line joining them in order
function updateTripMarkers() {
  destinations.forEach(function (place) {
    const marker = markers[place.id];
    if (!marker) return;
    const el = marker.getElement();
    const index = itinerary.indexOf(place.id);
    el.classList.toggle("in-trip", index !== -1);

    const inner = el.querySelector(".marker-inner");
    const old = inner.querySelector(".trip-badge");
    if (old) old.remove();
    if (index !== -1) {
      const badge = document.createElement("span");
      badge.className = "trip-badge";
      badge.textContent = index + 1;
      inner.appendChild(badge);
    }
  });

  if (tripLine) { map.removeLayer(tripLine); tripLine = null; }
  if (itinerary.length > 1) {
    tripLine = L.polyline(
      itinerary.map(function (id) { return findDestination(id).coords; }),
      { color: "#FFFFFF", weight: 3, opacity: 0.95, dashArray: "2 9", lineCap: "round", interactive: false, className: "trip-line" }
    ).addTo(map);
  }
}

// ---------- Recently viewed ----------
function addRecent(id) {
  recent = [id].concat(recent.filter(function (x) { return x !== id; })).slice(0, MAX_RECENT);
  saveIds(STORAGE_KEYS.recent, recent);
  renderRecent();
  updateTabCounts();
}

function clearRecent() {
  recent = [];
  saveIds(STORAGE_KEYS.recent, recent);
  renderRecent();
  updateTabCounts();
}

function renderRecent() {
  const ul = document.getElementById("recent-list");
  ul.innerHTML = "";
  document.getElementById("recent-empty").hidden = recent.length > 0;
  document.getElementById("clear-recent").hidden = recent.length === 0;
  recent.forEach(function (id) {
    const place = findDestination(id);
    ul.appendChild(createListItem(place, place.location + " · " + place.category));
  });
}

// Re-draw everything that depends on the saved lists
function refreshLists() {
  renderFavorites();
  renderItinerary();
  renderRecent();
  updateTabCounts();
  updateDetailButtons();
  updateTripMarkers();
}

// Heart and itinerary buttons in the destination panel
function updateDetailButtons() {
  if (!selectedId) return;
  const fav = isFavorite(selectedId);
  favBtn.setAttribute("aria-pressed", fav ? "true" : "false");
  favBtn.querySelector("span").textContent = fav ? "Saved" : "Save";
  const trip = isInTrip(selectedId);
  tripBtn.setAttribute("aria-pressed", trip ? "true" : "false");
  tripBtn.querySelector("span").textContent = trip ? "In itinerary (remove)" : "Add to itinerary";
}

// ---------- Photo gallery ----------
function loadGallery(place) {
  const token = ++galleryToken;
  const list = (place.photos && place.photos.length) ? place.photos : [place.photo];
  galleryPhotos = [list[0]];
  galleryIndex = 0;
  showGalleryPhoto();

  // Extra photos are added only if the file really exists
  list.slice(1).forEach(function (src) {
    const probe = new Image();
    probe.onload = function () {
      if (token !== galleryToken) return;
      if (galleryPhotos.length === 1 && galleryPhotos[0] === FALLBACK_PHOTO) {
        galleryPhotos = [src];
        showGalleryPhoto();
        return;
      }
      galleryPhotos.push(src);
      galleryPhotos.sort(function (a, b) { return list.indexOf(a) - list.indexOf(b); });
      galleryIndex = galleryPhotos.indexOf(photoEl.getAttribute("src"));
      if (galleryIndex < 0) galleryIndex = 0;
      updateGalleryControls();
    };
    probe.src = src;
  });
}

function handlePhotoError() {
  if (galleryPhotos[galleryIndex] === FALLBACK_PHOTO) return;
  if (galleryPhotos.length > 1) {
    galleryPhotos.splice(galleryIndex, 1);
    galleryIndex = Math.min(galleryIndex, galleryPhotos.length - 1);
  } else {
    galleryPhotos = [FALLBACK_PHOTO];
    galleryIndex = 0;
  }
  showGalleryPhoto();
}

function showGalleryPhoto() {
  const place = findDestination(selectedId);
  photoEl.onerror = handlePhotoError;
  photoEl.style.visibility = "visible";
  photoEl.src = galleryPhotos[galleryIndex];
  photoEl.alt = place ? place.name + ", photo " + (galleryIndex + 1) : "";
  updateGalleryControls();
  if (!lightbox.hidden) updateLightbox();
}

function updateGalleryControls() {
  const many = galleryPhotos.length > 1;
  const place = findDestination(selectedId);

  // Arrows are always visible; they work once a destination has two or more photos
  ["gal-prev", "gal-next"].forEach(function (id) {
    const btn = document.getElementById(id);
    btn.disabled = !many;
    btn.title = many ? "" : "Add more photos to the images folder to browse them";
  });

  // Name over the photo and one bar segment per photo (like Google Maps)
  document.getElementById("gal-name").textContent = place ? place.name : "";
  document.getElementById("gal-loc").textContent = place ? place.location : "";
  const bar = document.getElementById("gal-bar");
  bar.innerHTML = "";
  galleryPhotos.forEach(function (src, index) {
    const seg = document.createElement("i");
    if (index === galleryIndex) seg.className = "on";
    bar.appendChild(seg);
  });
}

function stepGallery(direction) {
  if (galleryPhotos.length < 2) return;
  galleryIndex = (galleryIndex + direction + galleryPhotos.length) % galleryPhotos.length;
  showGalleryPhoto();
}

function updateLightbox() {
  const place = findDestination(selectedId);
  const many = galleryPhotos.length > 1;
  lbImg.onerror = function () { lbImg.onerror = null; lbImg.src = FALLBACK_PHOTO; };
  lbImg.src = galleryPhotos[galleryIndex];
  lbImg.alt = place ? place.name : "";
  document.getElementById("lb-caption").textContent =
    (place ? place.name : "") + (many ? "  ·  " + (galleryIndex + 1) + " / " + galleryPhotos.length : "");
  document.getElementById("lb-prev").hidden = !many;
  document.getElementById("lb-next").hidden = !many;
}

function openLightbox() {
  if (!selectedId) return;
  lightbox.hidden = false;
  updateLightbox();
  document.getElementById("lb-close").focus();
}

function closeLightbox() {
  lightbox.hidden = true;
  document.getElementById("gal-zoom").focus();
}

// ---------- Sharing ----------
function getPlaceUrl(place) { return location.href.split("#")[0] + "#" + place.id; }

function getCoordsText(place) { return place.coords[0] + ", " + place.coords[1]; }

function getInfoText(place) {
  return [
    place.name + " – " + place.location,
    place.description,
    "Visitor tip: " + place.tip,
    "Coordinates: " + getCoordsText(place),
    "Map: " + getPlaceUrl(place)
  ].join("\n");
}

function sharePlace(place) {
  if (navigator.share) {
    navigator.share({ title: place.name, text: place.name + " – " + place.location, url: getPlaceUrl(place) })
      .catch(function () { /* the person closed the share sheet */ });
  } else {
    // Browsers without the Share feature: copy the link instead
    copyText(getPlaceUrl(place), "Sharing is not supported here. Link copied.");
  }
}

// ---------- Collapsible sidebar ----------
function refreshMapSize() {
  map.invalidateSize({ animate: false });
  // once more after the slide animation (0.3s) has finished
  setTimeout(function () { map.invalidateSize({ animate: false }); }, 340);
}

function setSidebarHidden(hidden) {
  appEl.classList.toggle("sidebar-hidden", hidden);
  const btn = document.getElementById("sidebar-toggle");
  btn.setAttribute("aria-expanded", hidden ? "false" : "true");
  btn.setAttribute("aria-label", hidden ? "Show destination panel" : "Hide destination panel");
  btn.querySelector("span").textContent = hidden ? "Destinations" : "Hide panel";
  refreshMapSize();
}

// ---------- Map settings ----------
function updateLabelZoom() {
  map.getContainer().classList.toggle("show-all-labels", map.getZoom() >= LABELS_ZOOM);
}

function applySettings() {
  const container = map.getContainer();
  container.classList.toggle("hide-labels", !settings.labels);
  container.classList.toggle("hide-markers", !settings.markers);
  document.getElementById("set-labels").checked = settings.labels;
  document.getElementById("set-markers").checked = settings.markers;
  document.getElementById("set-alt").checked = settings.alt;
  updateLabelZoom();
}

function setAltStyle(on) {
  settings.alt = on;
  setBaseLayer(on ? "alternate" : "standard");
}

function resetSettings() {
  settings = Object.assign({}, DEFAULT_SETTINGS);
  setBaseLayer("standard");
  setGroupFilter("all");
  applySettings();
  showToast("Map settings restored");
}

function closeSettingsMenu() {
  settingsMenu.hidden = true;
  settingsBtn.setAttribute("aria-expanded", "false");
}

// ---------- Hook: runs every time a destination is opened (called from showLocation) ----------
function onLocationShown(place) {
  if (!matchesActiveGroup(place)) setGroupFilter("all");
  loadGallery(place);
  updateDetailButtons();
  addRecent(place.id);
}

// ---------- Revision 03 events ----------
function setupExtras() {
  // Alternate tile provider (only if one is configured)
  const altInput = document.getElementById("set-alt");
  if (ALT_TILE && ALT_TILE.url) {
    BASE_LAYERS.alternate = [{ url: ALT_TILE.url, options: ALT_TILE.options }];
    document.getElementById("alt-name").textContent = ALT_TILE.name;
  } else {
    altInput.disabled = true;
    document.getElementById("alt-name").textContent = "No other provider is set up";
  }

  renderFilters();
  setPanel("all");
  refreshLists();
  applySettings();
  applyMarkerFilter();
  map.on("zoomend", updateLabelZoom);

  // Sidebar tabs and clear buttons
  document.querySelectorAll(".list-tabs button").forEach(function (btn) {
    btn.addEventListener("click", function () { setPanel(btn.dataset.panel); });
  });
  document.getElementById("clear-trip").addEventListener("click", clearTrip);
  document.getElementById("clear-recent").addEventListener("click", clearRecent);

  // Destination panel buttons
  favBtn.addEventListener("click", function () { if (selectedId) toggleFavorite(selectedId); });
  tripBtn.addEventListener("click", function () { if (selectedId) toggleTrip(selectedId); });
  document.getElementById("copy-info").addEventListener("click", function () {
    if (selectedId) copyText(getInfoText(findDestination(selectedId)), "Destination info copied");
  });
  document.getElementById("copy-coords").addEventListener("click", function () {
    if (selectedId) copyText(getCoordsText(findDestination(selectedId)), "Coordinates copied");
  });
  document.getElementById("share-btn").addEventListener("click", function () {
    if (selectedId) sharePlace(findDestination(selectedId));
  });

  // Gallery and large photo viewer
  document.getElementById("gal-prev").addEventListener("click", function () { stepGallery(-1); });
  document.getElementById("gal-next").addEventListener("click", function () { stepGallery(1); });
  document.getElementById("gal-zoom").addEventListener("click", openLightbox);
  photoEl.addEventListener("click", openLightbox);
  document.getElementById("lb-close").addEventListener("click", closeLightbox);
  document.getElementById("lb-prev").addEventListener("click", function () { stepGallery(-1); });
  document.getElementById("lb-next").addEventListener("click", function () { stepGallery(1); });
  lightbox.addEventListener("click", function (e) {
    if (e.target === lightbox) closeLightbox();
  });

  // Collapsible sidebar
  document.getElementById("sidebar-toggle").addEventListener("click", function () {
    setSidebarHidden(!appEl.classList.contains("sidebar-hidden"));
  });
  // Keep the map correct while the panel slides
  if ("ResizeObserver" in window) {
    new ResizeObserver(function () { map.invalidateSize({ animate: false }); })
      .observe(document.getElementById("map"));
  }

  // Settings menu
  settingsBtn.addEventListener("click", function () {
    const open = settingsMenu.hidden;
    closeLayersMenu();
    settingsMenu.hidden = !open;
    settingsBtn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  document.getElementById("set-labels").addEventListener("change", function (e) {
    settings.labels = e.target.checked;
    applySettings();
  });
  document.getElementById("set-markers").addEventListener("change", function (e) {
    settings.markers = e.target.checked;
    applySettings();
  });
  altInput.addEventListener("change", function (e) { setAltStyle(e.target.checked); });
  document.getElementById("set-reset").addEventListener("click", resetSettings);
  // Choosing Street / Satellite / Terrain from the Layers menu turns the alternate style off
  document.querySelectorAll(".layer-options button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      settings.alt = false;
      altInput.checked = false;
    });
  });

  // Close pop-ups and the viewer
  document.addEventListener("click", function (e) {
    if (!e.target.closest("#settings-menu") && !e.target.closest("#settings-btn")) closeSettingsMenu();
  });
  document.addEventListener("keydown", function (e) {
    if (!lightbox.hidden) {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") stepGallery(-1);
      else if (e.key === "ArrowRight") stepGallery(1);
    } else if (e.key === "Escape") {
      closeSettingsMenu();
    }
  });
}

// ---------- Start ----------
initializeMap();
addMarkers();
renderList();
setupEvents();
setupExtras();   // Revision 03

// Open a place directly from a link such as map.html#chocolate-hills
const startId = location.hash.slice(1);
if (findDestination(startId)) selectDestination(startId);