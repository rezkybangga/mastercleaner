# MasterCleaner — Aplikasi Keuangan, Kasir Nota, Pelanggan, Stok & Akuntansi

Aplikasi web full-stack responsif (HP, Tablet, Laptop, Desktop) dengan dukungan **PWA (Progressive Web App)** untuk manajemen usaha penjualan produk pembersih **MasterCleaner**.

## Fitur Utama
1. **Keluar Masuk Keuangan & Foto Struk**:
   - Catat **Pemasukan**, **Pengeluaran**, dan **Transfer antar Dompet** (Kas Tunai, Bank BCA, QRIS/E-Wallet).
   - Unggah foto struk dari **galeri** atau **ambil foto langsung dari kamera** dengan kompresi otomatis di browser.
2. **Kasir Penjualan & Cetak Nota**:
   - Buat nota penjualan multi-item dengan diskon, ongkir, pajak opsional, dan dukungan bayar lunas, DP, maupun piutang.
   - Pratinjau & cetak nota format **Thermal 58mm**, **Thermal 80mm**, atau **Invoice A4**, serta kirim ringkasan nota langsung via **WhatsApp**.
3. **Produk & Stok Pembersih**:
   - Katalog produk lengkap (SKU, kategori, satuan, HPP/modal, harga jual, stok, batas stok menipis).
   - Restok barang masuk, pengurangan stok, stock opname, dan log riwayat mutasi stok.
4. **Data Pelanggan**:
   - Direktori pelanggan (Retail, Reseller, Corporate) lengkap dengan total belanja, sisa piutang, riwayat nota, dan tombol chat WhatsApp.
5. **Akuntansi & Laporan Laba Rugi**:
   - Perhitungan otomatis **Laporan Laba Rugi** (Penjualan Kotor, Diskon, Penjualan Bersih, HPP, Laba Kotor, Beban Operasional, Laba/Rugi Bersih) + ekspor CSV & cetak.
   - **Posisi Keuangan / Neraca** dan **Jurnal Umum Double-Entry** otomatis maupun manual.
6. **UI/UX Modern Emerald Slate & PWA**:
   - Light & Dark mode anti-flash (`emoneyku_theme`).
   - Desktop collapsible sidebar + Mobile/Tablet slide drawer & Bottom Quick Navigation Bar dengan tombol `+` melayang.
   - Panel Admin (Manajemen User, Pengaturan Toko, indikator CPU & SQL Storage live) dan Panel Superadmin (Monitoring/Pantau Akun).

---

## Akun Admin Default
- **Username**: `admin` (atau email `admin@mastercleaner.id`)
- **Password**: `qwerty`
- **Role**: `superadmin`

> **Catatan Keamanan:** Setelah deploy ke production, segera ubah password default atau tambah user baru melalui menu **Manajemen User**.

---

## Panduan Setup Database TiDB Cloud Serverless (SQL)
1. Buka [TiDB Cloud](https://tidbcloud.com/) dan buat cluster **Serverless** gratis.
2. Buat database baru bernama `mastercleaner` (atau gunakan `test` sesuai URL koneksi Anda).
3. Di menu **Connect**, pilih format koneksi **Node.js / MySQL**, atur password user TiDB, lalu salin connection string `DATABASE_URL`:
   ```env
   DATABASE_URL=mysql://USERNAME:PASSWORD@gateway01.ap-southeast-1.prod.aws.tidbcloud.com:4000/mastercleaner?ssl={"rejectUnauthorized":true}
   ```
4. *(Opsional)* Anda dapat menjalankan file `database/schema.sql` di SQL Editor TiDB Cloud, atau biarkan aplikasi membuatnya otomatis saat request pertama (auto-init di `src/lib/db-init.js`).

---

## Panduan Deploy ke Vercel dari GitHub
Repository GitHub: `https://github.com/rezkybangga/mastercleaner.git`

1. Login ke [Vercel](https://vercel.com) menggunakan akun GitHub `rezkybangga`.
2. Klik **Add New Project** → pilih repository `rezkybangga/mastercleaner`.
3. Di bagian **Environment Variables**, tambahkan:
   - `DATABASE_URL` = Connection string TiDB Cloud Anda
   - `JWT_SECRET` = String acak panjang (minimal 32 karakter) untuk keamanan cookie sesi
4. Klik **Deploy**. Aplikasi siap diakses di HP, tablet, laptop, maupun desktop serta dapat di-install sebagai PWA.

---

## Menjalankan Secara Lokal
```bash
npm install
cp .env.example .env
# Isi DATABASE_URL di .env
npm run dev
```
Buka `http://localhost:3000`.
