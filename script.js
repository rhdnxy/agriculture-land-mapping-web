// State Koordinat
let coords = [];
const pointMarkersLayer = L.layerGroup();
const analysisLayer = L.layerGroup();
let notificationTimer = null;

// DOM
const appShell = document.getElementById("app-shell");
const latInput = document.getElementById("lat-input");
const lonInput = document.getElementById("lon-input");
const btnAdd = document.getElementById("btn-add");
const btnGenerate = document.getElementById("btn-generate");
const btnReset = document.getElementById("btn-reset");
const btnSample = document.getElementById("btn-sample");
const btnDownloadCsv = document.getElementById("btn-download-csv");
const coordListEl = document.getElementById("coord-list");
const pointCountEl = document.getElementById("point-count");
const mobilePointBadge = document.getElementById("mobile-point-badge");
const notificationEl = document.getElementById("notification");
const dropZone = document.getElementById("drop-zone");
const csvFileInput = document.getElementById("csv-file-input");
const cursorCoordsEl = document.getElementById("cursor-coords");
const tabControlsBtn = document.getElementById("tab-controls");
const tabMapBtn = document.getElementById("tab-map");

// Ringkasan Hasil
const resultCard = document.getElementById("result-card");
const resultTime = document.getElementById("result-time");
const resArea = document.getElementById("res-area");
const resTemp = document.getElementById("res-temp");
const resHumidity = document.getElementById("res-humidity");
const resSoil = document.getElementById("res-soil");
const resLight = document.getElementById("res-light");

const esriSatelit = L.tileLayer(
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  {
    attribution: "Esri World Imagery",
    maxZoom: 20,
  }
);

const osmLayer = L.tileLayer(
  "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  {
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 19,
  }
);

const map = L.map("map", {
  center: [-7.7568, 110.3912],
  zoom: 16,
  layers: [esriSatelit],
});

L.control
  .layers(
    {
      "Satelit (Esri)": esriSatelit,
      "OpenStreetMap": osmLayer,
    },
    null,
    { position: "topright" }
  )
  .addTo(map);

pointMarkersLayer.addTo(map);
analysisLayer.addTo(map);

// Navigasi Tab Mobile
function isMobileView() {
  return window.innerWidth <= 860;
}

function setMobileView(view) {
  if (view === "map") {
    appShell.classList.add("mobile-view-map");
    tabMapBtn.classList.add("active");
    tabControlsBtn.classList.remove("active");
    setTimeout(() => {
      map.invalidateSize();
    }, 100);
  } else {
    appShell.classList.remove("mobile-view-map");
    tabControlsBtn.classList.add("active");
    tabMapBtn.classList.remove("active");
  }
}

tabControlsBtn.addEventListener("click", () => setMobileView("controls"));
tabMapBtn.addEventListener("click", () => setMobileView("map"));

window.addEventListener("resize", () => {
  map.invalidateSize();
});

// Utility
function showNotification(message, type = "success") {
  notificationEl.textContent = message;
  notificationEl.className = `notification ${type}`;
  clearTimeout(notificationTimer);
  notificationTimer = setTimeout(() => {
    notificationEl.classList.add("hidden");
  }, 4500);
}

// Modulo kompatibel Python
function pyMod(a, n) {
  return ((a % n) + n) % n;
}

// Perhitungan luas & centroid poligon
function computePolygonGeometry(points) {
  let signedArea = 0;
  let cx = 0;
  let cy = 0;
  const n = points.length;

  for (let i = 0; i < n; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[(i + 1) % n];
    const cross = x0 * y1 - x1 * y0;
    signedArea += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }

  signedArea *= 0.5;
  const area = Math.abs(signedArea);

  let centroidX;
  let centroidY;
  if (Math.abs(signedArea) < 1e-12) {
    centroidX = points.reduce((sum, p) => sum + p[0], 0) / n;
    centroidY = points.reduce((sum, p) => sum + p[1], 0) / n;
  } else {
    centroidX = cx / (6 * signedArea);
    centroidY = cy / (6 * signedArea);
  }

  return { area, centroidX, centroidY };
}

// Logika analisis lahan
function getAnalysisLogic(points) {
  const { area, centroidX, centroidY } = computePolygonGeometry(points);
  const areaM2 = area * 111320 ** 2;

  const temp = 24 + pyMod(centroidY, 6);
  const hum = 60 + pyMod(centroidX, 25);
  const light = 800 + pyMod(centroidY, 150);

  const structList = [
    "Lempung Berpasir",
    "Tanah Aluvial",
    "Tanah Gambut",
    "Tanah Liat",
  ];
  const structIndex = pyMod(Math.trunc(centroidX * 100), structList.length);
  const soil = structList[structIndex];

  return {
    area: Number(areaM2.toFixed(2)),
    temp: Number(temp.toFixed(1)),
    humidity: Number(hum.toFixed(1)),
    soil,
    light: Math.round(light),
  };
}

// Render Daftar Koordinat
function renderCoordinates() {
  pointCountEl.textContent = coords.length;
  mobilePointBadge.textContent = coords.length;
  pointMarkersLayer.clearLayers();

  if (coords.length === 0) {
    coordListEl.innerHTML =
      '<li class="empty-state">Belum ada titik koordinat.</li>';
    return;
  }

  coordListEl.innerHTML = "";
  coords.forEach(([lat, lon], index) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <div class="coord-item-left">
        <span class="point-index">${index + 1}</span>
        <span class="coord-text">${lat}, ${lon}</span>
      </div>
      <button type="button" class="btn-remove" title="Hapus titik" data-index="${index}" aria-label="Hapus titik ${index + 1}">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    `;
    coordListEl.appendChild(li);

    L.circleMarker([lat, lon], {
      radius: 6,
      color: "#ffffff",
      weight: 2,
      fillColor: "#22c55e",
      fillOpacity: 1,
    })
      .bindTooltip(`Titik ${index + 1}`, { direction: "top" })
      .addTo(pointMarkersLayer);
  });
}

function addCoordinate(lat, lon) {
  if (
    Number.isNaN(lat) ||
    Number.isNaN(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    showNotification(
      "Input harus berupa koordinat valid (Lat: -90..90, Lon: -180..180).",
      "error"
    );
    return false;
  }

  coords.push([lat, lon]);
  renderCoordinates();
  return true;
}

// Generate Output
function generateReport() {
  if (coords.length < 3) {
    showNotification("Masukkan minimal 3 titik koordinat!", "warning");
    return;
  }

  analysisLayer.clearLayers();

  const data = getAnalysisLogic(coords);
  const nowStr = new Date().toLocaleTimeString("id-ID", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  // Poligon Lahan
  const polygon = L.polygon(coords, {
    color: "#ADFF2F",
    weight: 2,
    fill: true,
    fillColor: "#228B22",
    fillOpacity: 0.5,
  })
    .bindPopup(`Area Terdeteksi: <b>${data.area.toLocaleString("id-ID")} m²</b>`)
    .addTo(analysisLayer);

  // Popup
  const htmlPopup = `
    <div class="alma-popup">
      <h3>Analisis Lahan</h3>
      <table>
        <tr><td><b>Luas Lahan</b></td><td>: ${data.area} m²</td></tr>
        <tr><td><b>Suhu Udara</b></td><td>: ${data.temp} °C</td></tr>
        <tr><td><b>Kelembaban</b></td><td>: ${data.humidity} %</td></tr>
        <tr><td><b>Struktur Tanah</b></td><td>: ${data.soil}</td></tr>
        <tr><td><b>Intensitas Cahaya</b></td><td>: ${data.light} Lux</td></tr>
      </table>
      <p class="popup-time">Data diproses pada : ${nowStr}</p>
    </div>
  `;

  const leafIcon = L.divIcon({
    className: "",
    html: `
      <div class="leaf-pin">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
          <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
        </svg>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32],
  });

  const marker = L.marker(coords[0], { icon: leafIcon })
    .bindPopup(htmlPopup, { maxWidth: 280 })
    .addTo(analysisLayer);

  resArea.textContent = `${data.area.toLocaleString("id-ID")} m²`;
  resTemp.textContent = `${data.temp} °C`;
  resHumidity.textContent = `${data.humidity} %`;
  resSoil.textContent = data.soil;
  resLight.textContent = `${data.light} Lux`;
  resultTime.textContent = nowStr;
  resultCard.classList.remove("hidden");

  showNotification("Visualisasi berhasil ditampilkan!", "success");

  if (isMobileView()) {
    setMobileView("map");
    setTimeout(() => {
      map.invalidateSize();
      map.fitBounds(polygon.getBounds(), { padding: [45, 45], maxZoom: 18 });
      marker.openPopup();
    }, 150);
  } else {
    map.fitBounds(polygon.getBounds(), { padding: [55, 55], maxZoom: 18 });
    marker.openPopup();
  }
}

function resetAll() {
  coords = [];
  pointMarkersLayer.clearLayers();
  analysisLayer.clearLayers();
  renderCoordinates();
  resultCard.classList.add("hidden");
  latInput.value = "";
  lonInput.value = "";
  csvFileInput.value = "";
  showNotification("Semua data koordinat telah direset.", "warning");
}

// Parser CSV
function parseCsvText(text) {
  const lines = text.split(/\r?\n/);
  const parsed = [];

  lines.forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line) return;

    const parts = line
      .split(/[,;\t]+/)
      .map((cell) => cell.replace(/^["']|["']$/g, "").trim());

    if (parts.length < 2) return;

    const lat = parseFloat(parts[0]);
    const lon = parseFloat(parts[1]);

    if (
      !Number.isNaN(lat) &&
      !Number.isNaN(lon) &&
      lat >= -90 &&
      lat <= 90 &&
      lon >= -180 &&
      lon <= 180
    ) {
      parsed.push([lat, lon]);
    }
  });

  return parsed;
}

function handleCsvFile(file) {
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const parsed = parseCsvText(e.target.result);

    if (parsed.length === 0) {
      showNotification("Tidak ditemukan koordinat valid di dalam file CSV.", "error");
      return;
    }

    const mode = document.querySelector('input[name="csvMode"]:checked').value;
    coords = mode === "replace" ? [...parsed] : [...coords, ...parsed];
    renderCoordinates();

    if (coords.length >= 3) {
      generateReport();
      showNotification(
        `Berhasil memuat ${parsed.length} titik dari CSV dan menampilkan analisis.`,
        "success"
      );
    } else {
      showNotification(
        `Berhasil memuat ${parsed.length} titik. Tambahkan minimal 3 titik untuk analisis.`,
        "warning"
      );
    }
  };

  reader.onerror = () => showNotification("Gagal membaca file CSV.", "error");
  reader.readAsText(file);
}

function downloadSampleCsv() {
  const csvContent = [
    "latitude,longitude",
    "-8.116730,112.166634",
    "-8.116799,112.166864",
    "-8.116933,112.166827",
    "-8.116862,112.166583",
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "contoh_koordinat_lahan.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// --- Event Listeners ---
btnAdd.addEventListener("click", () => {
  const lat = parseFloat(latInput.value);
  const lon = parseFloat(lonInput.value);

  if (addCoordinate(lat, lon)) {
    latInput.value = "";
    lonInput.value = "";
    latInput.focus();
  }
});

lonInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") btnAdd.click();
});

coordListEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".btn-remove");
  if (!btn) return;

  const idx = Number(btn.dataset.index);
  coords.splice(idx, 1);
  renderCoordinates();

  if (coords.length < 3) {
    analysisLayer.clearLayers();
    resultCard.classList.add("hidden");
  }
});

btnGenerate.addEventListener("click", generateReport);
btnReset.addEventListener("click", resetAll);

btnSample.addEventListener("click", () => {
  coords = [
    [-8.116730,112.166634],
    [-8.116799,112.166864],
    [-8.116933,112.166827],
    [-8.116862,112.166583],
  ];
  renderCoordinates();
  generateReport();
});

btnDownloadCsv.addEventListener("click", downloadSampleCsv);

map.on("click", (e) => {
  const lat = Number(e.latlng.lat.toFixed(6));
  const lon = Number(e.latlng.lng.toFixed(6));
  addCoordinate(lat, lon);
});

map.on("mousemove", (e) => {
  cursorCoordsEl.textContent = `${e.latlng.lat.toFixed(6)}, ${e.latlng.lng.toFixed(6)}`;
});

// Upload & Drag-and-Drop CSV
dropZone.addEventListener("click", () => csvFileInput.click());

csvFileInput.addEventListener("change", (e) => {
  handleCsvFile(e.target.files[0]);
  csvFileInput.value = "";
});

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("drag-over");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("drag-over");
});

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("drag-over");
  handleCsvFile(e.dataTransfer.files[0]);
});