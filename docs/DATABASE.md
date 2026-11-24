# Dokumentasi Basis Data & Aturan Keamanan (Database & Security)
## Cloud Firestore HydrocarbonEdu

---

### 1. Struktur Koleksi & Dokumen

#### 1.1 Koleksi `users/{userId}`
Menyimpan data profil siswa, status peran, progres materi, dan ringkasan nilai kuis akademik.

| Field | Tipe Data | Deskripsi |
| :--- | :--- | :--- |
| `fullName` | `string` | Nama lengkap siswa |
| `email` | `string` | Alamat email terdaftar |
| `class` | `string` | Kelas siswa (contoh: `"XI-MIPA-1"`) |
| `role` | `string` | Peran pengguna (`"siswa"`) |
| `percent` | `number` | Persentase nilai kuis terakhir ($0 - 100$) |
| `lastPercent` | `number` | Nilai persentase pada attempt terakhir |
| `bestPercent` | `number` | Nilai persentase terbaik yang pernah dicapai |
| `gamePoints` | `number` | Poin gamifikasi terkumpul |
| `totalScore` | `number` | Skor total kuis |
| `correctCount` | `number` | Jumlah jawaban benar pada kuis terakhir |
| `totalQuestions`| `number` | Total butir soal kuis (default: `8`) |
| `materiProgress`| `number` | Persentase kemajuan modul materi ($0 - 100$) |
| `lastAttemptId`| `string` | ID sesi pengerjaan kuis terakhir |
| `status` | `string` | Predikat ketuntasan (`"Sangat Baik"`, `"Baik"`, `"Perlu Remedial"`) |
| `createdAt` | `timestamp/iso`| Waktu pembuatan akun |
| `updatedAt` | `timestamp/iso`| Waktu aktivitas terakhir |

---

#### 1.2 Subkoleksi `users/{userId}/attempts/{attemptId}`
Menyimpan setiap sesi pengerjaan kuis siswa (baik yang berstatus draf maupun final).

| Field | Tipe Data | Deskripsi |
| :--- | :--- | :--- |
| `attemptId` | `string` | Pengenal unik sesi pengerjaan (contoh: `"att_1732412850"`) |
| `status` | `string` | Status pengerjaan: `'draft'` atau `'final'` |
| `questionVersion`| `string`| Versi bank soal saat kuis dikerjakan (contoh: `"1.0.0"`) |
| `startedAt` | `iso string`| Waktu mulai sesi kuis |
| `finishedAt` | `iso string / null` | Waktu selesai pengerjaan |
| `answers` | `array of obj` | Rincian jawaban: `[{ questionId, selected, correct, isCorrect }]` |
| `correctCount` | `number` | Jumlah soal yang dijawab dengan benar |
| `totalQuestions`| `number` | Jumlah butir soal kuis |
| `percent` | `number` | Persentase akurasi akademik |
| `gamePoints` | `number` | Poin motivasi game yang didapatkan |

---

#### 1.3 Koleksi `teachers/{teacherId}`
Menyimpan data pendidik resmi. **Koleksi ini dikelola secara eksklusif oleh administrator sekolah melalui Firebase Console.** Keberadaan dokumen dengan ID yang cocok dengan `request.auth.uid` di koleksi ini menjadi syarat mutlak akun diizinkan membuka dashboard guru.

| Field | Tipe Data | Deskripsi |
| :--- | :--- | :--- |
| `fullName` | `string` | Nama lengkap dan gelar guru (contoh: `"Dra. Fatichatun Nazlah, M.Pd."`) |
| `email` | `string` | Alamat email resmi guru |
| `subject` | `string` | Mata pelajaran yang diampu (contoh: `"Kimia Organik (Fase F - Kelas XI)"`) |
| `school` | `string` | Nama instansi sekolah |
| `role` | `string` | `"guru"` |

---

### 2. Aturan Keamanan Firestore (`firestore.rules`)

Aturan keamanan mengimplementasikan prinsip *Least Privilege*:
1. **Verifikasi Siswa**: Siswa hanya dapat membaca dan menulis dokumen profil miliknya sendiri (`users/{request.auth.uid}`) serta riwayat pengerjaannya (`users/{request.auth.uid}/attempts/{attemptId}`). Siswa dilarang membaca data siswa lain.
2. **Verifikasi Guru**: Akun guru diverifikasi melalui fungsi `isTeacher()` yang memeriksa apakah `exists(/databases/$(database)/documents/teachers/$(request.auth.uid))`. Guru yang sah diberikan izin membaca seluruh dokumen di koleksi `users` untuk keperluan rekap kelas, evaluasi KKM, dan ekspor spreadsheet.
3. **Pencegahan Pendaftaran Guru Ilegal**: Penulisan ke koleksi `teachers` dikunci total (`allow write: if false;`). Akun guru tidak dapat didaftarkan dari aplikasi klien dan harus dibuat oleh administrator melalui Firebase Console.
