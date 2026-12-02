# Agent Delivery Guide — BloomStack

## Prinsip kerja

1. Mulai dari [Implementation Plan](../tasks/plan.md) dan ambil satu task yang belum selesai dari [Task Backlog](../tasks/todo.md).
2. Jangan mengubah scope P0/P1 tanpa mencatat keputusan di plan dan meminta persetujuan pemilik produk bila dampaknya material.
3. Kerjakan satu vertical slice sampai lolos verifikasi sebelum berpindah ke slice berikutnya.
4. Jangan mengganti `@material/web` dengan UI kit lain, jangan menyalin gaya M3 secara manual bila komponen atau token resmi sudah ada.
5. Berikan hasil yang dapat diuji: perubahan, test yang dijalankan, dan keterbatasan yang masih ada.

## Aturan implementasi UI & aset

- Pakai adapter dari `components/m3/`, bukan mengimpor komponen `@material/web` secara acak di setiap halaman.
- Semua adapter `@material/web` adalah Client Components (`'use client'`) yang mendaftarkan custom elements secara aman di browser (tidak top-level import di Server Components) dan menyediakan semantic HTML fallback saat SSR.
- Untuk komponen shell yang tidak tersedia sebagai paket stabil di `@material/web` (seperti Top App Bar, Navigation Rail/Drawer, Snackbar), ikuti pola resmi `material-components/material-web/catalog` dengan HTML semantik, token `--md-sys-*`, dan primitif stabil (`md-list`, `md-list-item`, `md-icon-button`, `md-ripple`, `md-focus-ring`, `md-elevation`).
- Gunakan role token M3 (`--md-sys-*`) dan pasangan warna `on-*`; tidak ada hex merek duplikat dalam komponen.
- Gunakan ikon Material Symbols melalui `<md-icon>` dan aset SVG lokal dari `public/assets/material/` (bersumber dari `material-components/material-web` & `material-components/material-components-web-catalog` dengan atribusi di `NOTICE`).
- Tailwind hanya untuk layout/responsivitas. Jangan meng-override anatomy Material Web sampai tampak bukan Material 3.
- Seluruh teks UI (bukan hanya isi artikel) harus memakai kamus i18n `en`/`id` di `lib/i18n/`.
- Sertakan keyboard navigation, focus state, loading, empty, error, dan `prefers-reduced-motion` pada permukaan interaktif.

## Aturan keamanan & environment

- Semua data dari pengguna, editor, query, dan `postMessage` adalah tidak tepercaya sampai tervalidasi dengan Zod.
- Otorisasi dilakukan server-side menggunakan RBAC matrix (`guest`, `user`, `editor`, `reviewer`, `admin`, `super_admin`); menyembunyikan tombol admin bukan proteksi.
- Mode fallback `seed` atau `local-dev` auth hanya boleh aktif di lingkungan non-produksi; di produksi aplikasi wajib *fail closed* terhadap PostgreSQL dan Supabase Auth.
- Jangan menambahkan `eval`, `new Function`, akses token rahasia, atau eksekusi kode pembelajar di proses aplikasi.
- MDX hanya merender komponen dari allow-list. Perubahan allow-list adalah perubahan keamanan dan harus disertai tes.

## Definition of done per task

- [ ] Kriteria penerimaan task terpenuhi.
- [ ] Test relevan lulus, lint bersih, dan typecheck bersih.
- [ ] Light/dark mode, ponsel/desktop, bilingual `en`/`id`, keyboard, dan reduced motion diperiksa bila UI berubah.
- [ ] Tidak ada data contoh rahasia, kredensial, atau perubahan tidak terkait.
- [ ] Dokumentasi task dan status checklist diperbarui.

## Format laporan agen

```md
## Task selesai: <nama task>

Perubahan:
- <file atau perilaku penting>

Verifikasi:
- <perintah/test dan hasil>

Catatan:
- <risiko, keputusan, atau pekerjaan lanjutan>
```

## Pagar untuk animasi

- Nama tujuan motion sebelum dibuat: feedback, spatial consistency, state indication, preventing a jarring change, explanation, atau delight.
- Gunakan `transform` dan `opacity`, bukan layout properties atau `transition: all`.
- Hover hanya untuk mouse/trackpad; keyboard action tidak diberi animasi pembuka/penutup.
- Pastikan masuk dan keluar elemen melalui arah yang konsisten, serta mode reduced motion tetap mudah dipahami.
