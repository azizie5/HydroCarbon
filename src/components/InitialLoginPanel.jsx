import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  signInStudent,
  registerStudent,
  signInTeacher
} from '../lib/auth';
import {
  X,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';

/**
 * InitialLoginPanel
 * Modal login/register dengan desain bersih ala "REAKSI LAB":
 * - Tab: Masuk Akun | Daftar Siswa | Portal Guru
 * - Field email + sandi dengan toggle show/hide dan "Lupa kata sandi?"
 * - Tombol utama berwarna teal
 * - Divider ATAU + tombol Google (stub — Google login belum dikonfigurasi)
 * - Tautan tamu di bagian bawah
 */
export default function InitialLoginPanel({
  isOpen,
  onClose,
  onStudentLoginSuccess,
  onTeacherLoginSuccess,
  onGuestEnter
}) {
  // 'login' | 'register' | 'guru'
  const [tab, setTab] = useState('login');

  // Form fields
  const [name, setName]           = useState('');
  const [email, setEmail]         = useState('');
  const [password, setPassword]   = useState('');
  const [showPass, setShowPass]   = useState(false);

  // Status
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError]         = useState('');
  const [success, setSuccess]     = useState('');

  const lastFocusRef = useRef(null);

  // Tangkap elemen aktif sebelum modal terbuka
  useEffect(() => {
    if (isOpen) lastFocusRef.current = document.activeElement;
  }, [isOpen]);

  const handleClose = useCallback(() => {
    onClose();
    setTimeout(() => { try { lastFocusRef.current?.focus(); } catch { /**/ } }, 50);
  }, [onClose]);

  // Tutup dengan Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') handleClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, handleClose]);

  // Reset form saat berganti tab
  const switchTab = (t) => {
    setTab(t);
    setError('');
    setSuccess('');
    setEmail('');
    setPassword('');
    setName('');
    setShowPass(false);
  };

  if (!isOpen) return null;

  /* ── Handlers ─────────────────────────────────────────────────── */

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true); setError(''); setSuccess('');
    try {
      const cred = await signInStudent(email, password);
      setSuccess('Berhasil masuk! Selamat belajar.');
      onClose();
      onStudentLoginSuccess?.(cred.user);
    } catch (err) {
      setError(err.message || 'Gagal masuk. Periksa email dan kata sandi.');
    } finally { setIsLoading(false); }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setIsLoading(true); setError(''); setSuccess('');
    try {
      const cred = await registerStudent(email, password, name);
      setSuccess('Akun berhasil dibuat! Selamat belajar.');
      onClose();
      onStudentLoginSuccess?.(cred.user);
    } catch (err) {
      setError(err.message || 'Gagal mendaftar. Coba lagi.');
    } finally { setIsLoading(false); }
  };

  const handleTeacherLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true); setError(''); setSuccess('');
    try {
      const result = await signInTeacher(email, password);
      setSuccess('Berhasil masuk Portal Guru!');
      onClose();
      onTeacherLoginSuccess?.(result.user);
    } catch (err) {
      setError(err.message || 'Email atau kata sandi guru tidak sesuai.');
    } finally { setIsLoading(false); }
  };

  const handleGoogleStub = () => {
    setError('Masuk dengan Google belum tersedia. Gunakan email & kata sandi.');
  };

  /* ── Helpers UI ───────────────────────────────────────────────── */

  const isRegister = tab === 'register';
  const isGuru     = tab === 'guru';
  const submitFn   = isGuru ? handleTeacherLogin : isRegister ? handleRegister : handleLogin;

  const TAB_STYLES = {
    active: 'border-b-2 border-cyan-500 text-cyan-600 font-semibold pb-2',
    idle:   'text-stone-400 hover:text-stone-700 pb-2 transition-colors'
  };

  /* ── Render ───────────────────────────────────────────────────── */

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-panel-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
    >
      {/* Kartu Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-7 overflow-y-auto max-h-[95vh]">

        {/* Tombol Tutup */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 text-stone-400 hover:text-stone-700 transition-colors"
          aria-label="Tutup"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="mb-5">
          <h2 id="login-panel-title" className="text-xl font-bold text-stone-900 leading-tight">
            Masuk ke <span className="text-cyan-600">HydrocarbonEdu</span>
          </h2>
          <p className="text-sm text-stone-500 mt-1">
            Penyimpanan hasil belajar cloud untuk Siswa &amp; Guru
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex gap-5 border-b border-stone-200 mb-5 text-sm">
          <button type="button" onClick={() => switchTab('login')}
            className={tab === 'login' ? TAB_STYLES.active : TAB_STYLES.idle}>
            Masuk Akun
          </button>
          <button type="button" onClick={() => switchTab('register')}
            className={tab === 'register' ? TAB_STYLES.active : TAB_STYLES.idle}>
            Daftar Siswa
          </button>
          <button type="button" onClick={() => switchTab('guru')}
            className={tab === 'guru' ? TAB_STYLES.active : TAB_STYLES.idle}>
            Portal Guru
          </button>
        </div>

        {/* Alert Error */}
        {error && (
          <div className="flex items-start gap-2 mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Alert Sukses */}
        {success && (
          <div className="flex items-start gap-2 mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={submitFn} className="space-y-4">

          {/* Nama — hanya di tab Daftar */}
          {isRegister && (
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama lengkap Anda"
                className="w-full px-4 py-2.5 rounded-lg border border-stone-300 text-sm text-stone-800 placeholder-stone-400 outline-none focus:ring-2 focus:ring-cyan-400 focus:border-cyan-400 transition"
              />
            </div>
          )}

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              Alamat Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={isGuru ? 'email.guru@sekolah.sch.id' : 'nama@sekolah.sch.id'}
              className="w-full px-4 py-2.5 rounded-lg border border-stone-300 text-sm text-stone-800 placeholder-stone-400 outline-none focus:ring-2 focus:ring-cyan-400 focus:border-cyan-400 transition"
            />
          </div>

          {/* Kata Sandi */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-sm font-medium text-stone-700">Kata Sandi</label>
              {!isRegister && (
                <button
                  type="button"
                  className="text-xs text-cyan-600 hover:underline"
                  onClick={() => setError('Fitur lupa kata sandi belum tersedia.')}
                >
                  Lupa kata sandi?
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full px-4 py-2.5 pr-11 rounded-lg border border-stone-300 text-sm text-stone-800 placeholder-stone-400 outline-none focus:ring-2 focus:ring-cyan-400 focus:border-cyan-400 transition"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                aria-label={showPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Tombol Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-600 active:bg-cyan-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isLoading
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <span>{isGuru ? 'Masuk Portal Guru' : isRegister ? 'Daftar Sekarang' : 'Masuk ke Akun'}</span>
            }
          </button>
        </form>

        {/* Divider & Google (hanya untuk siswa) */}
        {!isGuru && (
          <>
            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 h-px bg-stone-200" />
              <span className="text-xs text-stone-400 font-medium">ATAU</span>
              <div className="flex-1 h-px bg-stone-200" />
            </div>

            <button
              type="button"
              onClick={handleGoogleStub}
              className="w-full flex items-center justify-center gap-2.5 py-2.5 rounded-lg border border-stone-300 hover:bg-stone-50 transition text-sm font-medium text-stone-700"
            >
              {/* Google G icon */}
              <svg viewBox="0 0 48 48" className="w-5 h-5" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.1 0 5.6 1.1 7.6 2.9l5.6-5.6C33.5 3.5 29 1.5 24 1.5 14.9 1.5 7.2 7.2 4.1 15.1l6.5 5C12.3 13.3 17.7 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h12.7c-.6 3-2.3 5.5-4.8 7.2l7.4 5.7c4.3-4 6.8-9.9 6.8-16.9z"/>
                <path fill="#FBBC05" d="M10.6 28.1a14.6 14.6 0 0 1 0-8.2l-6.5-5A23.3 23.3 0 0 0 1.5 24c0 3.8.9 7.3 2.6 10.4l6.5-6.3z"/>
                <path fill="#34A853" d="M24 46.5c5 0 9.2-1.7 12.3-4.5l-7.4-5.7c-1.7 1.1-3.8 1.8-4.9 1.8-6.3 0-11.6-4.2-13.4-9.9l-6.5 5A22.5 22.5 0 0 0 24 46.5z"/>
              </svg>
              Masuk dengan Google
            </button>
          </>
        )}

        {/* Lanjutkan tanpa login */}
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={onGuestEnter}
            className="text-xs text-stone-500 hover:text-cyan-600 hover:underline transition-colors"
          >
            Lanjutkan tanpa login (Mode Tamu)
          </button>
        </div>

        {/* Demo hint — dev only */}
        {import.meta.env.DEV && (
          <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800 space-y-1">
            <p className="font-semibold">Akun Demo</p>
            <p>Siswa: <span className="font-mono">siswa.kimia@hydrocarbedu.id</span> / <span className="font-mono">kimia12345</span></p>
            <p>Guru: <span className="font-mono">guru.kimia@hydrocarbedu.id</span> / <span className="font-mono">guru12345</span></p>
          </div>
        )}
      </div>
    </div>
  );
}
