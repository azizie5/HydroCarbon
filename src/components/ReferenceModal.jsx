import React, { useState, useEffect } from 'react';
import { X, Copy, Check, Link } from 'lucide-react';
import references from '../../references.json';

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
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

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

  const copyCitation = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch (e) {
      console.error('Gagal menyalin sitasi', e);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reference-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/70 backdrop-blur-md animate-fadeIn p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-xl p-6 overflow-y-auto max-h-[90vh]">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-stone-500 hover:text-stone-800 hover:bg-stone-100 cursor-pointer"
          aria-label="Tutup"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 id="reference-modal-title" className="text-xl sm:text-2xl font-bold mb-1 text-stone-800 font-heading">
          Sumber Belajar &amp; Referensi
        </h2>
        <p className="text-xs sm:text-sm text-stone-500 mb-4">
          Daftar pustaka dan simulasi interaktif materi Hidrokarbon (Format Sitasi APA).
        </p>

        {/* Filter tabs */}
        <div className="flex flex-wrap gap-2 mb-4">
          {['Semua', 'Buku Teks', 'Kurikulum', 'Simulasi 3D', 'Database'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                filter === cat
                  ? 'bg-[#667436] text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Daftar referensi */}
        <ul className="space-y-3">
          {visibleRefs.map((ref) => (
            <li key={ref.id} className="p-4 border border-stone-200 rounded-xl bg-stone-50">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#667436] bg-[#667436]/10 px-2 py-0.5 rounded-md">
                  {ref.category}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-800 mb-1.5 leading-relaxed">{ref.citation_apa}</p>
              {ref.relevance && (
                <p className="text-xs text-stone-500 mb-2.5">Relevansi: {ref.relevance}</p>
              )}
              <div className="flex flex-wrap gap-2 items-center">
                <button
                  type="button"
                  onClick={() => copyCitation(ref.id, ref.citation_apa)}
                  className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#667436]/10 text-[#667436] hover:bg-[#667436]/20 transition-colors cursor-pointer"
                >
                  {copiedId === ref.id ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Tersalin!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Salin Sitasi
                    </>
                  )}
                </button>
                {ref.url && (
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-stone-200 text-stone-800 hover:bg-stone-300 transition-colors"
                  >
                    <Link className="w-3.5 h-3.5" /> Buka Tautan
                  </a>
                )}
              </div>
            </li>
          ))}
          {visibleRefs.length === 0 && (
            <li className="text-center text-stone-600 py-6 text-sm">Tidak ada referensi untuk kategori ini.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
