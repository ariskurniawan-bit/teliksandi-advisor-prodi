# Panduan Instalasi — Teliksandi Advisor & Prodi v1.0.0

Panduan lengkap pemasangan plugin **Teliksandi Advisor & Prodi** (`teliksandi_advisor_prodi`) pada **EPrints `3.3.x`** (umumnya `/usr/share/eprints3`) maupun **EPrints `3.4.x`** (`/opt/eprints3` atau `/usr/share/eprints3`).

> **Catatan keamanan:** Selalu lakukan *backup* database dan konfigurasi arsip sebelum memasang plugin baru di server produksi. Plugin ini **100% non-destruktif** (tidak menghapus atau mengubah data `eprint` yang sudah ada).

---

## 1. Prasyarat & Kompatibilitas
- **EPrints:** `3.3.x` (termasuk `3.3.16`) atau `3.4.x` (diuji penuh pada `3.4.7`)
- **Web Server:** Apache `2.4` dengan `mod_perl2`
- **Database:** MySQL `5.7` / `8.0` atau MariaDB `10.x` (tabel `teliksandi_ap_*` dibuat otomatis saat plugin pertama kali dibuka)
- **Modul Perl standar EPrints:** `DBI`, `JSON`, `Encode`, `POSIX`

Tentukan dua variabel berikut sesuai server Anda:
- `<EPRINTS_ROOT>`: path instalasi EPrints (mis. `/usr/share/eprints3` atau `/opt/eprints3`)
- `<REPOID>`: ID arsip repositori Anda (mis. `eprints`, `repository`, atau nama folder di dalam `<EPRINTS_ROOT>/archives/`)

---

## 2. Metode A — Instalasi via EPrints Bazaar / Upload `.epm` (Disarankan)
1. Unduh file **`dist/teliksandi_advisor_prodi-1.0.0.epm`** dari halaman Releases GitHub (atau langsung dari EPrints Bazaar).
2. Login sebagai **Administrator** EPrints, lalu buka **Admin → System Tools → EPM (EPrints Bazaar) → Upload** (atau tab *Available*).
3. Unggah file **`teliksandi_advisor_prodi-1.0.0.epm`**, lalu klik **Enable**.
4. Lanjutkan ke **Langkah 4 (Regenerasi Aset Statis & Reload Apache)**.

---

## 3. Metode B — Instalasi Manual dari GitHub
Jika menu Bazaar tidak digunakan atau Anda memasang via terminal SSH:

```bash
# 1. Ekstrak paket rilis
unzip teliksandi-advisor-prodi-v1.0.0.zip
cd teliksandi-advisor-prodi-v1.0.0

# 2. Salin seluruh file plugin ke <EPRINTS_ROOT>/lib/
sudo cp -r src/lib/* <EPRINTS_ROOT>/lib/

# 3. Atur kepemilikan dan izin file (non-group-writable untuk keamanan kode Perl/CGI)
sudo chown -R eprints:eprints <EPRINTS_ROOT>/lib/plugins/EPrints/Plugin/Teliksandi/AdvisorProdi.pm \
  <EPRINTS_ROOT>/lib/plugins/EPrints/Plugin/Screen/Admin/TeliksandiAdvisorProdi.pm \
  <EPRINTS_ROOT>/lib/plugins/EPrints/Plugin/Screen/EPMC/TeliksandiAdvisorProdi.pm \
  <EPRINTS_ROOT>/lib/epm/teliksandi_advisor_prodi \
  <EPRINTS_ROOT>/lib/static/images/epm/teliksandi_advisor_prodi.png
sudo find <EPRINTS_ROOT>/lib/epm/teliksandi_advisor_prodi -type f -exec chmod 644 {} +
sudo chmod 755 <EPRINTS_ROOT>/lib/epm/teliksandi_advisor_prodi/cgi/* <EPRINTS_ROOT>/lib/epm/teliksandi_advisor_prodi/bin/*
sudo chmod 644 <EPRINTS_ROOT>/lib/plugins/EPrints/Plugin/Teliksandi/AdvisorProdi.pm \
  <EPRINTS_ROOT>/lib/plugins/EPrints/Plugin/Screen/Admin/TeliksandiAdvisorProdi.pm \
  <EPRINTS_ROOT>/lib/plugins/EPrints/Plugin/Screen/EPMC/TeliksandiAdvisorProdi.pm

# 4. Aktifkan plugin melalui CLI EPM (sebagai user eprints)
sudo -u eprints <EPRINTS_ROOT>/bin/epm enable <REPOID> teliksandi_advisor_prodi
```

---

## 4. Regenerasi Aset Statis & Reload Apache
Jalankan perintah ini setelah Metode A atau B:

```bash
sudo -u eprints <EPRINTS_ROOT>/bin/generate_static <REPOID> --quiet
sudo -u eprints <EPRINTS_ROOT>/bin/epadmin test <REPOID>
sudo systemctl reload apache2
```
Pastikan output `epadmin test` menampilkan **`Everything seems OK.`**.

*(Catatan: untuk Apache di RHEL/Rocky Linux gunakan `sudo systemctl reload httpd`.)*

---

## 5. Pengaturan Awal & Impor Data Master (RAMA / PDDikti)
Karena paket rilis dikirim **100% kosong**, ikuti langkah ini agar autocomplete dan analitik aktif:

1. Login sebagai **Administrator**, buka **Admin → Config Tools → Teliksandi Advisor & Prodi**.
2. Buka tab **Pengaturan** (*Settings*):
   - **Public Map Enabled:** `Yes` (atau `No` jika ingin menyembunyikan peta publik).
   - **ID Prefix Mode:**
     - `nidn for all 10-digit IDs (UNSOED/RAMA)` — **direkomendasikan jika data historis repositori memakai prefix `nidn` untuk semua ID 10 digit**.
     - `Auto nidn / nidk (88*) / nup (99*)` — otomatis membedakan awalan NIDN, NIDK, dan NUP sesuai PDDikti.
   - **Department Field Mode:**
     - `Flexible` (disarankan: mahasiswa/editor tetap dapat mengetik manual bila perlu).
     - `Strict` (wajib memilih dari daftar Master Prodi).
   - **Overload Ratio Threshold:** default `1.5` (dosen dengan beban ≥ `1.5×` rerata prodi ditandai beban tinggi).
   - Klik **Simpan**.
3. Buka tab **Master Prodi** → klik **Impor CSV** (format kolom mengikuti `examples/sample_prodi.csv`):
   ```csv
   kode_prodi,nama_prodi,status,jenjang,akreditasi,fakultas
   11201,Kedokteran Contoh,Aktif,S1,Unggul,Fakultas Kedokteran
   ```
   *(Hanya prodi berstatus **`Aktif`** yang muncul di dropdown input `Department` agar prodi lama/tutup tetap aman secara historis.)*
4. Buka tab **Master Dosen** → klik **Impor CSV** (format kolom mengikuti `examples/sample_advisors.csv`) atau klik **`+ Tambah Dosen`**:
   ```csv
   NIDN/NUP,Nama Dosen,NIP,Program Studi
   0001018001,Dr. Budi Contoh Satu,198001012005011001,Kedokteran Contoh (S1)
   ```
   - Saat menambah dosen manual, kolom **Prodi** otomatis menampilkan saran dari Master Prodi dan tetap boleh diketik manual untuk **dosen luar/praktisi**.

---

## 6. Membangun Cache Peta Kepakaran Publik & Cron Harian
Peta publik membaca file JSON ter-cache (`<EPRINTS_ROOT>/archives/<REPOID>/var/teliksandi_advisor_map_cache.json`) yang **bebas PII** sehingga loading cepat dan aman dari query berat.

```bash
# 1. Bangun cache peta publik pertama kali
sudo -u eprints <EPRINTS_ROOT>/archives/<REPOID>/bin/generate_teliksandi_advisor_map <REPOID> --verbose

# 2. (Opsional tapi disarankan) Jadwalkan rebuild otomatis harian pukul 03:45
echo "45 3 * * * eprints <EPRINTS_ROOT>/archives/<REPOID>/bin/generate_teliksandi_advisor_map <REPOID> >/dev/null 2>&1" | sudo tee /etc/cron.d/eprints-teliksandi-advisor-map > /dev/null
sudo chmod 644 /etc/cron.d/eprints-teliksandi-advisor-map
```
*(Ganti `<EPRINTS_ROOT>` dan `<REPOID>` dengan path & ID arsip asli Anda. Admin juga bisa memicu pembaruan manual kapan saja lewat tombol **Bangun Ulang Peta Publik** di tab **Pengaturan**.)*

---

## 7. Verifikasi Pasca-Instalasi
1. Buka halaman depan repositori, tekan **`Ctrl + Shift + R`**, lalu cek dropdown **`Browse ▾`** → muncul **`Peta Kepakaran Dosen`** (atau **`Advisor Expertise Map`**).
2. Buka **`https://DOMAIN_ANDA/cgi/teliksandi_advisor_map`**:
   - Pastikan tampil **Klaster Dosen (`Dosen ↔ Dosen`)** dan tombol pindah ke **`Dosen ↔ Subjek`**, **`Overlay (Tahun)`**, **`Density`**, serta **`Direktori Pakar`**.
   - Pastikan **tidak ada NIDN, NIDK, NUP, NIP, atau email** di tampilan peta maupun hasil ekspor CSV/JSON.
3. Pastikan akses anonim ke endpoint internal ditolak **`HTTP 403`**:
   ```bash
   curl -s -o /dev/null -w "lookup=%{http_code}\n" "https://DOMAIN_ANDA/cgi/teliksandi_advisor_lookup?type=advisor&q=a"
   curl -s -o /dev/null -w "analytics=%{http_code}\n" "https://DOMAIN_ANDA/cgi/teliksandi_advisor_analytics_data?action=summary"
   ```
4. Login sebagai Editor/Admin, buka form edit koleksi (`stage=core`) → ketik minimal 2 huruf pada kolom `Contributors` dan klik kolom `Department` untuk memastikan saran autocomplete muncul.

---

## 8. Pembaruan (Upgrade) & Penghapusan (Uninstall)
- **Upgrade:** unggah file `.epm` versi terbaru (atau timpa file di `<EPRINTS_ROOT>/lib/`), lalu jalankan `generate_static`, `epadmin test`, dan `systemctl reload apache2`. Tabel `teliksandi_ap_*` dan data master Anda **tetap utuh**.
- **Uninstall (non-destruktif):**
  ```bash
  sudo -u eprints <EPRINTS_ROOT>/bin/epm disable <REPOID> teliksandi_advisor_prodi
  sudo -u eprints <EPRINTS_ROOT>/bin/generate_static <REPOID> --quiet
  sudo systemctl reload apache2
  sudo rm -f /etc/cron.d/eprints-teliksandi-advisor-map
  ```
  *(Data pada `eprint` asli tidak disentuh sama sekali.)*

---

## 9. Troubleshooting Cepat
- **Menu `Browse ▾` atau peta versi lama masih tampil:** jalankan `generate_static <REPOID> --quiet` lalu tekan **`Ctrl + Shift + R`** di browser.
- **Autocomplete dosen kosong:** pastikan sudah mengimpor data di tab **Master Dosen** dan status dosen `active_flag = 1`.
- **Peta publik kosong / pesan gagal memuat JSON:** jalankan perintah `generate_teliksandi_advisor_map <REPOID> --verbose` dan periksa izin tulis folder `<EPRINTS_ROOT>/archives/<REPOID>/var/` milik `eprints:eprints`.
- **Error `Permission denied` saat menjalankan CGI:** pastikan seluruh file di `cgi/` dan `bin/` memiliki izin `0755` dan dimiliki oleh `eprints:eprints`.

---

## Quick English Summary
1. Upload `dist/teliksandi_advisor_prodi-1.0.0.epm` via **Admin → EPM → Upload** and click **Enable** (or copy `src/lib/*` to `<EPRINTS_ROOT>/lib/`, `chown -R eprints:eprints`, `chmod 755` on `cgi/*` & `bin/*`, then run `epm enable <REPOID> teliksandi_advisor_prodi`).
2. Run `generate_static <REPOID> --quiet`, `epadmin test <REPOID>`, and reload Apache.
3. Open **Admin → Config Tools → Teliksandi Advisor & Prodi** to import your Study Programs & Advisors (see `examples/`).
4. Build the initial PII-free public map cache via `archives/<REPOID>/bin/generate_teliksandi_advisor_map <REPOID> --verbose` and optionally add a daily cron in `/etc/cron.d/`.
5. Verify anonymous calls to `/cgi/teliksandi_advisor_lookup` and `/cgi/teliksandi_advisor_analytics_data` return `HTTP 403`.
