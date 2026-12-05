# Fursapedia

Portal edukasi dan direktori broker berizin di Indonesia. Dibangun dengan
[EmDash](https://emdashcms.com) (Astro) dan berjalan di Node.js dengan SQLite
serta penyimpanan file lokal.

## Halaman

| Halaman | Route |
|---|---|
| Beranda / direktori broker | `/` |
| Semua edukasi | `/edukasi` |
| Detail edukasi | `/edukasi/:slug` |
| Arsip kategori | `/:kategori` |
| Arsip tag | `/tag/:slug` |
| Halaman penulis | `/penulis/:slug` |
| Profil broker | `/broker/:slug` |
| Pencarian | `/cari?q=` |
| RSS | `/rss.xml` |
| Sitemap | `/sitemap.xml` |
| Halaman statis | `/:slug` (contoh `/tentang-kami`) |

URL lama tetap diarahkan secara permanen: `/berita` → `/edukasi`,
`/berita/:slug` → `/edukasi/:slug`, `/posts` → `/edukasi`, `/posts/:slug` →
`/edukasi/:slug`, `/kategori/:slug` → `/:kategori`, `/category/:slug` →
`/:kategori`, `/tentang` → `/tentang-kami`, dan `/about` → `/tentang-kami`.

## Fitur edukasi

- Koleksi `posts` dengan deck, gambar utama, kredit gambar, jenis konten,
  artikel utama, FAQ, dan sumber/referensi.
- Bylines untuk penulis, kategori hierarkis, dan tag.
- Halaman artikel dengan breadcrumb pill, daftar isi di atas artikel, estimasi
  waktu baca, sidebar Broker Teratas, artikel terkait di bawah, berbagi sosial,
  komentar, dan newsletter.
- SEO: canonical, Open Graph/Twitter, JSON-LD, RSS, dan sitemap.
- Pencarian, arsip kategori/tag/penulis, serta pagination berbasis cursor.
- Kategori edukasi: Forex (`/forex`), Saham (`/saham`), Crypto (`/crypto`),
  dan Komoditas & Aset Lain (`/komoditas`).
- Newsletter memakai Brevo (opsional; lihat environment di bawah).

## Menjalankan lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:4321`. Untuk mengisi database lokal dari seed:

```bash
# sekali saja, dari root repo
npx emdash seed seed/seed.json --database data.db --uploads-dir uploads --content
```

Atau buka `http://localhost:4321/_emdash/api/setup/dev-bypass` untuk membuat
admin pengembangan dan menerapkan seed.

Variabel lokal yang dipakai saat menjalankan server:

```bash
DATABASE_PATH=/absolute/path/to/data.db
UPLOADS_PATH=/absolute/path/to/uploads
EMDASH_SITE_URL=http://localhost:4321
```

## Environment produksi

| Variabel | Keterangan |
|---|---|
| `EMDASH_ENCRYPTION_KEY` | Kunci enkripsi EmDash |
| `EMDASH_SITE_URL` | `https://fursapedia.com` |
| `DATABASE_PATH` | Path SQLite persisten, di luar folder deploy |
| `UPLOADS_PATH` | Folder upload persisten, di luar folder deploy |
| `BREVO_API_KEY` | API key Brevo untuk newsletter (opsional) |
| `BREVO_LIST_ID` | ID list Brevo tujuan pendaftaran (opsional) |

Jangan menyimpan nilai secret di repo atau di file yang ikut ter-commit.

## Upgrade produksi

Seed hanya diterapkan otomatis saat instalasi pertama. Untuk database yang
sudah berjalan, gunakan dua seed upgrade berikut **setelah backup** database
dan folder upload:

```bash
# 1. Schema edukasi, kategori, tag, byline, menu, dan redirect.
npx emdash seed seed/upgrade-news.json \
  --database /path/persisten/emdash.db \
  --uploads-dir /path/persisten/uploads \
  --on-conflict=update --content

# 2. Halaman statis baru. Seed ini hanya menambah halaman yang belum ada.
npx emdash seed seed/upgrade-pages.json \
  --database /path/persisten/emdash.db \
  --uploads-dir /path/persisten/uploads \
  --on-conflict=skip --content
```

`upgrade-news.json` tidak berisi contoh artikel berita, sehingga konten
redaksi yang sudah ada tidak ditimpa. `upgrade-pages.json` memakai
`--on-conflict=skip`, jadi halaman yang sudah ada juga tidak diubah.

Setelah upgrade, restart aplikasi dan verifikasi `/edukasi`, `/forex`, `/saham`,
`/crypto`, `/komoditas`, `/tentang-kami`, `/rss.xml`, dan `/sitemap.xml`.

## Struktur penting

| Path | Isi |
|---|---|
| `src/pages/edukasi/` | Arsip dan detail edukasi |
| `src/pages/kategori/`, `src/pages/tag/`, `src/pages/penulis/` | Arsip kategori (root), tag, dan penulis |
| `src/components/news/` | Kartu berita, TOC, share, newsletter |
| `src/layouts/News.astro` | Layout halaman berita |
| `src/lib/news.ts` | Query, formatting, SEO, dan helper berita |
| `src/styles/news.css` | Desain modul berita |
| `seed/seed.json` | Schema + konten demo untuk instalasi baru |
| `seed/upgrade-news.json` | Upgrade schema/navigasi untuk database yang sudah ada |
| `seed/upgrade-pages.json` | Penambahan halaman statis tanpa menimpa konten |
