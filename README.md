# 🏥 JagaRaga — Sistem Informasi Klinik & Janji Temu Dokter

> *"Jaga Ragamu, maka Sehat menantimu"*

**JagaRaga** adalah aplikasi web sistem informasi pelayanan klinik dan penjadwalan janji temu dokter berbasis **Next.js (App Router)**, **TypeScript**, dan **MySQL (Prisma ORM)**. Aplikasi ini dirancang untuk memangkas waktu tunggu pasien di ruang tunggu klinik melalui pemetaan kursi antrean interaktif 2.5D ringan, estimasi jam panggil otomatis, serta jalur prioritas darurat (IGD).

Proyek ini dikembangkan sebagai implementasi terpadu mata kuliah **Pemrograman Web** dan **Sistem Multimedia**.

---

## ✨ Fitur Utama

### Portal Pasien (`/`)
- **🔐 Autentikasi & Manajemen Sesi Aman**
  - Registrasi dan login pasien maupun admin klinik menggunakan **JWT (`jose`)** berbasis *HTTP-only cookie* (`jagaraga_session`).
- **📊 Dashboard Informasi Pasien (`/`)**
  - Ringkasan identitas pasien & Nomor Rekam Medis (`RM-xxxx`) otomatis, status antrean aktif, dan jumlah kunjungan selesai.
  - Banner pemberitahuan ringkas (dapat disembunyikan) untuk **Catatan Pemeriksaan Dokter** maupun **Informasi Pembatalan Admin**, lengkap dengan modal detail.
  - Tab **Tiket Aktif** dan **Riwayat & Batal** yang dilengkapi filter status (**Semua / Selesai / Batal**) serta filter per **Poliklinik / IGD**.
  - Fitur **Hapus Riwayat** untuk membersihkan daftar kunjungan yang sudah selesai atau dibatalkan.
- **🪑 Pendaftaran Janji Temu 3 Langkah & Denah Kursi 2.5D (`/booking`)**
  - Alur *wizard* bertahap: **Pilih Tanggal & Poliklinik → Pilih Dokter Praktik → Denah Ruang Tunggu**.
  - Visualisasi denah kursi ruang tunggu 2.5D interaktif (transisi ringan *Framer Motion*) lengkap dengan kalkulasi estimasi jam panggil per kursi.
  - **Mode Cepat (*Quick Book*):** Otomatis mengamankan nomor kursi kosong paling awal dalam satu klik.
- **🎫 Tiket Antrean Digital & QR Code**
  - Penerbitan kartu antrean digital lengkap dengan kode booking unik, QR Code validasi, dan fitur pembatalan mandiri yang otomatis membuka kembali slot kursi.
- **🚨 Jalur Cepat Darurat / IGD (*Fast-Track Emergency*)**
  - Tombol darurat 1-klik yang langsung meneruskan keluhan kritis ke dokter jaga IGD tanpa melalui antrean kursi reguler.

### Dashboard Admin Klinik (`/admin`)
- **📋 Monitoring Kursi & Antrean Real-Time**
  - Ringkasan statistik total antrean, antrean aktif, darurat IGD aktif, dan pasien selesai diperiksa.
  - Pencarian cepat serta filter status (**Aktif / Selesai / Batal / Semua**) dan filter per **Poliklinik / IGD**.
- **📝 Penyelesaian Pemeriksaan & Catatan Dokter**
  - Pembaruan status antrean ke `SELESAI_DIPERIKSA` beserta input **Catatan Pemeriksaan / Doa Lekas Sembuh / Jadwal Kontrol** dengan *quick template* siap klik.
  - Dukungan **Edit Catatan** untuk kunjungan yang sudah selesai.
- **❌ Pembatalan Beralasan**
  - Pembatalan antrean oleh admin dilengkapi *template* alasan cepat yang otomatis muncul sebagai notifikasi di portal pasien.
- **🏢 Master Data Klinik**
  - Pengelolaan data **Poliklinik** dan **Dokter Praktik** secara langsung dari dashboard admin.
- **🗑️ Manajemen Riwayat**
  - Hapus data kunjungan yang sudah selesai atau dibatalkan untuk menjaga kerapihan data antrean.

### Pengalaman Multimedia & Antarmuka
- **✨ Splash Screen & Transisi Peran**
  - Animasi pembuka `JagaRagaSplash` dan `RoleEntrySplash` (*Framer Motion*) yang membedakan transisi masuk untuk peran **Pasien** dan **Admin**.
- **🔊 Umpan Balik Audio Sintesis (*Web Audio API*)**
  - Efek suara interaktif ringan (*seat selection pop*, *success chime*, dan *emergency alert*) tanpa membebani aset audio eksternal, dilengkapi kontrol *mute/unmute*.

---

## 🛠️ Teknologi yang Digunakan

- **Framework:** Next.js 16 (App Router) & React 19
- **Bahasa Pemrograman:** TypeScript
- **Styling & Animasi:** Tailwind CSS v4 & Framer Motion
- **Database & ORM:** MySQL (Laragon) & Prisma ORM v6
- **Autentikasi:** `jose` (JWT) & `bcryptjs`
- **Utilitas UI & Multimedia:** Lucide React, Sonner (Toast Notifications), `qrcode.react`, Web Audio API

---

## 📁 Struktur Direktori Utama

```text
src/
├── app/
│   ├── admin/                  # Dashboard Admin Klinik (antrean, diagnosis, master data)
│   ├── api/
│   │   ├── admin/master/       # Endpoint master data poliklinik & dokter
│   │   ├── appointments/       # CRUD janji temu (GET, POST, PATCH, DELETE) & IGD
│   │   ├── auth/               # Login, register, logout, & cek sesi
│   │   └── clinic/             # Data poliklinik, dokter, jadwal, & ketersediaan kursi
│   ├── booking/                # Halaman wizard 3 langkah pendaftaran janji temu
│   ├── login/                  # Halaman autentikasi pasien & admin
│   └── page.tsx                # Dashboard utama informasi pasien, riwayat & notifikasi
├── components/
│   ├── booking/                # PolyclinicSelector, DoctorSelector, WaitingRoomSeats
│   ├── emergency/              # EmergencyIgdModal (Jalur Cepat IGD)
│   ├── layout/                 # Navbar, JagaRagaSplash, & RoleEntrySplash
│   └── tickets/                # AppointmentTicketCard (Kartu QR Code)
├── lib/
│   ├── auth.ts                 # Utilitas JWT & manajemen cookie sesi
│   ├── prisma.ts               # Koneksi singleton Prisma Client
│   ├── queue-utils.ts          # Kalkulasi estimasi waktu tunggu & kode booking
│   └── multimedia/
│       └── sound.ts            # Synthesizer Web Audio API
└── types/
    └── clinic.ts               # Definisi tipe data TypeScript
```

---

## 🚀 Cara Menjalankan di Lokal

1. **Clone repositori ini**
   ```bash
   git clone [https://github.com/NoxOWL125/JagaRada.git](https://github.com/NoxOWL125/JagaRada.git)
   cd jagaraga
   ```

2. **Instal seluruh dependensi**
   ```bash
   npm install
   ```

3. **Konfigurasi Environment Variables**
   Buat file `.env` di direktori utama dan sesuaikan koneksi MySQL lokal Anda:
   ```env
   DATABASE_URL="mysql://root:@localhost:3306/jagaragadb"
   JWT_SECRET="rahasia-jagaraga-2026"
   ```

4. **Sinkronisasi Schema Database & Seeding Data Awal**
   ```bash
   npx prisma db push
   npx prisma db seed
   ```

5. **Jalankan server pengembangan**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000` di browser.

### Akun Demo Bawaan
- **Pasien:** `pasien@klinik.com` / `123456`
- **Admin Klinik:** `admin@klinik.com` / `123456`

---

## 🗺️ Status Pengembangan

- [x] **Fase 1:** Arsitektur database, autentikasi sesi, dashboard pasien, booking 3 langkah dengan denah kursi 2.5D, tiket QR Code, dan jalur darurat IGD.
- [x] **Fase 2:** Dashboard Admin Klinik (manajemen antrean *real-time*, penyelesaian pemeriksaan `SELESAI_DIPERIKSA` dengan catatan dokter, pembatalan beralasan, filter & hapus riwayat, serta master data poli/dokter).
- [x] **Fase 3 (Polish):** Splash screen animasi peran, banner notifikasi interaktif di portal pasien, template catatan cepat untuk admin, dan sintesis audio *Web Audio API*.

---

## 🤝 Credits & Collaboration

Proyek **JagaRaga** dibangun melalui kolaborasi antara inisiatif desain manusia dan asisten pengembangan AI:

- **Moch Nashrull Maulana Fazri** — *Project Initiator, System Concept, UX Direction, Functional Testing & Debugging*
- **Gemini (Google AI)** — *AI Pair-Programmer (Code Implementation, Database Schema & API Architecture)*

---

## 📄 Lisensi

Proyek ini dibuat untuk keperluan pembelajaran akademik dan pengembangan portofolio.
