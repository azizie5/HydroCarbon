import React from 'react';
import { ExternalLink, AlertCircle, Atom } from 'lucide-react';
import { MOLECULES_3D } from '../data/hydrocarbonData';

/**
 * MoleculeFallback
 * Tampilan cadangan ketika WebGL tidak didukung atau Three.js gagal diinisialisasi.
 * Menampilkan nama, rumus molekul, geometri, hibridisasi, sudut ikatan,
 * serta tautan eksternal ke MolView.
 */
export default function MoleculeFallback({ molecule }) {
  const mol = molecule || MOLECULES_3D[0];
  const molviewUrl = `https://molview.org/?cid=${mol.molviewCid}`;

  return (
    <div className="w-full h-full min-h-[380px] sm:min-h-[460px] bg-stone-50/90 rounded-2xl border border-stone-200 p-6 sm:p-8 flex flex-col justify-between">
      {/* Banner informasi ketiadaan WebGL */}
      <div className="flex items-start gap-3 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs sm:text-sm">
        <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Akselerasi Grafis 3D (WebGL) Tidak Aktif:</span>
          <p className="text-stone-600 mt-0.5 text-xs">
            Peramban atau perangkat Anda tidak mengizinkan konteks WebGL. Detail struktur molekul ditampilkan melalui ringkasan geometri dan tautan interaktif MolView di bawah ini.
          </p>
        </div>
      </div>

      {/* Kartu Ringkasan Geometri Molekul */}
      <div className="my-auto py-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700">
            <Atom className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-2xl font-extrabold text-stone-800">{mol.name}</h3>
              <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-md">
                {mol.formula}
              </span>
            </div>
            <p className="text-xs text-stone-500">{mol.category} • CID PubChem: #{mol.molviewCid}</p>
          </div>
        </div>

        {/* Grid Parameter Kimia */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="p-3 bg-white rounded-xl border border-stone-200/80 shadow-2xs">
            <span className="text-[11px] font-medium text-stone-400 uppercase tracking-wider block">Bentuk Geometri</span>
            <span className="text-sm font-bold text-stone-800 mt-1 block">{mol.geometry}</span>
          </div>
          <div className="p-3 bg-white rounded-xl border border-stone-200/80 shadow-2xs">
            <span className="text-[11px] font-medium text-stone-400 uppercase tracking-wider block">Hibridisasi</span>
            <span className="text-sm font-bold text-emerald-700 mt-1 block">{mol.hybridization}</span>
          </div>
          <div className="p-3 bg-white rounded-xl border border-stone-200/80 shadow-2xs col-span-2 sm:col-span-1">
            <span className="text-[11px] font-medium text-stone-400 uppercase tracking-wider block">Sudut Ikatan</span>
            <span className="text-sm font-bold text-stone-800 mt-1 block">{mol.bondAngle}</span>
          </div>
        </div>

        {mol.description && (
          <p className="text-xs text-stone-600 mt-4 leading-relaxed bg-stone-100/70 p-3 rounded-xl border border-stone-200/50">
            {mol.description}
          </p>
        )}
      </div>

      {/* Tautan ke MolView */}
      <div className="pt-4 border-t border-stone-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
        <span className="text-xs text-stone-500">
          Visualisasikan model 3D lengkap melalui MolView Open Chemistry:
        </span>
        <a
          href={molviewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-semibold transition-colors shadow-sm shrink-0"
        >
          <span>Buka di MolView</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
