import React, { useState } from 'react';
import { X, Copy, Link } from 'lucide-react';
import references from '../references.json';

/**
 * Komponen modal "Sumber Belajar & Referensi".
 * Menampilkan daftar pustaka dengan format APA, filter kategori, tombol salin sitasi, dan tautan langsung.
 *
 * Kategori yang tersedia pada data:
 *   - Buku Teks Utama / Buku Teks Pengantar → "Buku Teks"
 *   - Kurikulum Nasional → "Kurikulum"
 *   - Simulasi Interaktif 3D → "Simulasi 3D"
 *   - Basis Data Molekul → "Database"
 */
export default function ReferenceModal({ isOpen, onClose }) {
  const [filter, setFilter] = useState('Semua');

  const categoryMap = {
    'Buku Teks Utama': 'Buku Teks',
    'Buku Teks Pengantar': 'Buku Teks',
    'Kurikulum Nasional': 'Kurikulum',
    'Simulasi Interaktif 3D': 'Simulasi 3D',
    'Basis Data Molekul': 'Database',
  };

  const visibleRefs = references.learningResources.filter((ref) => {
    if (filter === 'Semua') return true;
    return categoryMap[ref.category] === filter;
  });

  const copyCitation = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      // optional: toast/alert can be added later
    } catch (e) {
      console.error('Gagal menyalin sitasi', e);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/70 backdrop-blur-md animate-fadeIn"
    >
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-xl p-6 overflow-y-auto max-h-[90vh]">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-stone-500 hover:text-stone-800"
          aria-label="Tutup"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-2xl font-bold mb-4 text-stone-800">Sumber Belajar &amp; Referensi</h2>

        {/* Filter tabs */}
        <div className="flex flex-wrap gap-2 mb-4">
          {['Semua', 'Buku Teks', 'Kurikulum', 'Simulasi 3D', 'Database'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3 py-1 rounded-full text-sm transition-colors ${
                filter === cat
                  ? 'bg-[#667436] text-white'
                  : 'bg-stone-200 text-stone-800 hover:bg-stone-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Daftar referensi */}
        <ul className="space-y-4">
          {visibleRefs.map((ref) => (
            <li key={ref.id} className="p-4 border rounded-md bg-stone-50">
              <p className="text-sm text-stone-700 mb-2">{ref.citation_apa}</p>
              <div className="flex flex-wrap gap-2 items-center">
                <button
                  type="button"
                  onClick={() => copyCitation(ref.citation_apa)}
                  className="flex items-center gap-1 text-xs px-2 py-1 rounded bg-[#667436]/10 text-[#667436] hover:bg-[#667436]/20"
                >
                  <Copy className="w-3 h-3" /> Salin Sitasi
                </button>
                {ref.url && (
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs px-2 py-1 rounded bg-stone-200 text-stone-800 hover:bg-stone-300"
                  >
                    <Link className="w-3 h-3" /> Buka Tautan
                  </a>
                )}
              </div>
            </li>
          ))}
          {visibleRefs.length === 0 && (
            <p className="text-center text-stone-600">Tidak ada referensi untuk kategori ini.</p>
          )}
        </ul>
      </div>
    </div>
  );
}
