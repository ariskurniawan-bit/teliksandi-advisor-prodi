# Teliksandi Advisor & Prodi (`teliksandi_advisor_prodi`)

> **Plugin EPrints `3.3.x` & `3.4.x` khusus Perguruan Tinggi Indonesia (Standar RAMA Repository Kemdiktisaintek & PDDikti) yang patuh UU PDP No. 27/2022.**

![EPrints](https://img.shields.io/badge/EPrints-3.3.x%20%7C%203.4.x-0b2e59)
![RAMA Ready](https://img.shields.io/badge/RAMA%20Repository-PDDikti%20Standard-f5b800)
![Privacy](https://img.shields.io/badge/UU%20PDP-No.%2027%2F2022%20Compliant-16a34a)
![License](https://img.shields.io/badge/License-GPL--3.0-blue)

- **Versi:** `1.0.0`
- **Kompatibilitas:** **EPrints `3.3.x` & `3.4.x`** (diuji penuh pada EPrints `3.4.7`, Perl `5.38`, MySQL `8.0`, Apache `2.4`)
- **Bahasa Antarmuka:** **Dwibahasa (Bahasa Indonesia & English)** — tombol ganti bahasa 1-klik
- **Pengembang:** Aris Kurniawan — UPT Perpustakaan Universitas Jenderal Soedirman (UNSOED)
- **Repositori:** https://github.com/ariskurniawan-bit/teliksandi-advisor-prodi
- **Lisensi:** GNU General Public License v3.0 (GPL-3.0)

---

## Bahasa Indonesia

### Latar Belakang & Kesesuaian RAMA Repository
Repositori perguruan tinggi Indonesia yang terhubung ke **RAMA Repository (Kemdiktisaintek)** dan **SINTA** memerlukan format metadata standar agar proses *harvesting* OAI-PMH berjalan bersih dan akurat:
- **`Contributors` (Dosen Pembimbing):** menyimpan pengenal 10 digit berprefix standar (`nidn00...`, atau opsi `nidk88...` / `nup99...`).
- **`Department` (Program Studi):** menyimpan kode resmi PDDikti berformat **`KODEPRODI{kode}#{nama}`** (contoh: `KODEPRODI11201#Kedokteran`).

**`Teliksandi Advisor & Prodi`** menghilangkan salah ketik mahasiswa/editor, menyediakan analitik beban bimbingan & **LKPS akreditasi BAN-PT/LAM (`TS-2..TS`)**, serta menghadirkan **Peta Kepakaran Dosen interaktif bergaya VOSviewer** untuk publik tanpa melanggar **UU PDP No. 27/2022**.

> **Catatan Data:** Paket rilis GitHub & EPrints Bazaar ini dikirim **100% kosong** (tanpa data dosen/prodi milik institusi pengembang maupun kredensial apa pun). Setiap kampus mengimpor data PDDikti & dosen masing-masing menggunakan menu Admin atau template di folder `examples/`.

### Fitur Utama
1. **Manajemen Master Data CRUD & Impor/Ekspor CSV (`Admin → Config Tools → Teliksandi Advisor & Prodi`)**
   - Tambah, edit, nonaktifkan, hapus, impor CSV, dan ekspor CSV untuk **Master Program Studi (PDDikti)** dan **Master Dosen Pembimbing (NIDN/NIDK/NUP)**.
   - **Autocomplete Prodi di Form Admin Dosen** dengan dukungan **ketik manual bebas** bagi dosen luar kampus atau praktisi.
   - Deteksi otomatis tabrakan/konflik NIDN (1 NIDN dipakai 2 nama berbeda ditandai `conflict` agar tidak menimpa data).
2. **Autocomplete Live-Search di Form Unggah & Review (`stage=core`)**
   - **`Contributors`:** ketik nama belakang, nama depan, atau angka NIDN → klik saran untuk mengisi otomatis ketiga kolom sekaligus. Tetap **100% fleksibel** untuk diketik manual; ID 10 digit tanpa prefix dinormalisasi otomatis saat `blur`.
   - **`Department`:** combobox pencarian kode/nama prodi aktif PDDikti yang otomatis menghasilkan format standar **`KODEPRODI{kode}#{nama}`** (opsi mode `Flexible` atau `Strict`).
3. **Dasbor Analitik Internal & Audit Anomali (Khusus Admin & Editor)**
   - **Rasio beban bimbingan** per dosen dibandingkan rerata prodi (indikator beban tinggi yang dapat diatur).
   - Rincian peran **Pembimbing 1 / Pembimbing 2**, jenjang **`D3 / S1 / S2 / S3`**, serta **Preset LKPS `TS-2..TS`** (3 tahun terakhir untuk akreditasi BAN-PT/LAM).
   - **Spesialisasi subjek** setiap dosen & **ekspor CSV Excel** (terproteksi formula-injection).
   - **Audit Anomali Metadata:** mendeteksi NIDN kosong/placeholder, panjang digit salah, konflik NIDN, atau dosen belum terdaftar di master lengkap dengan tautan langsung ke halaman Edit EPrint.
   - Dilindungi autentikasi ketat: pengguna non-staf / anonim otomatis ditolak **`HTTP 403`**.
4. **Peta Kepakaran & Kolaborasi Dosen Publik (`/cgi/teliksandi_advisor_map`)**
   - Terintegrasi otomatis ke dropdown navigasi **`Browse ▾`** (di bawah `Subject Map` jika terpasang) dan sidebar Workspace staf.
   - **2 Mode Jaringan:**
     - **Klaster Dosen (`Dosen ↔ Dosen`, default):** peta kolaborasi membimbing bersama ala *Co-authorship* VOSviewer.
     - **Dosen ↔ Subjek:** memetakan kepakaran topik keilmuan (Lingkaran = Dosen, Belah ketupat = Subjek).
   - **3 Gaya Visual VOSviewer:** `Network` (10 warna klaster otomatis / warna per Prodi), `Overlay (Tahun)`, dan `Density` (heatmap).
   - **Kualitas Visual Tinggi:** kanvas Retina HiDPI, garis lengkung Bezier dengan sorot *hover*, **label anti-tumpuk**, *drag node*, *tooltip*, `Pause / Reset / Dark Canvas / Fullscreen`, serta filter Prodi, Tahun, `Top N`, dan `Min Link`.
   - **Panel Inspector & Direktori Pakar (`Table View`):** klik subjek untuk mencari pakar terkait, klik mitra pembimbing untuk fokus di peta, dan daftar karya terbimbing terbaru yang terhubung ke halaman publik repositori.
   - **6 Format Ekspor Bebas PII:** `PNG High-Res (2×)`, `CSV (Excel/SPSS)`, `VOSviewer JSON (.json)`, `VOSviewer Map (map.txt)`, `VOSviewer Network (network.txt)`, dan `Gephi Graph (.gexf)`.

### Kepatuhan Privasi (UU PDP No. 27/2022) & Hak Akses
| Data / Fitur | Publik (Anonim) | Staf (`Editor`) | Administrator (`Admin`) |
| --- | :---: | :---: | :---: |
| Nama akademik, Prodi, Subjek, Kolaborasi, Karya Publik | ✅ | ✅ | ✅ |
| Peta VOSviewer & 6 Format Ekspor Publik | ✅ (0 PII) | ✅ | ✅ |
| NIDN / NIDK / NUP | ❌ Tersembunyi | ✅ | ✅ |
| NIP, Email, Gender | ❌ Tidak diekspos | ❌ | Hanya Master CSV/DB internal |
| Rasio Beban, LKPS `TS-2..TS`, Audit Anomali, CSV | ❌ `HTTP 403` | ✅ | ✅ |
| Tambah / Edit / Hapus / Impor Master Dosen & Prodi | ❌ `HTTP 403` | ❌ | ✅ |
| Pengaturan Plugin & Rebuild Cache Peta | ❌ `HTTP 403` | ❌ | ✅ |

### Panduan Instalasi
Lihat langkah instalasi lengkap (via EPrints Bazaar `.epm`, instalasi manual GitHub, impor CSV PDDikti, dan penjadwalan cron harian) di **[`INSTALL.md`](INSTALL.md)**.

### Struktur Repositori
```text
teliksandi-advisor-prodi-v1.0.0/
├── README.md                                  # Dokumentasi lengkap (ID & EN)
├── INSTALL.md                                 # Panduan instalasi langkah demi langkah
├── LICENSE                                    # Lisensi GPL-3.0
├── dist/
│   └── teliksandi_advisor_prodi-1.0.0.epm                  # Paket siap unggah EPrints Bazaar / EPM
├── examples/
│   ├── sample_prodi.csv                       # Contoh template CSV Prodi PDDikti
│   └── sample_advisors.csv                    # Contoh template CSV Master Dosen
└── src/
    └── lib/                                   # Source code lengkap (EPrints 3.3.x & 3.4.x)
```

---

## English

### Overview
**`Teliksandi Advisor & Prodi`** is a bilingual (**Bahasa Indonesia & English**) EPrints `3.3.x` & `3.4.x` suite tailored for **Indonesian Higher Education Repositories** harvesting into **RAMA Kemdiktisaintek** and complying with Indonesia's **Personal Data Protection Law (UU PDP No. 27/2022)**:
- Standardizes `Contributors` (`nidn` / `nidk` / `nup` + 10-digit ID) and `Department` (`KODEPRODI{code}#{name}`) with flexible non-locking live-search autocomplete in deposit/review forms (`stage=core`).
- Ships **100% empty** with fictional sample CSV templates (`examples/`) and full Admin CRUD + CSV Import/Export (including live Prodi autocomplete with free-text external affiliation fallback).
- Provides **Admin & Editor Analytics**: supervision workload ratio vs program average, P1/P2, `D3/S1/S2/S3`, **LKPS (`TS-2..TS`)** accreditation preset, subject specialization, anomaly audit, and formula-safe Excel CSV export (`HTTP 403` for non-staff).
- Publishes a **privacy-by-design VOSviewer-grade Expertise & Collaboration Map** (`/cgi/teliksandi_advisor_map`, auto-injected under `Browse ▾`) with `Advisor Clusters` and `Advisor ↔ Subject` modes, `Network / Overlay (Year) / Density` styles, collision-free labels, Expert Directory, and 6 PII-free exports (`PNG 2×`, `CSV`, `VOSviewer JSON/map.txt/network.txt`, `Gephi GEXF`) — exposing **zero NIDN, NIDK, NUP, NIP, or email**.

See **[`INSTALL.md`](INSTALL.md)** for full step-by-step installation instructions (Bazaar `.epm` upload or manual GitHub deployment).
