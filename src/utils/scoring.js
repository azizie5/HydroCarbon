/**
 * scoring.js
 * Modul terpusat logika penilaian kuis hidrokarbon:
 * Memisahkan poin gamifikasi (gamePoints) dan persentase penilaian akademik (percent).
 */

export const KKM = 60;
export const THRESHOLD_SANGAT_BAIK = 80;
export const POINTS_PER_CORRECT = 100;

/**
 * Menghitung persentase nilai murni tanpa pembulatan.
 * Jika total soal <= 0, mengembalikan 0.
 * @param {number} correct
 * @param {number} total
 * @returns {number}
 */
export function calcPercent(correct, total) {
  if (!total || total <= 0) return 0;
  return (correct / total) * 100;
}

/**
 * Menentukan predikat berdasarkan persentase nilai:
 * - >= 80: 'Sangat Baik'
 * - >= KKM (60): 'Baik'
 * - < 60: 'Perlu Remedial'
 * @param {number} percent
 * @returns {'Sangat Baik' | 'Baik' | 'Perlu Remedial'}
 */
export function getPredicate(percent) {
  if (percent >= THRESHOLD_SANGAT_BAIK) return 'Sangat Baik';
  if (percent >= KKM) return 'Baik';
  return 'Perlu Remedial';
}

/**
 * Memformat persentase untuk tampilan antarmuka (membulatkan ke bilangan bulat terdekat).
 * @param {number} percent
 * @returns {string} Contoh: "13%", "75%", "100%"
 */
export function formatPercent(percent) {
  if (typeof percent !== 'number' || isNaN(percent)) return '0%';
  return `${Math.round(percent)}%`;
}

/**
 * Menghitung poin game motivasi (tidak digunakan untuk batas kelulusan akademik).
 * @param {number} correct
 * @returns {number}
 */
export function calcGamePoints(correct) {
  return Math.max(0, correct) * POINTS_PER_CORRECT;
}
