### Rilis Perdana `v1.0.0` (EPrints `3.3.x` & `3.4.x`)
Plugin dwibahasa (**Bahasa Indonesia & English**) khusus repositori perguruan tinggi Indonesia yang terintegrasi dengan standar **RAMA Repository (Kemdiktisaintek)** dan **PDDikti**, serta patuh **UU PDP No. 27/2022**.

#### Fitur Utama
- **Master Data CRUD + Impor/Ekspor CSV (dikirim 100% kosong):** kelola data dinamis **Program Studi (PDDikti)** dan **Dosen Pembimbing (NIDN/NIDK/NUP)**, lengkap dengan deteksi konflik NIDN dan **autocomplete Prodi di form Admin Dosen** (mendukung ketik manual untuk dosen luar/praktisi).
- **Autocomplete Live-Search di Form Unggah & Review (`stage=core`):**
  - `Contributors`: cari berdasarkan nama atau NIDN → otomatis mengisi Nama Belakang, Nama Depan, & NIDN/NIDK (tetap fleksibel diketik manual).
  - `Department`: combobox pencarian kode/nama prodi aktif PDDikti berformat standar **`KODEPRODI{kode}#{nama}`**.
- **Analitik Beban Bimbingan & Audit Anomali (Khusus Admin & Editor, non-staf `HTTP 403`):** rasio vs rerata prodi, P1/P2, jenjang `D3/S1/S2/S3`, **preset LKPS `TS-2..TS`**, spesialisasi subjek, audit anomali metadata, dan ekspor CSV Excel aman.
- **Peta Kepakaran & Kolaborasi Publik Bergaya VOSviewer (`/cgi/teliksandi_advisor_map`):**
  - Auto-link di dropdown **`Browse ▾`** dan sidebar Workspace staf.
  - 2 mode grafik (**Klaster Dosen `Dosen ↔ Dosen`** & **`Dosen ↔ Subjek`**) + 3 gaya visual (**`Network`**, **`Overlay Tahun`**, **`Density Heatmap`**).
  - Kanvas Retina HiDPI, garis lengkung Bezier, label anti-tumpuk, *tooltip*, `Inspector`, **Direktori Pakar**, dan **6 format ekspor bebas PII** (`PNG 2×`, `CSV`, `VOSviewer JSON`, `map.txt`, `network.txt`, `Gephi GEXF`).
  - **Patuh UU PDP No. 27/2022:** **0 NIDN, 0 NIDK, 0 NUP, 0 NIP, 0 email** di cache maupun ekspor publik.

#### Isi Paket
- `teliksandi_advisor_prodi-1.0.0.epm` — paket siap unggah ke **Admin → EPM → Upload**
- `teliksandi-advisor-prodi-v1.0.0.zip` — repositori lengkap berisi `README.md`, `INSTALL.md`, `LICENSE`, `examples/` (template CSV kosong), `dist/`, dan `src/lib/`

#### Panduan Instalasi
Lihat file **`INSTALL.md`** di dalam repositori untuk panduan langkah demi langkah (Metode Bazaar `.epm`, instalasi manual GitHub, impor CSV PDDikti, dan penjadwalan cron harian).
