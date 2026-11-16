# Caraulun–Suai Landscape Explorer

Geospatial Intelligence and 3D Landscape Information System untuk wilayah Caraulun–Suai, Timor-Leste.
Aplikasi WebGIS map-first dengan pola navigasi terinspirasi BHUMI ATR/BPN dan identitas visual *dark futuristic*.

**Status:** v0.1.0. Tahap 1 (adaptasi source Ainaro) dan Tahap 2 (redesign antarmuka) selesai. Pipeline Tahap 3 (GeoJSON/PMTiles/raster) sudah siap pakai dan menunggu data.

## Menjalankan

```bash
npm install
cp .env.example .env.local      # isi NEXT_PUBLIC_R2_BASE_URL bila data sudah di R2
npm run dev                     # http://localhost:3000
npm run build && npm start      # build produksi
npm run typecheck
```

Font dipasang lokal (`@fontsource`), jadi build tidak membutuhkan akses ke Google Fonts.

## Stack

Next.js 16 · React 19 · TypeScript · MapLibre GL JS 5 · PMTiles · Zustand 5 · TanStack Query 5 · Turf 7 · Tailwind CSS 4 · Radix UI (komponen gaya shadcn/ui) · Lucide · proj4.

deck.gl, Three.js, dan CesiumJS belum dipasang. Ketiganya ditambahkan pada Tahap 4, saat data terrain dan bangunan sudah tersedia.

## Prinsip data: aktivasi lewat katalog

`src/lib/catalog.ts` adalah satu-satunya sumber kebenaran tentang dataset. Setiap dataset punya `status`:

| Status | Perilaku |
|---|---|
| `pending` | Muncul di katalog dan panel layer sebagai **Belum tersedia**. Tidak dirender. |
| `processing` | Sama seperti `pending`, dengan label **Sedang diproses**. |
| `available` | Dirender di peta (dengan syarat `NEXT_PUBLIC_R2_BASE_URL` sudah diisi). |

Langkah mengaktifkan data baru:
1. Proses data, lalu unggah ke R2 sesuai `target` dataset.
2. Ubah `status` menjadi `"available"` dan isi `metadata` (owner, tanggal, CRS, resolusi, metode, kualitas) dari dokumen sumber.
3. Bila perlu, sesuaikan `paint`/`titleField` layer di `src/lib/layers.ts`.

Dengan cara ini aplikasi tidak pernah menampilkan data simulasi sebagai data faktual (§13 butir 6), dan setiap layer bisa ditelusuri ke metadatanya (§13 butir 12).

## Konfigurasi wilayah

Semua nilai wilayah ada di `src/lib/config.ts` → `REGION` (extent, center, CRS).

> ⚠️ **Asumsi yang harus dikonfirmasi.** Extent awal adalah koridor dari Suai (Cova Lima, ±125,26° BT) sampai muara Sungai Caraulun di Betano (Manufahi, ±125,70° BT). Kedua lokasi berjarak sekitar 45–50 km. Ganti nilai ini dengan bbox AOI resmi, dan ganti juga `TERRAINS.project.bounds` di `src/lib/basemaps.ts` dengan bbox aktual DTM.
>
> CRS diasumsikan EPSG:32751 (UTM 51S) karena seluruh koridor berada di 120–126° BT. Verifikasi dengan metadata data sumber.

## Pemetaan dari source Ainaro

| Ainaro (`web_timorleste`) | Caraulun–Suai | Catatan |
|---|---|---|
| `lib/geotools/measure.ts` | `lib/spatial/measure.ts` | Dipakai ulang. Elevasi kini dibagi exaggeration; nilai 0 dari tile kosong tidak ditampilkan. Popup bertema gelap. |
| `lib/geotools/geo.js` | `lib/spatial/geo.ts` | Dipindah ke TypeScript. CRS dibaca dari `REGION`. Ditambah parser koordinat untuk pencarian. |
| `lib/reproject.ts` | `lib/spatial/reproject.ts` | CRS dibaca dari `REGION`. |
| `components/ProfilePanel.tsx` | `components/terrain/ElevationProfile.tsx` | Dipakai ulang; catatan sumber elevasi dibuat generik. |
| `lib/geotools/identifyTool.ts` | `components/layout/ContextPanel.tsx` | Popup diganti panel kontekstual (§2.4 E). Aturan judul dan field tersembunyi dipertahankan. |
| `lib/config.ts` (skema `LayerDef`) | `lib/layers.ts` + `lib/catalog.ts` | Pola "UI dibentuk dari konfigurasi" dipertahankan. Isi layer Ainaro (irigasi Lomea/Raibere/Oebaba, dll.) tidak dibawa. |
| `lib/store.ts` | `stores/{map,layer,interface}Store.ts` | Dipecah sesuai §11. Ditambah mode 2D/3D, seleksi, dan preferensi. |
| `lib/i18n.tsx` | `lib/i18n.ts` + `lib/dictionaries.json` | ID/EN/PT. Kunci pengukuran dan profil dibawa dari Ainaro. Bahasa disimpan di Zustand (berganti tanpa reload). |
| `components/MapTools.jsx`, `components/Identify.ts` | — | Tidak dibawa: kode mati (import ke file yang tidak ada; duplikat). |

Temuan dari Ainaro yang dipertahankan: `minzoom/maxzoom/bounds` raster-dem diteruskan langsung ke source, encoding Terrarium dengan nodata transparan, dan Worker R2 mengembalikan 204 untuk tile kosong.

## Struktur

```
src/
  app/            layout, page (map-first), providers, globals.css (token tema Tailwind 4)
  components/
    layout/       TopBar, NavigationDrawer, ModulePanel, ContextPanel, Loader, Logo
    map/          MapCanvas, MapControls, BasemapSelector, LayerManager, StatusBar
    terrain/      TerrainPanel, ElevationProfile
    analysis/     Measurement
    intelligence/ DataCatalog, MetadataExplorer, SpatialAssistant (kerangka, belum aktif)
    modules/      modul Landscape/Tools/System lainnya
    ui/           primitif gaya shadcn (Radix): tooltip, slider, switch, status badge, section
  lib/            config, catalog, basemaps, layers, map (style/terrain), navigation, i18n, spatial/
  stores/         mapStore, layerStore, interfaceStore
  hooks/          useMap, useLayers
  types/          layer
python/ shaders/ data/   disiapkan untuk Tahap 4 (pipeline DEM, hillshade, slope/aspect, GLSL)
```

## Tahap berikutnya

- **Tahap 3:** AOI, batas administrasi, sungai, dan jalan Caraulun–Suai ke R2 (GeoJSON kecil, PMTiles untuk data besar).
- **Tahap 4:** DTM (Terrarium), orthophoto (WebP), hillshade/slope/aspect/kontur via Python, bangunan LoD1/LoD2 (deck.gl/Three.js sesuai ketersediaan geometri).
- **Tahap 5:** digitasi (simpan lokal), analisis spasial Turf (buffer/intersect/union/difference), hidrologi.
- **Tahap 6:** AI Spatial Assistant melalui backend/API, dengan konteks dibatasi ke katalog.
