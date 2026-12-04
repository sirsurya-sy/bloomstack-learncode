import type { Locale } from "@/lib/i18n/locales";

export interface QuizQuestionContent {
  prompt: string;
  options: readonly string[];
  explanation: string;
}

export interface BilingualQuizQuestion {
  id: string;
  correctIndex: number;
  en: QuizQuestionContent;
  idLang: QuizQuestionContent;
}

export interface LessonQuizQuestionView {
  id: string;
  prompt: string;
  options: readonly string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonQuizView {
  lessonId: string;
  passThreshold: number;
  questions: LessonQuizQuestionView[];
}

export interface GradedQuizQuestionResult {
  questionId: string;
  selectedIndex: number | null;
  correctIndex: number;
  correct: boolean;
  explanation: string;
}

export interface GradedLessonQuizResult {
  lessonId: string;
  score: number;
  totalQuestions: number;
  passThreshold: number;
  passed: boolean;
  sanitizedAnswers: Record<string, number>;
  results: GradedQuizQuestionResult[];
}

function q(
  id: string,
  correctIndex: number,
  en: QuizQuestionContent,
  idContent: QuizQuestionContent,
): BilingualQuizQuestion {
  return { id, correctIndex, en, idLang: idContent };
}

const LESSON_QUIZZES: Record<string, readonly BilingualQuizQuestion[]> = {
  "lesson-html-landmarks": [
    q(
      "html-landmarks-1",
      1,
      {
        prompt: "How many visible <main> landmarks should a single HTML document contain?",
        options: ["Zero or more, wrapped in div", "Exactly one visible <main>", "One inside each card component"],
        explanation: "A page should expose one active <main> landmark so assistive tech can jump straight to primary content.",
      },
      {
        prompt: "Berapa banyak landmark <main> aktif yang sebaiknya ada pada satu dokumen HTML?",
        options: ["Bebas sebanyak apa saja", "Tepat satu elemen <main> aktif", "Satu di setiap kartu komponen"],
        explanation: "Setiap halaman sebaiknya memiliki satu wilayah <main> utama agar pembaca layar langsung menuju konten inti.",
      },
    ),
    q(
      "html-landmarks-2",
      0,
      {
        prompt: "Which HTML element should wrap primary site navigation links?",
        options: ["<nav>", "<section>", "<header>"],
        explanation: "<nav> marks major navigation blocks and surfaces directly in screen reader landmark menus.",
      },
      {
        prompt: "Elemen HTML manakah yang tepat untuk membungkus kumpulan tautan navigasi utama?",
        options: ["<nav>", "<section>", "<header>"],
        explanation: "<nav> menandai blok navigasi utama sehingga mudah diakses lewat daftar landmark.",
      },
    ),
  ],
  "lesson-html-head": [
    q(
      "html-head-1",
      0,
      {
        prompt: "Which meta tag ensures UTF-8 character encoding across browsers?",
        options: ['<meta charset="utf-8">', '<meta encoding="utf8">', '<title charset="utf-8">'],
        explanation: 'Place <meta charset="utf-8"> near the top of <head> so the parser decodes characters reliably.',
      },
      {
        prompt: "Tag meta manakah yang menetapkan pengodean karakter UTF-8 di browser?",
        options: ['<meta charset="utf-8">', '<meta encoding="utf8">', '<title charset="utf-8">'],
        explanation: 'Letakkan <meta charset="utf-8"> di awal <head> agar karakter non-ASCII terbaca akurat.',
      },
    ),
    q(
      "html-head-2",
      2,
      {
        prompt: "Where is the <title> element of an HTML document placed?",
        options: ["Inside <footer>", "Inside <main>", "Inside <head>"],
        explanation: "<title> belongs inside <head> and supplies the browser tab label and search snippet title.",
      },
      {
        prompt: "Di manakah elemen <title> diletakkan pada dokumen HTML?",
        options: ["Di dalam <footer>", "Di dalam <main>", "Di dalam <head>"],
        explanation: "<title> berada di dalam <head> dan tampil sebagai judul tab browser maupun hasil pencarian.",
      },
    ),
  ],
  "lesson-html-headings": [
    q(
      "html-headings-1",
      1,
      {
        prompt: "Why should heading levels go sequentially (h1, h2, h3) without skipping levels?",
        options: ["Browsers refuse to render skipped headings", "Screen readers build document outlines from heading levels", "CSS selectors cannot match skipped headings"],
        explanation: "Assistive technology users navigate page sections by heading hierarchy from h1 downward.",
      },
      {
        prompt: "Mengapa urutan level heading (h1, h2, h3) sebaiknya tidak melompat?",
        options: ["Browser gagal merender heading yang melompat", "Pembaca layar menyusun kerangka dokumen dari urutan heading", "Selector CSS tidak dapat membaca heading terlewat"],
        explanation: "Pengguna pembaca layar menelusuri struktur dokumen berdasarkan hierarki heading yang berurutan.",
      },
    ),
    q(
      "html-headings-2",
      0,
      {
        prompt: "Which pair expresses semantic importance and emphasis rather than pure visual font styles?",
        options: ["<strong> and <em>", "<b> and <i> only", "<span> and <div>"],
        explanation: "<strong> denotes strong importance while <em> marks stressed emphasis semantically.",
      },
      {
        prompt: "Pasangan elemen manakah yang menyatakan makna penekanan dan kepentingan secara semantik?",
        options: ["<strong> dan <em>", "<b> dan <i> saja", "<span> dan <div>"],
        explanation: "<strong> menunjukkan kepentingan kuat sedangkan <em> menandai penekanan kata.",
      },
    ),
  ],
  "lesson-html-lists": [
    q(
      "html-lists-1",
      1,
      {
        prompt: "When is an <ol> preferred over a <ul>?",
        options: ["For unordered navigation links", "When step sequence or ranking order changes meaning", "For styling bullet colors with CSS"],
        explanation: "Use <ol> when the numbered sequence matters, such as steps in a tutorial or ranking.",
      },
      {
        prompt: "Kapan elemen <ol> lebih tepat digunakan dibanding <ul>?",
        options: ["Untuk daftar tautan navigasi biasa", "Saat urutan langkah atau peringkat memengaruhi makna", "Saat ingin mengubah warna bullet dengan CSS"],
        explanation: "Gunakan <ol> ketika urutan bernomor memiliki arti khusus seperti langkah tutorial.",
      },
    ),
    q(
      "html-lists-2",
      2,
      {
        prompt: "Which elements pair inside a description list (<dl>)?",
        options: ["<li> and <span>", "<th> and <td>", "<dt> and <dd>"],
        explanation: "<dl> pairs term names (<dt>) with their descriptions (<dd>).",
      },
      {
        prompt: "Elemen apa yang berpasangan di dalam daftar deskripsi (<dl>)?",
        options: ["<li> dan <span>", "<th> dan <td>", "<dt> dan <dd>"],
        explanation: "<dl> memasangkan istilah (<dt>) dengan penjelasannya (<dd>).",
      },
    ),
  ],
  "lesson-html-links": [
    q(
      "html-links-1",
      2,
      {
        prompt: 'Why should external links with target="_blank" include rel="noopener noreferrer"?',
        options: ["To force links to download files", "To enable underline hover effects", "To prevent window.opener access and protect privacy"],
        explanation: 'Adding rel="noopener noreferrer" blocks the opened tab from accessing window.opener and strips referrer leakage.',
      },
      {
        prompt: 'Mengapa tautan eksternal dengan target="_blank" perlu memakai rel="noopener noreferrer"?',
        options: ["Agar tautan mengunduh file", "Agar garis bawah tampil saat hover", "Agar tab baru tidak dapat mengakses window.opener"],
        explanation: 'Atribut rel="noopener noreferrer" mencegah tab baru mengakses window.opener halaman asal.',
      },
    ),
    q(
      "html-links-2",
      0,
      {
        prompt: "How do you link to a section on the same page with id=\"summary\"?",
        options: ['<a href="#summary">', '<a href="/summary">', '<a target="#summary">'],
        explanation: "Hash fragment URLs (#id) scroll smoothly to matching elements within the same document.",
      },
      {
        prompt: 'Bagaimana cara menautkan langsung ke bagian halaman dengan id="summary"?',
        options: ['<a href="#summary">', '<a href="/summary">', '<a target="#summary">'],
        explanation: "Fragmen hash (#id) mengarahkan pengguna ke elemen ber-ID yang sesuai di halaman yang sama.",
      },
    ),
  ],
  "lesson-html-images": [
    q(
      "html-images-1",
      1,
      {
        prompt: "What alt attribute value is recommended for purely decorative images?",
        options: ["Omit the alt attribute completely", 'Empty alt=""', 'Write alt="decorative image"'],
        explanation: 'Using an empty alt="" signals screen readers to skip decorative images cleanly instead of reading filenames.',
      },
      {
        prompt: "Nilai atribut alt manakah yang tepat untuk gambar yang murni dekoratif?",
        options: ["Menghapus atribut alt", 'Nilai kosong alt=""', 'Menulis alt="gambar hiasan"'],
        explanation: 'Atribut alt="" memberitahu pembaca layar untuk melewati gambar dekoratif tanpa membaca nama file.',
      },
    ),
    q(
      "html-images-2",
      0,
      {
        prompt: "Which element provides a caption associated with a <figure>?",
        options: ["<figcaption>", "<caption>", "<summary>"],
        explanation: "<figcaption> semantically describes the media or diagram inside a <figure>.",
      },
      {
        prompt: "Elemen manakah yang memberikan keterangan untuk konten di dalam <figure>?",
        options: ["<figcaption>", "<caption>", "<summary>"],
        explanation: "<figcaption> menjelaskan isi media atau diagram di dalam elemen <figure>.",
      },
    ),
  ],
  "lesson-html-tables": [
    q(
      "html-tables-1",
      0,
      {
        prompt: "Which attribute on <th> clarifies whether a header cell applies to a column or row?",
        options: ['scope="col" or scope="row"', 'role="cell"', 'headers="all"'],
        explanation: 'scope="col" and scope="row" help screen readers announce the exact header for every data cell.',
      },
      {
        prompt: "Atribut apakah pada <th> yang memperjelas cakupan header kolom atau baris?",
        options: ['scope="col" atau scope="row"', 'role="cell"', 'headers="all"'],
        explanation: 'Atribut scope="col" dan scope="row" membantu pembaca layar menautkan sel data ke headernya.',
      },
    ),
    q(
      "html-tables-2",
      2,
      {
        prompt: "What is the purpose of <caption> inside a <table>?",
        options: ["Adds table border spacing", "Hides empty table columns", "Provides an accessible title describing the table"],
        explanation: "<caption> acts as the accessible heading/summary directly bound to the table.",
      },
      {
        prompt: "Apa fungsi elemen <caption> di dalam <table>?",
        options: ["Mengatur ketebalan garis tabel", "Menyembunyikan kolom kosong", "Memberikan judul aksesibel yang menjelaskan isi tabel"],
        explanation: "<caption> berperan sebagai judul resmi tabel bagi pembaca maupun pembaca layar.",
      },
    ),
  ],
  "lesson-html-forms": [
    q(
      "html-forms-1",
      1,
      {
        prompt: "How does a <label> reliably associate with an <input> outside it?",
        options: ["By sharing the same class name", "Matching the label's for attribute to the input's id", "Setting the same placeholder text"],
        explanation: "Matching for and id binds the accessible label and enlarges the clickable focus target.",
      },
      {
        prompt: "Bagaimana cara menghubungkan <label> dengan <input> secara tepat?",
        options: ["Menyamakan nama class", "Menyamakan atribut for pada label dengan id pada input", "Mengisi placeholder yang sama"],
        explanation: "Atribut for yang cocok dengan id mengikat label ke input dan memperluas area klik.",
      },
    ),
    q(
      "html-forms-2",
      0,
      {
        prompt: "Which element provides the accessible group title inside a <fieldset>?",
        options: ["<legend>", "<caption>", "<h3>"],
        explanation: "<legend> serves as the official label for related controls grouped in a <fieldset>.",
      },
      {
        prompt: "Elemen apakah yang menjadi judul resmi grup input di dalam <fieldset>?",
        options: ["<legend>", "<caption>", "<h3>"],
        explanation: "<legend> menjadi judul semantik untuk seluruh kontrol di dalam <fieldset>.",
      },
    ),
  ],
  "lesson-html-validation": [
    q(
      "html-validation-1",
      2,
      {
        prompt: "What happens when an <input type=\"email\" required> is submitted empty?",
        options: ["The browser converts it to text", "JavaScript crashes with an exception", "Native constraint validation flags it before submit"],
        explanation: "Built-in HTML5 constraint attributes check required and format rules natively before submission.",
      },
      {
        prompt: 'Apa yang terjadi saat formulir dengan <input type="email" required> dikirim dalam keadaan kosong?',
        options: ["Browser mengubahnya menjadi teks biasa", "JavaScript otomatis terhenti", "Validasi bawaan HTML5 menandainya sebelum submit"],
        explanation: "Atribut validasi bawaan HTML5 memeriksa isian wajib dan format sebelum form dikirim.",
      },
    ),
    q(
      "html-validation-2",
      1,
      {
        prompt: "Does client-side HTML5 validation replace server-side validation?",
        options: ["Yes, browsers always enforce it securely", "No, server-side validation is still mandatory", "Only when using type=\"number\""],
        explanation: "Users or scripts can bypass client constraints, so servers must always revalidate incoming data.",
      },
      {
        prompt: "Apakah validasi HTML5 di browser menggantikan validasi di server?",
        options: ["Ya, browser menjamin data selalu aman", "Tidak, validasi server tetap wajib dilakukan", 'Hanya jika menggunakan type="number"'],
        explanation: "Permintaan HTTP dapat dikirim langsung melewati browser, sehingga server wajib memvalidasi ulang input.",
      },
    ),
  ],
  "lesson-html-buttons-dialogs": [
    q(
      "html-buttons-1",
      1,
      {
        prompt: "When should you use <button> instead of <a>?",
        options: ["To navigate to another URL page", "To trigger an in-page action, toggle, or submit", "To style pill shapes with CSS"],
        explanation: "Use <a> for navigation to URLs and <button> for triggering UI actions or submissions.",
      },
      {
        prompt: "Kapan sebaiknya memakai elemen <button> dibanding <a>?",
        options: ["Saat berpindah halaman ke URL lain", "Saat memicu aksi di halaman, toggle, atau kirim formulir", "Saat ingin membuat tombol berbentuk pil"],
        explanation: "Gunakan <a> untuk navigasi URL dan <button> untuk aksi interaktif di halaman.",
      },
    ),
    q(
      "html-buttons-2",
      0,
      {
        prompt: "Which method opens a native HTML <dialog> as a modal with backdrop and Escape support?",
        options: ["dialog.showModal()", "dialog.display()", "dialog.openModal()"],
        explanation: "showModal() places <dialog> in the top layer with a ::backdrop and native Escape handling.",
      },
      {
        prompt: "Metode JavaScript apakah yang membuka <dialog> sebagai modal lengkap dengan backdrop?",
        options: ["dialog.showModal()", "dialog.display()", "dialog.openModal()"],
        explanation: "showModal() menampilkan <dialog> pada lapisan teratas disertai backdrop dan dukungan tombol Escape.",
      },
    ),
  ],
  "lesson-html-aria": [
    q(
      "html-aria-1",
      2,
      {
        prompt: "What is the first rule of ARIA usage?",
        options: ["Add role attributes to every element", "Always use div instead of button", "Prefer native semantic HTML before adding ARIA"],
        explanation: "Native HTML elements already provide built-in keyboard behavior and accessibility tree semantics.",
      },
      {
        prompt: "Apa prinsip utama saat menggunakan atribut ARIA?",
        options: ["Pasang role di setiap elemen", "Selalu ganti button dengan div", "Utamakan elemen HTML semantik bawaan sebelum ARIA"],
        explanation: "Elemen HTML bawaan sudah memiliki dukungan keyboard dan peran aksesibilitas secara native.",
      },
    ),
    q(
      "html-aria-2",
      0,
      {
        prompt: 'What does aria-live="polite" do on a status container?',
        options: ["Announces text updates cleanly when the screen reader pauses", "Locks keyboard focus permanently", "Forces instant page reload"],
        explanation: 'aria-live="polite" announces status updates without interrupting what the user is currently hearing.',
      },
      {
        prompt: 'Apa fungsi atribut aria-live="polite" pada wadah status?',
        options: ["Membacakan pembaruan status saat pembaca layar sedang jeda", "Mengunci fokus keyboard", "Memaksa halaman dimuat ulang"],
        explanation: 'aria-live="polite" menyampaikan pesan status tanpa memotong kalimat pembaca layar yang sedang berjalan.',
      },
    ),
  ],
  "lesson-html-seo": [
    q(
      "html-seo-1",
      1,
      {
        prompt: "What does a canonical <link rel=\"canonical\"> tag tell search engines?",
        options: ["Blocks indexing on the current page", "Indicates the preferred primary URL among duplicate routes", "Loads external stylesheets asynchronously"],
        explanation: "Canonical links consolidate ranking signals onto the preferred authoritative URL.",
      },
      {
        prompt: 'Apa fungsi tag <link rel="canonical"> bagi mesin pencari?',
        options: ["Melarang halaman diindeks", "Menunjukkan URL utama resmi dari konten serupa", "Memuat CSS secara asinkron"],
        explanation: "Tautan canonical menyatukan sinyal indeks ke satu URL resmi utama.",
      },
    ),
    q(
      "html-seo-2",
      0,
      {
        prompt: "Which format is recommended for structured data such as TechArticle or BreadcrumbList?",
        options: ['JSON-LD inside <script type="application/ld+json">', "Inline CSS variables", "Hidden HTML comments"],
        explanation: "JSON-LD keeps structured schema markup clean and decoupled from visible HTML layout.",
      },
      {
        prompt: "Format apa yang umum direkomendasikan untuk data terstruktur seperti TechArticle?",
        options: ['JSON-LD di dalam <script type="application/ld+json">', "Variabel CSS", "Komentar HTML tersembunyi"],
        explanation: "JSON-LD memisahkan metadata terstruktur secara rapi tanpa mengganggu markup tampilan.",
      },
    ),
  ],
  "lesson-css-flexbox": [
    q(
      "css-flexbox-1",
      1,
      {
        prompt: "Which declaration turns a container into a flex formatting context?",
        options: ["flex: container;", "display: flex;", "position: flex;"],
        explanation: "display: flex makes direct children behave as flex items along main and cross axes.",
      },
      {
        prompt: "Deklarasi CSS manakah yang mengubah elemen menjadi flex container?",
        options: ["flex: container;", "display: flex;", "position: flex;"],
        explanation: "display: flex membuat anak langsungnya tersusun mengikuti sumbu utama dan sumbu silang flexbox.",
      },
    ),
    q(
      "css-flexbox-2",
      2,
      {
        prompt: "Which property controls spacing between flex items without extra outer margins?",
        options: ["border-spacing", "padding-between", "gap"],
        explanation: "The gap property adds consistent gutters strictly between adjacent items.",
      },
      {
        prompt: "Properti CSS apakah yang mengatur jarak antar-item flex tanpa margin tambahan di tepi?",
        options: ["border-spacing", "padding-between", "gap"],
        explanation: "Properti gap memberi jarak yang rapi hanya di antara item yang bersebelahan.",
      },
    ),
  ],
  "lesson-css-grid": [
    q(
      "css-grid-1",
      0,
      {
        prompt: "What does the fr unit represent in CSS Grid track sizing?",
        options: ["A fraction of the remaining available space in the grid container", "Fixed pixel frame size", "Font root height"],
        explanation: "fr distributes remaining free space proportionally after fixed-size tracks.",
      },
      {
        prompt: "Apa arti satuan fr dalam penentuan ukuran jalur CSS Grid?",
        options: ["Porsi dari ruang kosong yang tersisa di kontainer grid", "Ukuran piksel tetap", "Tinggi huruf dasar"],
        explanation: "Satuan fr membagi sisa ruang kosong secara proporsional setelah kolom berukuran tetap.",
      },
    ),
    q(
      "css-grid-2",
      1,
      {
        prompt: "What does repeat(auto-fit, minmax(220px, 1fr)) accomplish?",
        options: ["Locks columns permanently to 2", "Creates responsive wrapping columns without media queries", "Centers text vertically"],
        explanation: "auto-fit with minmax lets columns automatically wrap and expand to fill available width.",
      },
      {
        prompt: "Apa hasil penggunaan repeat(auto-fit, minmax(220px, 1fr)) pada grid?",
        options: ["Mengunci jumlah kolom tepat 2", "Membuat kolom responsif otomatis tanpa media query", "Meratakan teks secara vertikal"],
        explanation: "Kombinasi auto-fit dan minmax membuat kolom otomatis menyesuaikan ruang layar yang tersedia.",
      },
    ),
  ],
  "lesson-css-selectors": [
    q(
      "css-selectors-1",
      2,
      {
        prompt: "Which selector has higher specificity: .btn-primary or #submit-button?",
        options: [".btn-primary", "Both have identical weight", "#submit-button"],
        explanation: "ID selectors (#) carry higher specificity weight than single class selectors (.).",
      },
      {
        prompt: "Manakah selector dengan spesifisitas lebih tinggi: .btn-primary atau #submit-button?",
        options: [".btn-primary", "Keduanya memiliki bobot sama", "#submit-button"],
        explanation: "Selector ID (#) memiliki bobot spesifisitas jauh lebih tinggi dibanding selector class (.).",
      },
    ),
    q(
      "css-selectors-2",
      0,
      {
        prompt: "Why do maintainable stylesheets favor low-specificity class selectors?",
        options: ["They stay easy to override cleanly without !important", "Browsers parse IDs slower by seconds", "Class selectors automatically apply to Shadow DOM"],
        explanation: "Keeping specificity low avoids escalation wars and keeps component overrides predictable.",
      },
      {
        prompt: "Mengapa stylesheet yang mudah dirawat menyarankan selector class dengan spesifisitas rendah?",
        options: ["Mudah ditimpa secara rapi tanpa harus memakai !important", "Browser menolak lebih dari satu ID", "Selector class otomatis menembus Shadow DOM"],
        explanation: "Spesifisitas rendah mencegah konflik aturan gaya dan menjaga override komponen tetap sederhana.",
      },
    ),
  ],
  "lesson-css-cascade": [
    q(
      "css-cascade-1",
      1,
      {
        prompt: "In CSS @layer base, components, utilities;, which layer wins when specificity is equal?",
        options: ["base (declared first)", "utilities (declared last)", "Whichever file loads fastest"],
        explanation: "Later-declared cascade layers take precedence over earlier layers for normal declarations.",
      },
      {
        prompt: "Pada deklarasi @layer base, components, utilities;, layer manakah yang menang jika spesifisitas sama?",
        options: ["base (dideklarasikan pertama)", "utilities (dideklarasikan terakhir)", "File CSS yang lebih kecil"],
        explanation: "Pada @layer, layer yang urutannya lebih akhir memiliki prioritas lebih tinggi untuk aturan normal.",
      },
    ),
    q(
      "css-cascade-2",
      0,
      {
        prompt: "Which properties typically inherit from parent to child by default?",
        options: ["font-family and color", "padding and margin", "border and background"],
        explanation: "Typography properties like color and font-family inherit naturally while box properties do not.",
      },
      {
        prompt: "Properti CSS manakah yang secara bawaan diwariskan dari elemen induk ke anak?",
        options: ["font-family dan color", "padding dan margin", "border dan background"],
        explanation: "Properti teks seperti color dan font-family diwariskan secara alami, sedangkan margin/border tidak.",
      },
    ),
  ],
  "lesson-css-box-model": [
    q(
      "css-box-model-1",
      2,
      {
        prompt: "What does box-sizing: border-box change when width: 300px is set?",
        options: ["Excludes border from width", "Removes element margin", "Includes padding and border inside the 300px width"],
        explanation: "With border-box, padding and border sit inside the declared width rather than adding extra width.",
      },
      {
        prompt: "Apa efek box-sizing: border-box saat elemen diberi width: 300px?",
        options: ["Menghapus ketebalan border", "Menghapus margin luar", "Menyertakan padding dan border ke dalam total lebar 300px"],
        explanation: "box-sizing: border-box menjaga total lebar elemen sesuai nilai width walau diberi padding/border.",
      },
    ),
    q(
      "css-box-model-2",
      0,
      {
        prompt: "Listing from inside outward, what is the order of the CSS Box Model layers?",
        options: ["Content, Padding, Border, Margin", "Content, Margin, Padding, Border", "Margin, Border, Padding, Content"],
        explanation: "Content sits at the center, surrounded by padding, then border, and outer margin spacing.",
      },
      {
        prompt: "Dari bagian dalam ke luar, bagaimana urutan lapisan CSS Box Model?",
        options: ["Content, Padding, Border, Margin", "Content, Margin, Padding, Border", "Margin, Border, Padding, Content"],
        explanation: "Konten dikelilingi padding di dalam, lalu border sebagai batas, dan margin di sisi terluar.",
      },
    ),
  ],
  "lesson-css-typography": [
    q(
      "css-typography-1",
      1,
      {
        prompt: "What does the rem unit scale relative to?",
        options: ["Immediate parent font-size", "Root <html> font-size", "Viewport width only"],
        explanation: "rem (root em) references the <html> root font size and respects user browser zoom preferences.",
      },
      {
        prompt: "Satuan rem dihitung relatif terhadap ukuran apa?",
        options: ["font-size elemen induk langsung", "font-size elemen akar <html>", "Lebar viewport saja"],
        explanation: "rem selalu mengacu pada font-size elemen <html> sehingga menghormati pengaturan aksesibilitas pengguna.",
      },
    ),
    q(
      "css-typography-2",
      0,
      {
        prompt: "What CSS value helps limit body prose lines to a comfortable reading measure (~60-70 characters)?",
        options: ["max-width: 65ch", "line-height: 10px", "letter-spacing: 5px"],
        explanation: "The ch unit is tied to the width of '0', making ~60ch-68ch ideal for comfortable reading lines.",
      },
      {
        prompt: "Aturan CSS manakah yang menjaga panjang baris paragraf tetap nyaman dibaca (~60-70 karakter)?",
        options: ["max-width: 65ch", "line-height: 10px", "letter-spacing: 5px"],
        explanation: "Satuan ch mengikuti lebar karakter rata-rata sehingga max-width: 65ch ideal untuk teks panjang.",
      },
    ),
  ],
  "lesson-css-tokens": [
    q(
      "css-tokens-1",
      2,
      {
        prompt: "How do you read a CSS custom property named --md-sys-color-primary?",
        options: ["get(--md-sys-color-primary)", "$md-sys-color-primary", "var(--md-sys-color-primary)"],
        explanation: "The CSS var() function substitutes the resolved value of custom properties dynamically.",
      },
      {
        prompt: "Bagaimana cara menggunakan CSS custom property bernama --md-sys-color-primary?",
        options: ["get(--md-sys-color-primary)", "$md-sys-color-primary", "var(--md-sys-color-primary)"],
        explanation: "Fungsi var() membaca nilai variabel CSS secara dinamis dan mendukung pergantian tema.",
      },
    ),
    q(
      "css-tokens-2",
      1,
      {
        prompt: "Why use semantic token names like --surface instead of --light-gray-100?",
        options: ["Semantic tokens compress CSS gzip faster", "Dark/light theme switching only needs remapping token values", "Browsers ignore color hex codes without semantic names"],
        explanation: "Role-based tokens decouple components from fixed palette colors when switching light/dark modes.",
      },
      {
        prompt: "Mengapa penamaan token semantik seperti --surface lebih baik daripada --light-gray-100?",
        options: ["Agar browser memuat CSS lebih cepat", "Tema terang/gelap cukup menukar nilai token tanpa ubah komponen", "Hex warna tidak berjalan tanpa token"],
        explanation: "Token berbasis peran memisahkan komponen dari warna statis sehingga switch tema langsung berlaku.",
      },
    ),
  ],
  "lesson-css-positioning": [
    q(
      "css-positioning-1",
      1,
      {
        prompt: "What requirement must an ancestor satisfy for position: sticky to stay pinned cleanly?",
        options: ["Must declare z-index: 999", "Must not clip with overflow: hidden/clip unexpectedly across the scroll axis", "Must be position: fixed"],
        explanation: "An ancestor with overflow: hidden breaks sticky behavior because it defines a confined scrolling context.",
      },
      {
        prompt: "Syarat penting apa agar elemen position: sticky tetap menempel dengan baik saat scroll?",
        options: ["Harus memakai z-index: 999", "Elemen induk tidak boleh memakai overflow: hidden di sumbu scroll", "Elemen induk harus position: fixed"],
        explanation: "overflow: hidden pada kontainer pembungkus memutus perilaku sticky di dalam scroll halaman.",
      },
    ),
    q(
      "css-positioning-2",
      0,
      {
        prompt: "Relative to what does position: absolute position itself when inside a position: relative parent?",
        options: ["The nearest positioned ancestor box", "Always the browser window", "Its own margin edge"],
        explanation: "Absolute elements anchor to their nearest ancestor with position other than static.",
      },
      {
        prompt: "Terhadap apakah elemen position: absolute memposisikan dirinya jika berada di dalam induk position: relative?",
        options: ["Kotak leluhur terdekat yang berposisi non-static", "Selalu jendela browser penuh", "Batas margin dirinya sendiri"],
        explanation: "Elemen absolute berpatokan pada elemen induk terdekat yang memiliki position selain static.",
      },
    ),
  ],
  "lesson-css-flex-align": [
    q(
      "css-flex-align-1",
      1,
      {
        prompt: "In a horizontal flex row, which property aligns items along the cross (vertical) axis?",
        options: ["justify-content", "align-items", "flex-direction"],
        explanation: "justify-content controls main-axis distribution while align-items handles the cross axis.",
      },
      {
        prompt: "Pada flex row horizontal, properti manakah yang meratakan item di sumbu silang (vertikal)?",
        options: ["justify-content", "align-items", "flex-direction"],
        explanation: "justify-content mengatur sumbu utama, sedangkan align-items meratakan item pada sumbu silang.",
      },
    ),
    q(
      "css-flex-align-2",
      2,
      {
        prompt: "Which declaration lets flex items move onto a new line when horizontal space runs out?",
        options: ["flex-flow: nowrap", "overflow-wrap: break-word", "flex-wrap: wrap"],
        explanation: "flex-wrap: wrap prevents overflowing narrow containers by wrapping items cleanly.",
      },
      {
        prompt: "Deklarasi apakah yang membolehkan item flex turun ke baris baru saat ruang horizontal penuh?",
        options: ["flex-flow: nowrap", "overflow-wrap: break-word", "flex-wrap: wrap"],
        explanation: "flex-wrap: wrap menjaga tata letak tetap responsif tanpa meluber keluar kontainer.",
      },
    ),
  ],
  "lesson-css-grid-tracks": [
    q(
      "css-grid-tracks-1",
      0,
      {
        prompt: "Which CSS properties define named layout regions in two dimensions?",
        options: ["grid-template-areas + grid-area", "float + clear", "flex-basis + order"],
        explanation: "grid-template-areas maps visual layout zones cleanly that child items reference via grid-area.",
      },
      {
        prompt: "Kombinasi properti CSS manakah yang menamai zona tata letak dua dimensi secara visual?",
        options: ["grid-template-areas + grid-area", "float + clear", "flex-basis + order"],
        explanation: "grid-template-areas memetakan area tata letak untuk ditempati anak melalui properti grid-area.",
      },
    ),
    q(
      "css-grid-tracks-2",
      1,
      {
        prompt: "What does grid-column: span 2 do on a grid item?",
        options: ["Duplicates the element twice", "Makes the item occupy two column tracks", "Doubles its z-index"],
        explanation: "span N lets an item stretch across multiple adjacent grid tracks without hardcoded start lines.",
      },
      {
        prompt: "Apa fungsi aturan grid-column: span 2 pada item grid?",
        options: ["Menggandakan elemen menjadi dua", "Membuat item membentang selebar dua jalur kolom", "Menggandakan z-index elemen"],
        explanation: "span 2 membuat sebuah kartu menempati dua kolom berurutan di dalam grid.",
      },
    ),
  ],
  "lesson-css-media-queries": [
    q(
      "css-media-queries-1",
      0,
      {
        prompt: "Which media query pattern aligns with mobile-first styling?",
        options: ["Write base mobile styles first, then layer @media (min-width: ...) overrides", "Put desktop rules outside and override everything down with max-width", "Use only user-agent sniffing"],
        explanation: "Base single-column styles work on every small screen and expand cleanly via min-width breakpoints.",
      },
      {
        prompt: "Pola media query manakah yang mengikuti prinsip desain mobile-first?",
        options: ["Tulis gaya dasar untuk layar kecil lalu tambah @media (min-width: ...)", "Tulis gaya desktop dulu lalu timpa semua dengan max-width", "Deteksi perangkat dengan user-agent string"],
        explanation: "Gaya dasar mobile memudahkan penskalaan progresif ke layar tablet dan desktop via min-width.",
      },
    ),
    q(
      "css-media-queries-2",
      2,
      {
        prompt: "Why include the <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"> tag?",
        options: ["To disable pinch zoom", "To enable dark mode automatically", "So mobile browsers match CSS pixels to real viewport width"],
        explanation: "Without device-width viewport metadata, mobile browsers simulate a wide desktop viewport around ~980px.",
      },
      {
        prompt: 'Mengapa tag <meta name="viewport" content="width=device-width, initial-scale=1"> wajib dipasang?',
        options: ["Mematikan fitur zoom layar", "Mengaktifkan mode gelap otomatis", "Agar lebar CSS viewport menyesuaikan lebar layar perangkat nyata"],
        explanation: "Tanpa meta viewport, browser ponsel merender halaman seolah berada di layar desktop lebar ~980px.",
      },
    ),
  ],
  "lesson-css-container-queries": [
    q(
      "css-container-queries-1",
      1,
      {
        prompt: "How do @container queries differ from @media queries?",
        options: ["They only target print layouts", "They respond to an ancestor container's dimensions rather than the full viewport", "They require JavaScript ResizeObserver"],
        explanation: "Component-scoped @container rules adapt a card whether it lives inside a sidebar or wide main area.",
      },
      {
        prompt: "Apa perbedaan utama @container query dibanding @media query?",
        options: ["Hanya berlaku untuk mode cetak", "Menyesuaikan dimensi kontainer induknya, bukan seluruh lebar layar", "Membutuhkan JavaScript ResizeObserver"],
        explanation: "Komponen dengan @container beradaptasi terhadap ukuran wadah tempatnya berada (sidebar vs area utama).",
      },
    ),
    q(
      "css-container-queries-2",
      0,
      {
        prompt: "Which property registers a parent element as an inline-size container?",
        options: ["container-type: inline-size;", "display: container;", "scope: parent;"],
        explanation: "container-type: inline-size tracks horizontal width containment for child @container rules.",
      },
      {
        prompt: "Properti CSS apakah yang mendaftarkan elemen induk sebagai kontainer kueri lebar?",
        options: ["container-type: inline-size;", "display: container;", "scope: parent;"],
        explanation: "container-type: inline-size mengaktifkan pemantauan lebar kontainer untuk aturan @container.",
      },
    ),
  ],
  "lesson-css-motion": [
    q(
      "css-motion-1",
      2,
      {
        prompt: "Which pair of CSS properties can animate purely on the compositor thread without triggering layout recalculation?",
        options: ["width and height", "top and left", "transform and opacity"],
        explanation: "Animating transform and opacity avoids layout thrashing and maintains smooth frame timing.",
      },
      {
        prompt: "Pasangan properti CSS manakah yang dapat dianimasikan langsung di compositor tanpa memicu hitung ulang layout?",
        options: ["width dan height", "top dan left", "transform dan opacity"],
        explanation: "transform dan opacity melewati fase layout dan paint berat sehingga animasi tetap mulus.",
      },
    ),
    q(
      "css-motion-2",
      0,
      {
        prompt: "Which CSS media feature honors users who disable non-essential motion in OS settings?",
        options: ["@media (prefers-reduced-motion: reduce)", "@media (prefers-contrast: low)", "@media (hover: none)"],
        explanation: "Always wrap non-essential animations cleanly so users preferring reduced motion get instant, calm transitions.",
      },
      {
        prompt: "Fitur media CSS manakah yang menghormati pengguna yang meminimalkan animasi di pengaturan sistem?",
        options: ["@media (prefers-reduced-motion: reduce)", "@media (prefers-contrast: low)", "@media (hover: none)"],
        explanation: "Gunakan prefers-reduced-motion untuk menonaktifkan gerakan non-esensial bagi kenyamanan aksesibilitas.",
      },
    ),
  ],
  "lesson-css-focus-contrast": [
    q(
      "css-focus-contrast-1",
      1,
      {
        prompt: "Why prefer :focus-visible over unconditionally removing focus outlines with outline: none?",
        options: ["It hides focus everywhere", "It displays high-contrast keyboard focus rings while avoiding mouse-click clutter", "It turns links into buttons"],
        explanation: "Keyboard users depend on clear focus outlines, and :focus-visible shows them cleanly on keyboard navigation.",
      },
      {
        prompt: "Mengapa :focus-visible lebih dianjurkan daripada langsung memakai outline: none?",
        options: ["Menyembunyikan fokus di semua kondisi", "Menampilkan indikator fokus jelas saat navigasi keyboard", "Mengubah tautan menjadi tombol"],
        explanation: "Pengguna keyboard mengandalkan garis fokus jelas untuk mengetahui elemen mana yang sedang aktif.",
      },
    ),
    q(
      "css-focus-contrast-2",
      0,
      {
        prompt: "What minimum contrast ratio does WCAG AA require for normal body text?",
        options: ["At least 4.5:1", "At least 1.5:1", "At least 10:1"],
        explanation: "WCAG AA mandates 4.5:1 contrast for standard body copy (and 3:1 for large headings/UI controls).",
      },
      {
        prompt: "Berapa rasio kontras minimum menurut standar WCAG AA untuk teks paragraf normal?",
        options: ["Minimal 4.5:1", "Minimal 1.5:1", "Minimal 10:1"],
        explanation: "Standar WCAG AA mensyaratkan minimal 4.5:1 untuk teks reguler agar tetap terbaca nyaman.",
      },
    ),
  ],
  "lesson-js-events": [
    q(
      "js-events-1",
      1,
      {
        prompt: "Why is addEventListener preferred over setting inline onclick HTML attributes?",
        options: ["onclick attributes cannot pass arguments", "addEventListener cleanly supports multiple handlers and separates logic from HTML", "addEventListener automatically debounces clicks"],
        explanation: "addEventListener attaches multiple listeners safely without overwriting earlier handlers or mixing inline JS in markup.",
      },
      {
        prompt: "Mengapa addEventListener lebih disukai daripada atribut onclick langsung di HTML?",
        options: ["onclick tidak mendukung elemen button", "Dapat memasang beberapa handler sekaligus dan memisahkan logika dari HTML", "addEventListener otomatis memberi jeda klik"],
        explanation: "addEventListener memisahkan JavaScript dari markup HTML serta tidak saling menimpa antar-listener.",
      },
    ),
    q(
      "js-events-2",
      2,
      {
        prompt: "What does event.preventDefault() accomplish inside a form submit listener?",
        options: ["Deletes form inputs", "Stops all CSS hover transitions", "Cancels the browser's default page reload on submit"],
        explanation: "preventDefault() stops default form navigation so client code can handle validation or fetch cleanly.",
      },
      {
        prompt: "Apa fungsi event.preventDefault() di dalam listener submit formulir?",
        options: ["Mengosongkan seluruh input", "Menghentikan animasi CSS", "Membatalkan muat ulang halaman bawaan browser saat submit"],
        explanation: "preventDefault() mencegah navigasi reload bawaan sehingga skrip dapat memproses formulir secara asinkron.",
      },
    ),
  ],
  "lesson-js-variables": [
    q(
      "js-variables-1",
      0,
      {
        prompt: "When should you choose const instead of let?",
        options: ["Whenever the variable binding should not be reassigned", "Only for numbers, never arrays", "Only outside functions"],
        explanation: "Default to const for clear intent; switch to let only when reassignment is explicitly needed.",
      },
      {
        prompt: "Kapan sebaiknya memilih const dibanding let?",
        options: ["Saat referensi variabel tersebut tidak akan di-assign ulang", "Hanya untuk angka, bukan array", "Hanya di luar fungsi"],
        explanation: "Gunakan const sebagai standar, dan pakai let hanya bila nilai variabel perlu diubah ulang.",
      },
    ),
    q(
      "js-variables-2",
      1,
      {
        prompt: "Does const prevent mutating items inside an array (such as arr.push())?",
        options: ["Yes, the array becomes read-only", "No, const locks the binding, not object/array contents", "Yes, unless strict mode is off"],
        explanation: "const freezes variable reassignment, whereas object properties or array elements can still change.",
      },
      {
        prompt: "Apakah const melarang perubahan elemen di dalam sebuah array (misalnya arr.push())?",
        options: ["Ya, array langsung menjadi read-only", "Tidak, const hanya mengunci pengikatan variabelnya bukan isi objek/array", "Ya, kecuali di luar strict mode"],
        explanation: "const mencegah pengikatan ulang variabel (arr = ...), namun isi di dalam array masih bisa dimodifikasi.",
      },
    ),
  ],
  "lesson-js-types": [
    q(
      "js-types-1",
      2,
      {
        prompt: "What does the strict equality check `0 === \"0\"` return?",
        options: ["true", "undefined", "false"],
        explanation: "=== checks both type and value without implicit type coercion, so number 0 and string '0' are false.",
      },
      {
        prompt: 'Apa hasil perbandingan ketat `0 === "0"` di JavaScript?',
        options: ["true", "undefined", "false"],
        explanation: "Operator === membandingkan tipe data dan nilai tanpa konversi otomatis sehingga hasilnya false.",
      },
    ),
    q(
      "js-types-2",
      0,
      {
        prompt: "Why prefer === over == in modern JavaScript?",
        options: ["Avoids surprising type coercion edge cases", "Runs asynchronously", "Supports regex matching directly"],
        explanation: "Strict equality prevents hard-to-spot coercion bugs such as '' == 0 evaluating to true.",
      },
      {
        prompt: "Mengapa operator === lebih disarankan dibanding == pada JavaScript modern?",
        options: ["Menghindari bug konversi tipe data otomatis yang tak terduga", "Berjalan lebih paralel", "Mendukung pencocokan regex langsung"],
        explanation: "=== menghindarkan bug konversi implisit seperti string kosong '' == 0 yang bernilai true.",
      },
    ),
  ],
  "lesson-js-functions": [
    q(
      "js-functions-1",
      1,
      {
        prompt: "What defines a pure helper function?",
        options: ["Reads global DOM elements before computing", "Returns the same output for identical inputs with zero external side effects", "Always uses async/await"],
        explanation: "Pure functions avoid hidden state mutation, making them straightforward to test and reason about.",
      },
      {
        prompt: "Apa ciri utama sebuah pure helper function (fungsi murni)?",
        options: ["Mengubah elemen DOM global setiap dipanggil", "Selalu menghasilkan keluaran sama untuk argumen sama tanpa efek samping", "Wajib memakai async/await"],
        explanation: "Fungsi murni tidak mengubah variabel di luar cakupannya sehingga mudah diuji dan diprediksi.",
      },
    ),
    q(
      "js-functions-2",
      0,
      {
        prompt: "How do default parameters behave when no argument (or undefined) is passed?",
        options: ["The parameter falls back to its specified default value", "JavaScript throws a SyntaxError", "The function converts arguments into an array"],
        explanation: "ES6 default parameter values initialize missing or undefined arguments cleanly.",
      },
      {
        prompt: "Bagaimana cara kerja parameter default saat pemanggil tidak mengirim argumen (atau mengirim undefined)?",
        options: ["Parameter otomatis memakai nilai default yang ditentukan", "JavaScript melempar SyntaxError", "Fungsi mengubah argumen menjadi array"],
        explanation: "Nilai default aktif otomatis saat argumen tidak dikirim atau bernilai undefined.",
      },
    ),
  ],
  "lesson-js-arrays": [
    q(
      "js-arrays-1",
      1,
      {
        prompt: "Which Array method returns a new array of the same length with every item transformed?",
        options: ["filter()", "map()", "forEach()"],
        explanation: "map() builds a new transformed array cleanly without mutating the source array.",
      },
      {
        prompt: "Metode Array manakah yang menghasilkan array baru berukuran sama dengan tiap elemen yang sudah diubah?",
        options: ["filter()", "map()", "forEach()"],
        explanation: "map() memetakan setiap elemen menjadi nilai baru dalam array baru tanpa mengubah array asal.",
      },
    ),
    q(
      "js-arrays-2",
      2,
      {
        prompt: "When should you choose reduce() over filter()?",
        options: ["When you only want matching elements", "When sorting strings alphabetically", "When combining all elements into a single accumulated value or summary object"],
        explanation: "reduce() folds array items cleanly into totals, grouped maps, or aggregated structures.",
      },
      {
        prompt: "Kapan metode reduce() lebih tepat digunakan dibanding filter()?",
        options: ["Saat hanya ingin menyaring elemen", "Saat mengurutkan teks alfabetis", "Saat menggabungkan seluruh elemen menjadi satu nilai atau ringkasan"],
        explanation: "reduce() meringkas isi array menjadi total angka, objek kelompok, atau hasil akumulasi.",
      },
    ),
  ],
  "lesson-js-objects": [
    q(
      "js-objects-1",
      0,
      {
        prompt: "What does `const nextUser = { ...user, role: 'user' };` achieve?",
        options: ["Creates a shallow copy of user with role updated immutably", "Deletes other keys from user", "Freezes user deeply"],
        explanation: "Object spread copies own enumerable properties into a new object without mutating the original.",
      },
      {
        prompt: "Apa fungsi kode `const nextUser = { ...user, role: 'user' };`?",
        options: ["Membuat salinan dangkal objek baru dengan properti role diperbarui tanpa mengubah user asli", "Menghapus properti lain dari user", "Mengunci seluruh objek secara permanen"],
        explanation: "Operator spread menyalin properti ke objek baru secara immutable tanpa memodifikasi objek sumber.",
      },
    ),
    q(
      "js-objects-2",
      1,
      {
        prompt: "What is object destructuring useful for?",
        options: ["Deleting unused object keys", "Extracting named properties cleanly into local variables", "Encrypting JSON payloads"],
        explanation: "Destructuring unpacks keys such as `const { title, slug } = lesson;` concisely.",
      },
      {
        prompt: "Apa kegunaan destructuring pada objek JavaScript?",
        options: ["Menghapus kunci objek yang tidak dipakai", "Mengekstrak properti objek ke variabel lokal dengan ringkas", "Mengenkripsi JSON"],
        explanation: "Destructuring seperti `const { title, slug } = lesson;` membuat pembacaan properti lebih ringkas.",
      },
    ),
  ],
  "lesson-js-dom": [
    q(
      "js-dom-1",
      1,
      {
        prompt: "Why prefer element.textContent over element.innerHTML when inserting user input?",
        options: ["textContent parses HTML tags faster", "textContent inserts plain text safely without executing injected HTML/scripts", "innerHTML only accepts numbers"],
        explanation: "Using textContent neutralizes HTML/script injection payloads cleanly by treating input strictly as text.",
      },
      {
        prompt: "Mengapa textContent jauh lebih aman daripada innerHTML saat menampilkan teks input pengguna?",
        options: ["textContent merender tag HTML lebih cepat", "textContent memperlakukan input sebagai teks murni sehingga mencegah eksekusi skrip XSS", "innerHTML hanya menerima angka"],
        explanation: "textContent tidak mem-parsing string sebagai HTML sehingga menutup celah injeksi skrip.",
      },
    ),
    q(
      "js-dom-2",
      0,
      {
        prompt: "What does document.querySelector() return if no matching element exists?",
        options: ["null", "An empty array []", "Throws a TypeError immediately"],
        explanation: "Always guard against null before accessing properties on querySelector() results.",
      },
      {
        prompt: "Apa nilai kembalian document.querySelector() jika tidak ada elemen yang cocok?",
        options: ["null", "Array kosong []", "Langsung melempar TypeError"],
        explanation: "Periksa hasil querySelector() sebelum mengakses propertinya karena nilainya bisa null.",
      },
    ),
  ],
  "lesson-js-delegation": [
    q(
      "js-delegation-1",
      2,
      {
        prompt: "How does event delegation efficiently handle clicks across 100 list items?",
        options: ["Creates 100 timers", "Disables event bubbling", "Attaches one listener on the parent and checks event.target.closest()"],
        explanation: "Delegation relies on event bubbling to inspect which matching child triggered the event on one shared listener.",
      },
      {
        prompt: "Bagaimana cara delegasi event menangani klik pada 100 item daftar secara efisien?",
        options: ["Memasang 100 timer", "Mematikan event bubbling", "Memasang satu listener di induk lalu mengecek event.target.closest()"],
        explanation: "Delegasi memanfaatkan perambatan event (bubbling) sehingga cukup satu listener untuk banyak anak dinamis.",
      },
    ),
    q(
      "js-delegation-2",
      0,
      {
        prompt: "What happens if a child button contains an icon <span> and the user clicks the icon?",
        options: ["event.target is the <span>, whereas event.target.closest('button') finds the button", "Click does not bubble at all", "closest() returns document.body"],
        explanation: "Always resolve interactive targets with .closest(...) so inner SVG/span clicks match reliably.",
      },
      {
        prompt: "Apa yang terjadi saat tombol berisi ikon <span> diklik tepat di bagian ikonnya?",
        options: ["event.target menunjuk <span>, sedangkan event.target.closest('button') menemukan tombolnya", "Event klik tidak merambat", "closest() selalu mengembalikan document.body"],
        explanation: "Gunakan .closest('button') agar klik pada ikon di dalam tombol tetap terdeteksi tepat.",
      },
    ),
  ],
  "lesson-js-forms-api": [
    q(
      "js-forms-api-1",
      1,
      {
        prompt: "What is the cleanest way to collect all named field values from a <form> element in JS?",
        options: ["Read window.location.search", "new FormData(formElement)", "Scan every DOM comment node"],
        explanation: "new FormData(form) extracts values keyed cleanly by each control's name attribute.",
      },
      {
        prompt: "Cara apakah yang paling bersih untuk mengumpulkan seluruh nilai field bernama dari elemen <form>?",
        options: ["Membaca window.location.search", "new FormData(formElement)", "Memindai node komentar DOM"],
        explanation: "new FormData(form) membaca seluruh nilai input secara rapi berdasarkan atribut name masing-masing.",
      },
    ),
    q(
      "js-forms-api-2",
      0,
      {
        prompt: "Which Constraint Validation method verifies a form or input against its HTML validation attributes?",
        options: ["checkValidity() / reportValidity()", "parseJson()", "reset()"],
        explanation: "checkValidity() returns a boolean while reportValidity() also surfaces browser validation prompts.",
      },
      {
        prompt: "Metode Constraint Validation API manakah yang memeriksa keabsahan input atau formulir?",
        options: ["checkValidity() / reportValidity()", "parseJson()", "reset()"],
        explanation: "checkValidity() mengecek aturan HTML dan mengembalikan boolean, sedangkan reportValidity() menampilkan pesannya.",
      },
    ),
  ],
  "lesson-js-async": [
    q(
      "js-async-1",
      2,
      {
        prompt: "How should rejected Promises be handled cleanly inside an async function?",
        options: ["Global window.alert only", "They reject silently with return null", "Wrap awaited operations in try { ... } catch (err) { ... }"],
        explanation: "try/catch around await ensures network or async failures transition to clear error UI state.",
      },
      {
        prompt: "Bagaimana cara menangani Promise yang ditolak secara rapi di dalam fungsi async?",
        options: ["Memakai window.alert saja", "Otomatis menjadi null tanpa error", "Membungkus ekspresi await di dalam blok try { ... } catch (err) { ... }"],
        explanation: "Blok try/catch menangkap penolakan Promise sehingga aplikasi dapat menampilkan pesan error dengan aman.",
      },
    ),
    q(
      "js-async-2",
      0,
      {
        prompt: "When two independent async fetches do not depend on each other, how can you run them concurrently?",
        options: ["Promise.all([fetchA(), fetchB()])", "Nested setTimeout calls", "await fetchA() strictly before starting fetchB()"],
        explanation: "Promise.all runs independent promises in parallel, cutting total round-trip wait time.",
      },
      {
        prompt: "Jika dua permintaan async saling bebas dan tidak bergantung satu sama lain, bagaimana cara menjalankannya paralel?",
        options: ["Promise.all([fetchA(), fetchB()])", "setTimeout bertingkat", "await fetchA() baru memulai fetchB()"],
        explanation: "Promise.all menjalankan beberapa Promise secara bersamaan sehingga total waktu tunggu lebih singkat.",
      },
    ),
  ],
  "lesson-js-fetch": [
    q(
      "js-fetch-1",
      1,
      {
        prompt: "Does fetch() automatically reject its Promise on HTTP 404 or 500 responses?",
        options: ["Yes, every 4xx/5xx rejects", "No, you must check response.ok / response.status", "Only on POST requests"],
        explanation: "fetch() resolves normally for HTTP error statuses, so always check if (!response.ok) cleanly.",
      },
      {
        prompt: "Apakah fungsi fetch() otomatis melempar error Promise saat menerima status HTTP 404 atau 500?",
        options: ["Ya, semua status 4xx/5xx langsung reject", "Tidak, kita harus memeriksa properti response.ok / response.status", "Hanya berlaku pada method POST"],
        explanation: "fetch() hanya reject pada gangguan jaringan, sehingga pengecekan !response.ok wajib dilakukan.",
      },
    ),
    q(
      "js-fetch-2",
      0,
      {
        prompt: "Which method parses a JSON HTTP response body into JavaScript values asynchronously?",
        options: ["await response.json()", "JSON.stringify(response)", "response.textSync()"],
        explanation: "response.json() reads the response stream and resolves with the parsed JSON structure.",
      },
      {
        prompt: "Metode apakah yang membaca body respons JSON menjadi objek JavaScript secara asinkron?",
        options: ["await response.json()", "JSON.stringify(response)", "response.textSync()"],
        explanation: "response.json() mem-parsing aliran respons JSON menjadi nilai JavaScript.",
      },
    ),
  ],
  "lesson-js-modules-storage": [
    q(
      "js-modules-1",
      2,
      {
        prompt: "Why should sensitive auth session tokens live in HttpOnly cookies rather than localStorage?",
        options: ["localStorage is smaller than cookies", "Cookies run CSS transitions faster", "JavaScript on the page cannot read HttpOnly cookies, limiting XSS impact"],
        explanation: "Storing tokens in localStorage exposes them to any script on the page, whereas HttpOnly cookies shield them.",
      },
      {
        prompt: "Mengapa token autentikasi sensitif sebaiknya disimpan di HttpOnly cookie bukan di localStorage?",
        options: ["Ukuran localStorage sangat terbatas", "Cookie lebih cepat merender CSS", "JavaScript di halaman tidak bisa membaca HttpOnly cookie sehingga aman dari XSS"],
        explanation: "Data di localStorage dapat dibaca oleh JavaScript apa pun di halaman, sedangkan HttpOnly cookie terlindungi.",
      },
    ),
    q(
      "js-modules-2",
      0,
      {
        prompt: "What happens if JSON.parse(localStorage.getItem(key)) runs on corrupted string data without try/catch?",
        options: ["Throws a SyntaxError and can crash UI rendering", "Returns empty object automatically", "Clears browser cookies"],
        explanation: "Wrap JSON parsing of storage data in try/catch with safe fallbacks because storage values can be edited or stale.",
      },
      {
        prompt: "Apa risiko jika JSON.parse(localStorage.getItem(key)) dijalankan pada teks rusak tanpa blok try/catch?",
        options: ["Melempar SyntaxError yang bisa menghentikan render UI", "Otomatis mengembalikan objek kosong", "Menghapus cookie browser"],
        explanation: "Selalu bungkus pembacaan storage dan JSON.parse dalam try/catch dengan nilai fallback aman.",
      },
    ),
  ],
};

export function hasLessonQuiz(lessonId: string): boolean {
  return lessonId in LESSON_QUIZZES;
}

export function getLessonQuiz(
  lessonId: string,
  locale: Locale,
): LessonQuizView | null {
  const items = LESSON_QUIZZES[lessonId];
  if (!items || items.length === 0) return null;

  const passThreshold = Math.max(1, Math.ceil(items.length * 0.7));
  return {
    lessonId,
    passThreshold,
    questions: items.map((item) => {
      const content = locale === "id" ? item.idLang : item.en;
      return {
        id: item.id,
        prompt: content.prompt,
        options: content.options,
        correctIndex: item.correctIndex,
        explanation: content.explanation,
      };
    }),
  };
}

export function gradeLessonQuiz(
  lessonId: string,
  locale: Locale,
  answers: Record<string, number>,
): GradedLessonQuizResult | null {
  const quiz = getLessonQuiz(lessonId, locale);
  if (!quiz) return null;

  let score = 0;
  const sanitizedAnswers: Record<string, number> = {};
  const results: GradedQuizQuestionResult[] = [];

  for (const question of quiz.questions) {
    const rawChoice = answers[question.id];
    const validChoice =
      typeof rawChoice === "number" &&
      Number.isInteger(rawChoice) &&
      rawChoice >= 0 &&
      rawChoice < question.options.length
        ? rawChoice
        : null;

    if (validChoice !== null) {
      sanitizedAnswers[question.id] = validChoice;
    }

    const correct = validChoice === question.correctIndex;
    if (correct) score += 1;

    results.push({
      questionId: question.id,
      selectedIndex: validChoice,
      correctIndex: question.correctIndex,
      correct,
      explanation: question.explanation,
    });
  }

  return {
    lessonId,
    score,
    totalQuestions: quiz.questions.length,
    passThreshold: quiz.passThreshold,
    passed: score >= quiz.passThreshold,
    sanitizedAnswers,
    results,
  };
}
