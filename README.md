# 🧪 HydrocarbonEdu

Platform pembelajaran kimia interaktif materi **Senyawa Hidrokarbon** (Alkana, Alkena, Alkuna, Isomer, dan Tata Nama IUPAC) yang dilengkapi visualisasi 3D molekul Three.js, kuis gamifikasi dengan persistensi draf/offline, dan portal pemantauan nilai real-time untuk guru kimia.

---

## 🚀 Fitur Unggulan

1. **Modul Kimia Komprehensif**:
   - Alkana ($C_nH_{2n+2}$), Alkena ($C_nH_{2n}$), dan Alkuna ($C_nH_{2n-2}$).
   - Deret homolog, struktur, titik didih, dan aturan IUPAC resmi.
   - Komparator visual 4 jenis isomerisme (Kerangka, Posisi, Gugus Fungsi, dan Geometri cis/trans).
   - IUPAC Explorer dinamis.
2. **Laboratorium Virtual 3D**:
   - Visualisasi Three.js WebGL (Ball-and-stick, Spacefill, Wireframe).
   - Penanganan otomatis ketiadaan WebGL via `MoleculeFallback` dan tautan interaktif MolView PubChem CID.
3. **Kuis Gamifikasi 8 Soal**:
   - Skor motivasi 100 poin per soal benar + streak multiplier.
   - Penilaian akademik murni (persentase akurasi & predikat standar KKM 60).
   - Penyimpanan draf kuis otomatis (`safeStorage` & Firestore).
   - Ketahanan offline: antrean sinkronisasi otomatis dikirim ulang saat online.
4. **Portal Guru Kimia**:
   - Autentikasi ketat berbasis dokumen Firestore `teachers/{uid}`.
   - Pemantauan nilai dan progres belajar siswa real-time.
   - Ekspor rekapitulasi nilai ke spreadsheet Excel (.CSV UTF-8 BOM).
5. **Aksesibilitas & Keandalan**:
   - Navigasi keyboard penuh (Escape, Tab, Enter) dengan pengembalian fokus otomatis.
   - Pembungkus `safeStorage` dengan memory fallback saat cookie/localStorage diblokir browser.
   - ErrorBoundary modular pada setiap seksi aplikasi.

---

## 🛠️ Prasyarat Lingkungan

- **Node.js**: versi `20.x` atau `22.x` (LTS)
- **NPM**: versi `10.x` atau lebih baru
- **Git**

---

## 📦 Panduan Instalasi & Menjalankan Aplikasi

### 1. Klon Repositori
```bash
git clone https://github.com/azizie5/HydrocarbEdu.git
cd HydrocarbEdu
```

### 2. Instalasi Dependensi
```bash
npm ci
```
*(atau `npm install` jika `npm ci` belum tersedia)*

### 3. Konfigurasi Lingkungan (`.env`)
Salin file template `.env.example` menjadi `.env`:

**Linux / macOS:**
```bash
cp .env.example .env
```

**Windows (PowerShell / Command Prompt):**
```powershell
copy .env.example .env
```

Buka file `.env` dan sesuaikan kredensial proyek Firebase Anda:
```env
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:1234567890:web:abcdef
VITE_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX
```

### 4. Menjalankan Server Pengembangan (Dev Server)
```bash
npm run dev
```
Buka peramban pada alamat lokal yang tertera:
```
http://localhost:5173
```

---

## 🧪 Perintah Pengujian & Kualitas Kode

- **Menjalankan Unit Test (Vitest)**:
  ```bash
  npm test
  ```
- **Menjalankan Pemeriksaan Lint (Oxlint)**:
  ```bash
  npm run lint
  ```
- **Melakukan Build Produksi (Vite)**:
  ```bash
  npm run build
  ```
- **Pratinjau Hasil Build**:
  ```bash
  npm run preview
  ```

---

## 📁 Struktur Direktori Utama

```
HydrocarbEdu/
├── docs/                      # Dokumentasi Teknis (PRD, Testing, Database, Data Sources, Cleanup)
│   ├── PRD.md
│   ├── TESTING.md
│   ├── DATABASE.md
│   ├── DATA_SOURCES.md
│   └── CLEANUP.md
├── src/
│   ├── components/            # Komponen Antarmuka (Navbar, Hero, Lab 3D, Kuis, Modal, dll.)
│   ├── data/                  # Basis Data Kimia (hydrocarbonData.js)
│   ├── hooks/                 # Custom React Hooks (useOnboardingTour)
│   ├── lib/                   # Integrasi Eksternal (firebase.js, auth.js)
│   └── utils/                 # Utilitas Inti (safeStorage, scoring, webglSupport, quizPersistence)
├── firestore.rules            # Aturan Keamanan Database Firestore
├── firebase.json              # Konfigurasi Firebase Hosting & Firestore
├── vercel.json                # Konfigurasi SPA Rewrites Vercel
└── vite.config.js             # Konfigurasi Bundler Vite & Tailwind CSS
```

---

## 📄 Lisensi

Dibuat untuk keperluan akademik dan pembelajaran kimia interaktif SMA. Seluruh hak cipta materi kimia mengacu pada standar kurikulum resmi kimia SMA Fase F.
