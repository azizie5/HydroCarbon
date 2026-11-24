# Product Requirement Document (PRD)
## Platform Pembelajaran Kimia HydrocarbonEdu

---

### 1. Ringkasan Eksekutif
**Nama Proyek**: HydrocarbonEdu  
**Tujuan**: Menyediakan platform pembelajaran interaktif berbasis web untuk materi senyawa hidrokarbon kimia SMA Fase F (Kelas XI) dengan visualisasi 3D Three.js, kuis tergamifikasi yang persisten, serta portal pemantauan real-time untuk guru kimia.

---

### 2. Pengguna Sasaran (User Personas)
1. **Siswa SMA (Fase F - Kelas XI)**:
   - Membutuhkan visualisasi konkret tentang geometri molekul tetrahedral (Alkana), trigonal planar (Alkena), dan linear (Alkuna).
   - Membutuhkan latihan soal interaktif dengan umpan balik langsung tanpa kehilangan progres saat koneksi terputus atau halaman ditutup.
2. **Guru Kimia**:
   - Memerlukan dashboard terpusat untuk memantau ketuntasan belajar siswa berdasarkan KKM (Kriteria Ketuntasan Minimal = 60).
   - Memerlukan fitur ekspor rekapitulasi nilai kelas ke format Excel (.CSV) untuk administrasi penilaian sekolah.

---

### 3. Persyaratan Fungsional

#### 3.1 Navigasi & Onboarding
- **Sticky Navbar**: Navigasi mulus ke Beranda, Materi, Lab 3D, dan Kuis dengan indikator posisi scroll aktif.
- **Onboarding Tour**: Panduan 10 langkah interaktif untuk pengguna baru yang tersimpan di `safeStorage`. Dapat dipicu kembali kapan saja melalui footer.
- **Aksesibilitas Keyboard**: Seluruh dialog/modal dapat ditutup dengan tombol `Escape`, fokus keyboard dikembalikan ke tombol pemicu saat dialog tertutup, dan atribut ARIA diterapkan secara semantik.

#### 3.2 Modul Materi Kimia
- Pembahasan mendalam mengenai Alkana ($C_nH_{2n+2}$), Alkena ($C_nH_{2n}$), dan Alkuna ($C_nH_{2n-2}$).
- Tabel deret homolog lengkap dengan titik didih dan wujud zat.
- 4 aturan tata nama IUPAC terstruktur.
- Komparator visual 4 jenis isomerisme (Kerangka, Posisi, Fungsi, Geometri cis/trans).
- IUPAC Explorer interaktif untuk eksplorasi rumus molekul dan penamaan hidrokarbon.

#### 3.3 Laboratorium Virtual 3D (Three.js WebGL)
- Rendering interaktif model molekul: Metana, Etana, Etena, Etuna, Propana, Isobutana, dan Benzena.
- Pilihan gaya render: *Ball-and-stick*, *Space-filling (CPK)*, dan *Wireframe*.
- Rotasi orbit 3D mouse/touch, perbesaran (zoom), dan rotasi otomatis.
- **Fallback WebGL**: Jika WebGL tidak didukung atau inisialisasi renderer gagal, sistem secara otomatis merender `MoleculeFallback` dengan ringkasan geometri dan tautan interaktif MolView PubChem CID.

#### 3.4 Kuis Tergamifikasi & Persistensi Draf
- 8 butir soal kimia komprehensif mengacu standar bank soal versi `1.0.0`.
- Poin motivasi game: 100 poin per jawaban benar + bonus streak beruntun.
- Penilaian akademik terpisah: persentase murni tanpa pembulatan (`calcPercent`), predikat kelulusan (`getPredicate`: Sangat Baik ≥ 80, Baik ≥ 60, Perlu Remedial < 60), dan format tampilan (`formatPercent`).
- **Penyimpanan Draf**: Setiap pilihan jawaban otomatis tersimpan ke `safeStorage` (`hce:draft:{uid}:{attemptId}`). Pengguna dapat melanjutkan sesi kuis yang belum selesai setelah refresh.
- **Hasil Akhir**: Hasil kuis final tersimpan di `safeStorage` (`hce:result:{uid}:{attemptId}`) dan otomatis ditampilkan kembali jika halaman dimuat ulang.
- **Sinkronisasi Firestore Siswa**: Siswa terdaftar menyinkronkan attempt ke `users/{uid}/attempts/{attemptId}` dan rekap ke `users/{uid}`.
- **Ketahanan Offline**: Jika koneksi terputus, data kuis disimpan ke antrean lokal dan otomatis dikirim ulang saat online.

#### 3.5 Portal Guru & Autentikasi Peran
- **Autentikasi Ketat Guru**: Akses portal guru hanya diberikan jika UID pengguna terdaftar dalam koleksi `teachers/{uid}`. Akun siswa atau kredensial fiktif ditolak.
- Form login guru tidak memiliki fitur registrasi (akun guru dibuat manual di Firebase Console).
- Nama guru diambil secara dinamis dari dokumen `teachers/{uid}` atau `displayName`.
- Pemantauan metrik kelas: jumlah siswa, rata-rata nilai kuis kelas (%), persentase ketuntasan (KKM 60%), dan jumlah siswa yang perlu remedial.
- Ekspor tabel rekap nilai ke format CSV dengan UTF-8 BOM (`\uFEFF`) agar terbaca sempurna di Microsoft Excel.
- Tombol simulasi data siswa hanya tersedia di mode pengembangan (`import.meta.env.DEV`).

---

### 4. Persyaratan Non-Fungsional
- **Keandalan Penyimpanan**: Seluruh akses browser storage dibungkus utilitas `safeStorage` dengan fallback `Map` di memori jika browser memblokir storage (mode privat / SecurityError).
- **Isolasi Error**: Setiap bagian halaman utama dibungkus `ErrorBoundary` terpisah sehingga crash pada satu modul tidak mengosongkan antarmuka seksi lainnya.
- **Performa Build**: Bundel diproduksi menggunakan Vite 8 dan React 19 dengan tree-shaking optimal.
- **Keamanan Kredensial**: Tidak ada kredensial Firebase yang di-hardcode ke repositori; seluruh konfigurasi dimuat dari variabel lingkungan `import.meta.env.VITE_FIREBASE_*`.
