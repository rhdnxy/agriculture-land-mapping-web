# ALMA TOOL — Agriculture Land Mapping

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Leaflet](https://img.shields.io/badge/Leaflet-199900?style=for-the-badge&logo=leaflet&logoColor=white)

**ALMA TOOL (Agriculture Land Mapping)** adalah aplikasi pemetaan lahan pertanian berbasis web (GIS Web) yang interaktif dan responsif. Aplikasi ini memungkinkan pengguna memetakan poligon area lahan dari titik koordinat geografis serta menghitung estimasi luas area dan parameter agroklimat secara langsung di browser tanpa memerlukan backend server.

---

## Preview

![Tampilan Aplikasi ALMA TOOL](assets/almatoolpict.JPG)

---

## Fitur Utama

- **Peta Interaktif Multi-Layer**: Mendukung tampilan citra satelit (**Esri World Imagery**) dan peta jalan (**OpenStreetMap**) menggunakan Leaflet.js.
- **3 Metode Input Koordinat**:
  - Input manual nilai *Latitude* dan *Longitude*.
  - Klik/ketuk langsung pada titik lokasi di peta.
  - Import massal melalui file `.csv` atau `.txt` (*drag & drop* atau pilih file) dengan mode **Timpa Data** atau **Tambah Data**.
- **Analisis Lahan Otomatis**:
  - Perhitungan luas poligon lahan dalam satuan meter persegi ($\text{m}^2$) dan titik pusat (*centroid*).
  - Estimasi parameter lingkungan: Suhu Udara ($^\circ\text{C}$), Kelembaban ($\%$), Struktur Tanah, dan Intensitas Cahaya ($\text{Lux}$).
- **Desain Responsif (Desktop & Mobile)**: Dilengkapi navigasi tab khusus layar mobile untuk berpindah antara panel kontrol dan tampilan peta secara mulus.
- **Template Data Bawaan**: Tersedia fitur *Muat Contoh* instan dan unduh file contoh CSV (`contoh_koordinat_lahan.csv`).

---

## Struktur Proyek
```text
agriculture-land-mapping/
├── assets/
│   └── almatoolpict.JPG            # Screenshot antarmuka aplikasi
├── sample/
│   └── contoh_koordinat_lahan.csv  # Contoh dataset koordinat untuk pengujian
├── index.html                      # Struktur utama antarmuka web
├── style.css                       # Styling responsif & tema antarmuka
├── script.js                       # Logika peta Leaflet, kalkulasi poligon, & parser CSV
└── README.md                       # Dokumentasi proyek
```

---

<p align="center">
  <a href="https://github.com/rhdnxy">
    <img src="https://img.shields.io/badge/build%20by-rhdnxy2026-blue?style=flat-square&logo=github" alt="Build by rhdnxy2026">
  </a>
</p>
