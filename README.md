# BloomStack — Panduan Pemakaian Pengguna

**BloomStack** adalah platform pembelajaran web dwibahasa (**English** dan **Indonesia**) untuk mempelajari **HTML**, **CSS**, dan **JavaScript** secara bertahap. Anda dapat langsung membaca seluruh materi terbit dan mencoba kode sebagai **tamu (tanpa login)**, atau masuk menggunakan akun pembelajar untuk mencatat progres, mengikuti kuis, menyimpan bookmark, dan menyimpan cuplikan kode di Dasbor.

---

## Daftar Isi

1. [Memulai & Pengaturan Bahasa / Tema](#1-memulai--pengaturan-bahasa--tema)
2. [Mengenal Navigasi Utama](#2-mengenal-navigasi-utama)
3. [Mencari & Memilih Materi Belajar](#3-mencari--memilih-materi-belajar)
4. [Membaca Materi, Progres Baca, Kuis & Contoh Kode](#4-membaca-materi-progres-baca-kuis--contoh-kode)
5. [Berlatih di Playground Kode](#5-berlatih-di-playground-kode)
6. [Membuat Akun, Masuk & Menggunakan Dasbor Pembelajar](#6-membuat-akun-masuk--menggunakan-dasbor-pembelajar)
7. [Panduan Panel Admin / CMS (Editorial & Admin)](#7-panduan-panel-admin--cms-editorial--admin)
8. [Ringkasan Rute Aplikasi](#8-ringkasan-rute-aplikasi)
9. [Dokumentasi Teknis Pengembang](#9-dokumentasi-teknis-pengembang)

---

## 1. Memulai & Pengaturan Bahasa / Tema

Saat pertama kali membuka aplikasi (`/`), Anda akan diarahkan secara otomatis ke halaman beranda berbahasa Inggris (`/en`).

### Mengganti Bahasa (Indonesia / English)
- Di pojok kanan atas bilah navigasi, klik tombol bahasa berlabel **`ID`** (jika saat ini berbahasa Inggris) atau **`EN`** (jika saat ini berbahasa Indonesia).
- Anda juga dapat mengakses langsung prefix URL `/id/...` untuk Bahasa Indonesia dan `/en/...` untuk Bahasa Inggris.
- Sistem menjaga agar satu halaman materi tampil konsisten dalam satu bahasa. Apabila terjemahan bahasa yang dipilih belum terbit untuk materi tertentu, halaman akan menampilkan pemberitahuan beserta tautan untuk membaca versi bahasa yang tersedia.

### Mengatur Tampilan (Terang / Gelap / Sistem) & Warna Tema
Di pojok kanan atas, klik tombol **Pengaturan tema & warna** (ikon lingkaran warna + ikon mode cahaya):
1. **Tampilan (Appearance)**: pilih **`Sistem`** (mengikuti OS), **`Terang`**, atau **`Gelap`**.
2. **Warna tema (Theme color)**: pilih salah satu dari 7 palet preset Material You (*Hijau Bloom*, *Biru Laut*, *Indigo*, *Teal Laguna*, *Amber Hangat*, *Terakota*, *Beri*), masukkan kode warna hex kustom (`#RRGGBB`), atau klik tombol reset untuk kembali ke warna bawaan **Hijau Bloom (`#356A45`)**.
3. Pilihan warna tema juga tersedia langsung di bagian bawah halaman (**Footer**) agar mudah diakses kapan saja.

---

## 2. Mengenal Navigasi Utama

Menu navigasi utama tersedia di **sidebar kiri** (pada layar desktop/tablet) dan di **bilah navigasi bawah** (pada layar ponsel):

| Menu | Bahasa Indonesia | Bahasa Inggris | Fungsi |
| :--- | :--- | :--- | :--- |
| **Beranda** | Beranda | Home | Halaman utama berisi pencarian cepat, Teknologi Inti, Jalur Belajar Pilihan, dan Materi Terbit |
| **Belajar** | Belajar | Learn | Katalog seluruh teknologi (HTML, CSS, JavaScript) dan filter tingkat kesulitan |
| **Jalur** | Jalur | Paths | Daftar alur belajar terstruktur langkah demi langkah |
| **Cari** | Cari | Search | Pencarian teknologi, materi, dan jalur belajar terbit |
| **Playground** | Playground | Playground | Ruang praktik kode HTML, CSS, dan JavaScript di sandbox terisolasi |
| **Dasbor** | Dasbor | Dashboard | Muncul setelah masuk: statistik belajar, grafik harian, perjalanan belajar, bookmark, dan snippet |
| **Panel Admin** | Panel Admin | Admin Panel | Muncul khusus untuk akun editorial/admin (`editor`, `reviewer`, `admin`, `super_admin`) |

Di **pojok kanan atas header**, Anda juga selalu menemukan tombol pintasan **Masuk** (atau **Dasbor** setelah login) dan **Panel Admin** (jika memiliki hak akses CMS).

---

## 3. Mencari & Memilih Materi Belajar

Ada tiga cara utama untuk menemukan materi yang ingin dipelajari:

1. **Melalui Beranda (`/en` atau `/id`)**
   - Ketik kata kunci pada kotak pencarian di bagian atas (misalnya `landmarks`, `Flexbox`, `addEventListener`), lalu tekan **Cari**.
   - Atau klik **Jelajahi teknologi** untuk melihat semua materi, atau **Lihat jalur belajar** untuk mengikuti urutan belajar terarah.
2. **Melalui Katalog Teknologi (`/learn` dan `/learn/[tech]`)**
   - Pilih teknologi **HTML**, **CSS**, atau **JavaScript**.
   - Gunakan chip filter tingkat kesulitan (**Semua tingkat**, **Pemula**, **Menengah**, **Lanjutan**) untuk menyaring daftar materi.
   - Jika sudah masuk, di setiap kartu dan bagian atas daftar tampil lencana status (**Selesai** / **Sedang dipelajari**) serta bilah progres jalur tersebut.
3. **Melalui Jalur Belajar (`/paths` dan `/paths/[pathSlug]`)**
   - Pilih jalur yang tersedia, lalu klik **Mulai jalur**.
   - Setiap jalur menampilkan perkiraan total waktu belajar, daftar materi berurutan dari langkah 1 hingga akhir, serta tombol langsung ke materi berikutnya.
4. **Melalui Pencarian (`/search`)**
   - Masukkan kata kunci dan pilih filter chip **Semua**, **HTML**, **CSS**, atau **JavaScript** untuk menyaring hasil.

---

## 4. Membaca Materi, Progres Baca, Kuis & Contoh Kode

Saat membuka halaman materi (`/learn/[tech]/[lessonSlug]`):

### Struktur Halaman Materi
- **Jejak Navigasi (Breadcrumb)** di bagian paling atas menampilkan posisi halaman (*Beranda > Belajar > Teknologi > Kategori > Judul Materi*).
- **Sidebar Kurikulum** (di kiri pada layar besar, atau tombol **Buka sidebar kurikulum** pada layar kecil) menampilkan daftar semua materi dalam teknologi tersebut dan menandai materi yang sedang aktif.
- **Pada halaman ini (Daftar Isi / ToC)** di sisi kanan layar desktop memudahkan Anda melompat ke subjudul tertentu.
- **Prasyarat & Topik Terkait** menautkan ke materi sebelum/sesudah yang saling berhubungan.
- **Navigasi Bawah** menyediakan kartu **Materi sebelumnya** dan **Materi berikutnya**.

### Cara Kerja Bar Progres Membaca & Penyelesaian Materi
Di bawah breadcrumb terdapat **Bar Progres Membaca** yang menempel rapi di bawah header saat Anda menggulir halaman ke bawah:
1. **Progres membaca berjalan bertahap (0% – 80%)**: saat Anda menggulir halaman materi ke bawah, persentase progres akan bertambah sesuai bagian materi yang telah dibaca.
2. **Tidak menurun saat digulir ke atas**: jika Anda menggulir kembali ke bagian atas halaman, progres baca yang sudah tercapai tidak akan berkurang.
3. **Syarat mencapai 100%**:
   - Apabila materi memiliki **Kuis Pemahaman**, membaca seluruh materi hingga akhir hanya mengisi progres hingga **80%**.
   - Progres baru terpenuhi **100%** setelah Anda membaca seluruh materi **dan** menjawab seluruh soal kuis di bagian bawah dengan benar (**20%**).
   - Jika soal kuis belum dijawab atau masih ada jawaban yang salah, progres **tidak** akan menjadi 100% dan tombol **Tandai selesai** belum dapat diklik.
4. **Kontrol Progres & Simpanan** (untuk pengguna yang sudah masuk):
   - Setelah kuis lulus dengan benar, klik **Tandai selesai** untuk mencatat penyelesaian materi ke Dasbor (atau klik **Batalkan selesai** jika ingin mengulang).
   - Klik **Simpan** (*Bookmark*) untuk menyimpan materi ke daftar favorit di Dasbor.

### Praktik Interaktif di Dalam Materi
Setiap contoh kode pada materi dilengkapi kartu praktik langsung:
- Klik **Salin kode** untuk menyalin HTML/CSS/JS ke papan klip.
- Klik **Edit langsung** untuk membuka editor kode HTML, CSS, dan JavaScript langsung di halaman materi, lalu klik **Jalankan** untuk melihat hasilnya di pratinjau sandbox yang aman.
- Klik **Simpan kode** untuk menyimpan eksperimen kode Anda ke Dasbor (memerlukan login).
- Klik **Buka ruang playground** untuk melanjutkan pengeditan pada halaman Playground penuh dengan kode awal dari materi tersebut.

### Kuis Pemahaman (Uji Pemahamanmu)
Di bagian bawah materi sebelum daftar topik terkait:
1. Pilih salah satu opsi jawaban pada setiap pertanyaan.
2. Klik **Periksa jawaban** (jika tamu) atau **Kirim jawaban** (jika sudah masuk) — skor Anda untuk akun masuk akan langsung tersimpan ke Dasbor.
3. Penjelasan (*pembahasan*) untuk setiap pertanyaan akan langsung tampil bersama lencana hasil (**Lulus** atau **Perlu tinjau ulang**).
4. Jika ingin mencoba kembali, klik tombol **Ulangi kuis**.

---

## 5. Berlatih di Playground Kode

Buka menu **Playground** (`/en/playground` atau `/id/playground`) untuk menulis dan menguji kode HTML, CSS, serta JavaScript secara bebas di dalam **iframe sandbox terisolasi** (tanpa akses cookie atau data aplikasi utama).

Langkah penggunaan Playground:
1. **Pilih Templat Awal**: gunakan dropdown *Templat awal* untuk memilih kanvas kosong, contoh bawaan dari materi, atau cuplikan kode yang pernah Anda simpan.
2. **Tulis Kode**: berpindah antar tab **`HTML`**, **`CSS`**, dan **`JavaScript`** pada editor Monaco.
3. **Jalankan Kode**: klik **Jalankan** untuk mengeksekusi kode ke panel **Pratinjau sandbox** dan melihat log `console.log`, peringatan, atau error runtime di panel **Konsol**.
4. **Kelola Kode**:
   - **Reset**: mengembalikan kode ke isi templat awal yang sedang dipilih.
   - **Salin**: menyalin seluruh kode HTML/CSS/JS sekaligus.
   - **Simpan kode**: menyimpan kode ke akun Anda (memberi judul minimal 2 karakter) agar dapat dibuka lagi dari Dasbor.
   - **Bersihkan** (di panel Konsol): mengosongkan log konsol.
   - **Ikon Layar Penuh**: memperluas area kerja Playground ke seluruh layar (tekan `Esc` atau klik ulang untuk keluar).

---

## 6. Membuat Akun, Masuk & Menggunakan Dasbor Pembelajar

### Mendaftar & Masuk (`/register` & `/login`)
1. Klik tombol **Masuk** di pojok kanan atas atau buka `/register` untuk membuat akun baru.
2. **Mode Produksi (Supabase)**: isi **Nama lengkap**, **Alamat email**, dan **Kata sandi** (minimal 8 karakter). Jika verifikasi email aktif, buka tautan verifikasi di kotak masuk email Anda lalu masuk melalui `/login`.
3. **Mode Pengembangan Lokal (`local-dev`)**: saat mendaftar di `/register`, cukup isi **Nama lengkap** dan **Alamat email** untuk membuat sesi pembelajar lokal; saat masuk di `/login`, Anda juga dapat memilih persona pembelajar uji yang tersedia.
   > *Catatan*: Akun dengan peran admin/editorial tidak dapat masuk lewat `/login` publik dan harus masuk melalui `/admin/login`.

### Fitur di Dasbor Pembelajar (`/dashboard`)
Setelah masuk, buka **Dasbor** untuk memantau seluruh aktivitas belajar:
- **Ringkasan Statistik**: menampilkan jumlah **Materi selesai**, **Kuis lulus** (+ persentase ketuntasan), **Sedang dipelajari**, **Total durasi selesai (menit)**, dan **Progres keseluruhan** (%).
- **Lanjutkan belajar**: kartu pintasan ke materi yang sedang dipelajari atau langkah berikutnya di jalur belajar Anda.
- **Grafik Perkembangan Belajar Berkelanjutan (Aktivitas Harian)**:
  - Menampilkan grafik harian untuk **Materi selesai**, **Materi dipelajari**, dan **Kuis lulus**.
  - Nilai grafik mencerminkan aktivitas nyata pada masing-masing hari—ketika di hari berikutnya Anda tidak melanjutkan belajar, kurva grafik akan turun ke `0`.
  - **Geser kiri/kanan** (drag langsung pada grafik, scroll horizontal, atau gunakan tombol panah `<` dan `>`) untuk menelusuri riwayat belajar hari-hari sebelumnya.
  - Arahkan kursor atau fokus keyboard ke titik grafik untuk melihat rincian jumlah harian dan total kumulatif.
- **Progres per Teknologi**: melihat persentase penyelesaian di HTML, CSS, dan JavaScript.
- **Alur Belajar**: melihat status setiap langkah pada seluruh jalur belajar (*Selesai*, *Diproses*, atau *Belum dimulai*) dan tombol **Lanjutkan materi**.
- **Perjalanan Belajar**: daftar kronologis materi yang telah diselesaikan beserta tanggal selesai dan skor kuisnya.
- **Materi Tersimpan (Bookmark)**: daftar panduan yang Anda simpan, lengkap dengan tombol **Buka materi** dan **Hapus**.
- **Cuplikan Kode Tersimpan**: daftar eksperimen kode dari materi atau Playground, dilengkapi tombol **Buka di playground** dan **Hapus**.

Untuk keluar dari akun, klik tombol **Keluar** di halaman Dasbor.

---

## 7. Panduan Panel Admin / CMS (Editorial & Admin)

Panel CMS (**BloomStack CMS**) ditujukan khusus untuk tim pengelola konten dengan akses berbasis peran (*RBAC*):

| Peran | Hak Akses Utama di CMS |
| :--- | :--- |
| **`editor`** | Membaca draft, membuat materi baru, menyunting/menerjemahkan draft, menyimpan revisi, mengajukan review |
| **`reviewer`** | Membaca draft dan meninjau pengajuan (*Minta Perbaikan* / menyetujui review) |
| **`admin`** | Semua akses editorial + menerbitkan (*Publish*), mengarsipkan (*Archive*), mengelola jalur belajar & log audit |
| **`super_admin`** | Seluruh hak akses admin + manajemen peran pengguna |

### Cara Menggunakan Panel Admin
1. **Masuk CMS (`/admin/login`)**: masuk dengan akun editorial/admin (atau pilih peran lokal pada mode `local-dev`).
2. **Antrean Editorial (`/admin`)**:
   - Saring daftar materi berdasarkan **Status** (*Semua*, *Draft*, *Dalam Review*, *Terbit*, *Arsip*) dan **Bahasa** (*Semua*, *EN*, *ID*).
   - Gunakan tombol transisi status pada kartu materi (**Ajukan Review**, **Minta Perbaikan**, **Terbitkan**, **Arsipkan**, atau **Kembalikan ke Draft**). Setiap perubahan status meminta konfirmasi dialog dan tercatat otomatis.
   - Klik **Sunting & Terjemahkan** untuk membuka editor materi (`/admin/lessons/[lessonId]`).
3. **Buat Draft Materi Baru (`/admin/lessons/new`)**:
   - Pilih **Teknologi**, **Kategori**, isi **Slug URL**, pilih **Tingkat kesulitan**, **Perkiraan menit**, lalu lengkapi tab bahasa **English (EN)** dan **Indonesia (ID)**.
   - Tulis konten menggunakan format MDX dengan komponen yang diizinkan, pantau **Pratinjau MDX Tervalidasi** dan **Riwayat Revisi** di sisi kanan, serta simpan **Contoh Kode Awal** bila diperlukan.
4. **Kelola Jalur Belajar (`/admin/paths`)**:
   - Pilih bahasa, atur slug, status, judul, deskripsi, estimasi menit, dan centang urutan materi yang disertakan dalam jalur, lalu klik **Simpan Jalur Belajar**.
5. **Log Audit (`/admin/audit`)**:
   - Melihat catatan historis perubahan status terjemahan, penyimpanan draft/revisi, dan perubahan peran.
6. **Kembali / Keluar**: klik **Situs Publik** di sidebar untuk kembali ke halaman pembelajaran publik, atau klik **Keluar** di pojok kanan atas.

---

## 8. Ringkasan Rute Aplikasi

Gunakan `{locale}` sebagai `en` (English) atau `id` (Indonesia):

| Rute | Keterangan | Akses |
| :--- | :--- | :--- |
| `/{locale}` | Halaman beranda | Semua pengguna (tamu & akun) |
| `/{locale}/learn` | Katalog teknologi & semua materi terbit | Semua pengguna |
| `/{locale}/learn/{tech}` | Daftar materi per teknologi (`html`, `css`, `javascript`) | Semua pengguna |
| `/{locale}/learn/{tech}/{lessonSlug}` | Halaman baca materi, praktik kode, progres & kuis | Semua pengguna |
| `/{locale}/paths` | Daftar jalur belajar | Semua pengguna |
| `/{locale}/paths/{pathSlug}` | Detail urutan materi dalam jalur belajar | Semua pengguna |
| `/{locale}/search` | Pencarian materi & jalur belajar | Semua pengguna |
| `/{locale}/playground` | Playground HTML/CSS/JS mandiri | Semua pengguna |
| `/{locale}/register` | Registrasi akun pembelajar | Tamu |
| `/{locale}/login` | Login akun pembelajar | Tamu |
| `/{locale}/dashboard` | Dasbor progres, grafik harian, bookmark & snippet | Pembelajar terautentikasi |
| `/{locale}/admin/login` | Login khusus editorial & admin | Staf / Admin |
| `/{locale}/admin` | Antrean Editorial & Terjemahan CMS | Editor, Reviewer, Admin, Super Admin |
| `/{locale}/admin/lessons/new` | Buat draft materi baru | Editor, Admin, Super Admin |
| `/{locale}/admin/lessons/{lessonId}` | Sunting, terjemahkan & revisi materi | Editor, Reviewer, Admin, Super Admin |
| `/{locale}/admin/paths` | Pengelolaan jalur belajar CMS | Editor, Reviewer, Admin, Super Admin |
| `/{locale}/admin/audit` | Log audit editorial & keamanan | Admin, Super Admin |

---

## 9. Dokumentasi Teknis Pengembang

Jika Anda ingin menjalankan proyek ini secara lokal, melakukan migrasi database, atau mempelajari arsitektur teknisnya, silakan merujuk ke indeks dokumentasi pengembang di:

- [Indeks Dokumentasi Teknis (`docs/README.md`)](docs/README.md)
- [Sistem UI Material 3 & Motion (`docs/01-m3-ui-and-motion.md`)](docs/01-m3-ui-and-motion.md)
- [Arsitektur Teknis (`docs/02-technical-architecture.md`)](docs/02-technical-architecture.md)
- [Operasional, Setup Supabase & QA (`docs/04-operations-and-qa.md`)](docs/04-operations-and-qa.md)
