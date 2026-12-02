# BloomStack M3 UI and Motion System

## Tujuan desain

BloomStack harus terasa seperti ruang belajar yang jelas, ramah, dan terarah: pembelajar pemula tidak kewalahan, sementara pengguna berpengalaman dapat langsung menuju referensi atau playground. Material You / Material 3 dipakai sebagai sistem, bukan sekadar gaya kartu membulat.

## Fondasi Material You

### Token, bukan nilai visual lepas

Semua warna, radius, tipografi, elevation, dan state layer harus berasal dari token M3. Material Web memetakan token komponen ke token sistem CSS (`--md-sys-*`); token dapat dicakup melalui selector CSS. Lihat dokumentasi resmi: https://material-web.dev/theming/material-theming/ dan https://github.com/material-components/material-web/blob/main/docs/theming/color.md.

Gunakan satu *source color* merek `#356A45` (Bloom green) untuk menghasilkan skema warna terang dan gelap melalui `@material/material-color-utilities` (`argbFromHex`, `Hct`, `SchemeTonalSpot`, `MaterialDynamicColors`, `hexFromArgb` — mengikuti pola `catalog/src/utils/material-color-helpers.ts` pada `material-components/material-web`). Warna yang dipakai komponen adalah peran semantik, bukan hex yang diulang:

| Kebutuhan | Token M3 |
|---|---|
| CTA utama, indikator progres | `--md-sys-color-primary` / `--md-sys-color-on-primary` |
| Penekanan pendukung, filter aktif | `--md-sys-color-secondary-container` / `--md-sys-color-on-secondary-container` |
| Momen eksplorasi atau praktik | `--md-sys-color-tertiary-container` / `--md-sys-color-on-tertiary-container` |
| Latar halaman | `--md-sys-color-background` / `--md-sys-color-on-background` |
| Artikel, navigation drawer, panel playground | keluarga `--md-sys-color-surface-container-*` & `--md-sys-color-on-surface` |
| Batas yang tidak dominan | `--md-sys-color-outline-variant` / `--md-sys-color-outline` |
| Kesalahan validasi dan eksekusi | `--md-sys-color-error` / `--md-sys-color-on-error` |
| Snackbar / tooltip terbalik | `--md-sys-color-inverse-surface` / `--md-sys-color-inverse-on-surface` |

Setiap token konten memakai pasangan `on-*` yang sesuai untuk menjaga kontras. Skema light dan dark dibuat dari sumber warna yang sama, lalu diuji kontrasnya (termasuk `prefers-color-scheme` dan preferensi tersimpan). Referensi: https://material-web.dev/theming/color/.

### Tipografi, bentuk, dan elevation

- **Font:** `Roboto Flex` (`--md-ref-typeface-brand` dan `--md-ref-typeface-plain`) untuk UI dan isi artikel; `Roboto Mono` hanya untuk kode. Keduanya dibundel secara lokal (`@fontsource-variable/roboto-flex` dan `@fontsource/roboto-mono`) atau melalui `next/font` dengan `font-display: swap`.
- **Type scale:** ikuti konvensi `.md-typescale-*` dan `--md-sys-typescale-*` (`@material/web/typography/md-typescale-styles.js`): gunakan `display-small` hanya untuk hero, `headline-medium` untuk judul halaman, `title-large` untuk bagian, `body-large` untuk artikel, dan `label-large` untuk tindakan.
- **Bentuk:** pertahankan token shape M3 (`--md-sys-shape-corner-small`, `medium`, `large`, `extra-large`, `full`). Jangan menerapkan radius seragam pada semua elemen.
- **Elevation:** utamakan perubahan warna `surface-container-*`. Shadow (`md-elevation`) hanya untuk elemen yang memang terangkat, misalnya modal, kartu interaktif, atau floating action button.

### Aset Visual & Ikonografi (Repositori Resmi `material-components`)

Semua ikon, logo mark, favicon, dan ilustrasi awal bersumber dari ekosistem resmi Material di GitHub (`https://github.com/material-components` dan `https://github.com/material-components/material-web`, lisensi Apache-2.0):

1. **Ikon UI (`<md-icon>`):**
   - Gunakan `@material/web/icon/icon.js` dengan **Material Symbols Outlined** (`material-symbols`) sesuai panduan `docs/components/icon.md` pada `material-components/material-web`.
   - Ikon kustom atau merek dirender sebagai inline `<svg>` di dalam `<md-icon>` menggunakan `fill="currentColor"` agar otomatis mengikuti token `on-*`.
2. **Logo, Favicon & Ilustrasi Katalog (Lokal di `public/assets/material/`):**
   - **Favicon & Brand Mark:** diadaptasi dari `catalog/site/images/favicon.svg` dan `catalog/src/svg/material-design-logo.ts` di `material-components/material-web`, disesuaikan dengan token warna BloomStack (`#356A45` / `--md-sys-color-primary`).
   - **Ilustrasi Teknologi, Kartu, & Empty State:** menggunakan aset SVG berlisensi Apache-2.0 dari `material-components/material-components-web-catalog` (`src/images/` seperti `ic_code_24px.svg`, `ic_theme_24px.svg`, `ic_component_24px_white.svg`, `cards_180px.svg`, `layout_grid_180px.svg`, `fonts_180px.svg`, `tabs_180px.svg`, `list_180px.svg`) yang disalin lokal ke `public/assets/material/`.
   - Cantumkan atribusi Google LLC / Apache-2.0 pada file `NOTICE` di root repositori; jangan mengambil aset dari sumber tanpa lisensi yang jelas.

## Tata letak dan responsivitas

| Area | Ponsel (< 600px) | Tablet (600px–1024px) | Desktop (> 1024px) |
|---|---|---|---|
| Navigasi utama | top app bar + bottom navigation bar | top app bar + navigation rail | top app bar + navigation rail atau drawer permanen |
| Dokumentasi | daftar isi dan sidebar menjadi modal drawer/sheet | satu sidebar yang dapat ditutup | sidebar materi + artikel + daftar isi |
| Playground | editor dan preview bertumpuk (tab/toggle) | split yang dapat diubah | editor, preview, dan console berdampingan |
| Admin | daftar → detail per layar | dua panel bila ruang cukup | navigation drawer + halaman data padat |

Gunakan container artikel dengan panjang baris nyaman (sekitar 65–75 karakter). Konten tidak boleh terkunci di tengah secara berlebihan: navigasi dan kode selaras kiri; hero dapat memakai komposisi asimetris yang tetap tenang.

## Peta komponen (`@material/web` v2.5)

`@material/web` tidak mengekspor komponen stabil untuk app bar, navigation rail/drawer, atau snackbar (sebagian hanya berada di `labs/` dan repositori berada pada mode pemeliharaan). Oleh karena itu, peta komponen mengikuti kenyataan paket resmi `@material/web`:

| Kebutuhan BloomStack | Implementasi M3 di `components/m3/` | Catatan penggunaan |
|---|---|---|
| Navigasi global (Top App Bar, Rail, Drawer, Bottom Bar) | Pola resmi `catalog/src/components/top-app-bar.ts` & `nav-drawer.ts` memakai `<header>`/`<nav>`/`<aside>` semantik + token `--md-sys-*` bersama `md-list`, `md-list-item`, `md-icon-button`, `md-ripple`, `md-focus-ring`, `md-divider` | Pilih satu pola navigasi per breakpoint, jangan tampilkan semua sekaligus. |
| Pencarian | `md-outlined-text-field`, `md-menu`, `md-menu-item`, `md-icon-button` | Hasil cepat adalah daftar (`md-list` / `md-menu`), bukan pop-up dekoratif. |
| CTA & Aksi | `md-filled-button`, `md-filled-tonal-button`, `md-outlined-button`, `md-text-button`, `md-elevated-button`, `md-fab` | `filled` hanya untuk tindakan utama pada satu konteks. |
| Topik, Tab & Filter | `md-chip-set`, `md-filter-chip`, `md-assist-chip`, `md-suggestion-chip`, `md-tabs`, `md-primary-tab`, `md-secondary-tab` | Filter aktif harus terbaca tanpa hanya mengandalkan warna. |
| Kartu teknologi / learning path | Adapter `M3Card` (`@material/web/labs/card/{elevated,filled,outlined}-card.js` atau surface container `--md-sys-color-surface-container-*` + `md-elevation` + `md-ripple` + `md-focus-ring`) | Kartu mengelompokkan informasi, bukan membungkus setiap potongan teks; diisolasi di `components/m3/`. |
| Form dan admin | `md-outlined-text-field`, `md-outlined-select`, `md-select-option`, `md-checkbox`, `md-switch`, `md-radio`, `md-slider` | Label tetap terlihat; validasi disampaikan di dekat field (`supporting-text` / `error-text`). |
| Konfirmasi krusial | `md-dialog` | Fokus dikunci dan kembali ke pemicu saat ditutup. |
| Status kecil & progress | `md-linear-progress`, `md-circular-progress`, dan `M3Snackbar` internal (`--md-sys-color-inverse-surface`, `aria-live="polite"`, `md-text-button`) | Pesan sukses singkat; kesalahan menjelaskan tindakan perbaikan. |

### Batas Adapter React 19 + Next.js App Router

Komponen Material Web adalah Web Components berbasis Lit yang menyentuh `HTMLElement` dan `customElements`. Semua adapter di `components/m3/` wajib:
- Menjadi **Client Components (`'use client'`)** dan mendaftarkan modul `@material/web/...` hanya di browser (melalui dynamic `import()` di `useEffect` / modul client-only, **bukan** top-level import di Server Component).
- Merender fallback HTML semantik yang stabil saat SSR/sebelum custom element terdefinisi (serta aturan `:not(:defined)` agar bebas *layout shift* / FOUC).
- Memanfaatkan dukungan custom element bawaan **React 19** untuk properti/event serta mengekspor tipe TypeScript yang rapi untuk halaman pemanggil.
- Tidak mengganti anatomi visual Material Web dengan class Tailwind lokal yang menyalahi token M3.

## Halaman prioritas

1. **Home:** pencarian sebagai fokus, teknologi awal HTML/CSS/JavaScript, jalur belajar, dan konten baru.
2. **Lesson:** breadcrumb, sidebar kurikulum, artikel, kode dengan copy/run, serta previous/next.
3. **Standalone playground:** ruang kerja yang tidak bising, dengan editor, preview sandbox, dan console yang jelas.
4. **Learning path:** urutan modul, prasyarat, estimasi waktu, serta indikator selesai (P1 jika terkait akun).
5. **Admin:** tugas editorial dahulu—draft, terjemahan, review, publikasi—bukan dashboard metrik dekoratif.

## Sistem motion interaktif

Motion hanya boleh menjelaskan sebab-akibat, perubahan keadaan, atau posisi. Tidak ada animasi halaman berulang yang mengalihkan perhatian dari belajar.

| Interaksi | Tujuan | Implementasi | Durasi / kurva |
|---|---|---|---|
| Tekan tombol, chip, ikon | feedback | state layer / `md-ripple` Material Web, CSS transition eksplisit | 100–160 ms, `ease` |
| Menu, autocomplete, tooltip | memperjelas asal dan tujuan | opacity + transform dari pemicu | 150–200 ms, `cubic-bezier(0.23, 1, 0.32, 1)` |
| Dialog, bottom sheet, drawer | konsistensi spasial | opacity + `translate`, jalur masuk/keluar simetris | 250 ms, `cubic-bezier(0.23, 1, 0.32, 1)` |
| Menjalankan playground | indikasi keadaan | `md-linear-progress` dan pertukaran output; tidak menggeser editor | instan untuk hasil, progress bila >300 ms |
| Menyelesaikan modul (P1) | delight yang jarang | opacity + scale 0.96 → 1, sekali per penyelesaian | 220 ms, strong ease-out |

Aturan wajib:

- Animasikan hanya `transform` dan `opacity`; jangan gunakan `transition: all` atau menganimasikan layout.
- Aksi keyboard dan tindakan sangat sering berubah seketika—tanpa animasi pembuka/penutup.
- Hover hanya aktif pada `@media (hover: hover) and (pointer: fine)`.
- `prefers-reduced-motion: reduce` mengganti perpindahan posisi dengan fade ringan dan mematikan gerak dekoratif.
- Jangan gunakan carousel otomatis, parallax, atau bounce pada konten teknis.

## Aksesibilitas, bilingual UI, dan kualitas

- **Seluruh UI chrome bilingual (`en`/`id`):** navigasi, pencarian, filter, kontrol playground, pesan loading/empty/error, dan halaman admin wajib mengambil string dari kamus i18n, serta diuji untuk teks bahasa Indonesia yang lebih panjang.
- Semua aksi dapat dijangkau keyboard dan memiliki focus ring kontras (`md-focus-ring` / `:focus-visible`).
- Gunakan HTML semantik, heading berurutan, label form nyata, *skip to main content*, dan nama aksesibel untuk tombol ikon.
- Jangan menjadikan warna satu-satunya penanda status; sertakan teks, ikon, atau bentuk.
- Uji light/dark, zoom 200%, ukuran layar kecil, error state, loading, dan empty state.
