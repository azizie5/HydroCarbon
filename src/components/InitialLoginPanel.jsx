import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  signInAccount,
  registerStudent,
  signInWithGoogle,
  resetPassword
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
 * Modal masuk/daftar terpadu (satu pintu):
 * - Tab: Masuk Akun | Daftar Akun
 * - Tidak ada pemisahan tab guru/siswa dan tidak ada akun demo contoh
 * - Sistem otomatis mengarahkan akun guru terdaftar (teachers/{uid}) ke Portal Guru, selainnya ke Profil Siswa
 * - Tersedia tombol "Masuk dengan Google" & mode tamu ("Lanjutkan tanpa login")
 */
export default function InitialLoginPanel({
  isOpen,
  onClose,
  onStudentLoginSuccess,
  onTeacherLoginSuccess,
  onGuestEnter
}) {
  const [tab, setTab] = useState('login'); // 'login' | 'register'

  const [name, setName]         = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError]         = useState('');
  const [success, setSuccess]     = useState('');

  const lastFocusRef = useRef(null);

  useEffect(() => {
    if (isOpen) lastFocusRef.current = document.activeElement;
  }, [isOpen]);

  const handleClose = useCallback(() => {
    onClose();
    setTimeout(() => { try { lastFocusRef.current?.focus(); } catch { /**/ } }, 50);
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') handleClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, handleClose]);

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

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true); setError(''); setSuccess('');
    try {
      const { user, role } = await signInAccount(email, password);
      setSuccess(role === 'guru' ? 'Berhasil masuk Portal Guru!' : 'Berhasil masuk! Selamat belajar.');
      onClose();
      if (role === 'guru') {
        onTeacherLoginSuccess?.(user);
      } else {
        onStudentLoginSuccess?.(user);
      }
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

  const handleGoogleLogin = async () => {
    setIsLoading(true); setError(''); setSuccess('');
    try {
      const { user, role } = await signInWithGoogle();
      setSuccess(role === 'guru' ? 'Berhasil masuk Portal Guru!' : 'Berhasil masuk dengan Google!');
      onClose();
      if (role === 'guru') {
        onTeacherLoginSuccess?.(user);
      } else {
        onStudentLoginSuccess?.(user);
      }
    } catch (err) {
      setError(err.message || 'Gagal masuk dengan Google.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setSuccess('');
    try {
      await resetPassword(email);
      setSuccess('Tautan atur ulang kata sandi telah dikirim ke email Anda.');
    } catch (err) {
      setError(err.message || 'Gagal mengirim email atur ulang kata sandi.');
    }
  };

  const isRegister = tab === 'register';
  const submitFn   = isRegister ? handleRegister : handleLogin;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-panel-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
    >
      <div className="relative bg-[#101726] border border-slate-700/70 rounded-2xl shadow-2xl w-full max-w-md p-6 sm:p-7 overflow-y-auto max-h-[95vh] text-white">

        {/* Tombol Tutup */}
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors cursor-pointer rounded-full p-1"
          aria-label="Tutup panel masuk"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Judul & Subjudul */}
        <div className="mb-5 pr-6">
          <h2 id="login-panel-title" className="text-xl sm:text-2xl font-bold text-white tracking-tight font-heading">
            Masuk ke <span className="text-cyan-400">HydrocarbEdu</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Penyimpanan hasil belajar cloud untuk Siswa & Guru
          </p>
        </div>

        {/* Tab Pilihan Masuk / Daftar (Pill Box) */}
        <div className="bg-[#162032] p-1 rounded-xl flex gap-1 border border-slate-700/50 mb-5" role="tablist" aria-label="Pilihan akses">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            onClick={() => switchTab('login')}
            className={`flex-1 py-2 px-3 rounded-lg text-center text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              tab === 'login'
                ? 'bg-[#1e293b] text-cyan-400 border border-cyan-500/30 shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Masuk Akun
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            onClick={() => switchTab('register')}
            className={`flex-1 py-2 px-3 rounded-lg text-center text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              tab === 'register'
                ? 'bg-[#1e293b] text-cyan-400 border border-cyan-500/30 shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Daftar Siswa
          </button>
        </div>

        {/* Notifikasi Error */}
        {error && (
          <div role="alert" className="flex items-start gap-2 mb-4 p-3 rounded-xl bg-red-950/60 border border-red-700/50 text-red-200 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Notifikasi Sukses */}
        {success && (
          <div role="status" className="flex items-start gap-2 mb-4 p-3 rounded-xl bg-emerald-950/60 border border-emerald-700/50 text-emerald-200 text-xs">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
            <span>{success}</span>
          </div>
        )}

        {/* Form Input */}
        <form onSubmit={submitFn} className="space-y-4">
          {isRegister && (
            <div>
              <label htmlFor="login-fullname" className="block text-xs sm:text-sm font-medium text-slate-300 mb-1.5">
                Nama Lengkap
              </label>
              <input
                id="login-fullname"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama lengkap Anda"
                className="w-full px-4 py-2.5 rounded-xl bg-[#162032] border border-slate-700/80 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition"
              />
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="block text-xs sm:text-sm font-medium text-slate-300 mb-1.5">
              Alamat Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@sekolah.sch.id"
              className="w-full px-4 py-2.5 rounded-xl bg-[#162032] border border-slate-700/80 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="text-xs sm:text-sm font-medium text-slate-300">
                Kata Sandi
              </label>
              {!isRegister && (
                <button
                  type="button"
                  className="text-xs text-cyan-400 hover:text-cyan-300 hover:underline cursor-pointer transition-colors"
                  onClick={handleForgotPassword}
                >
                  Lupa kata sandi?
                </button>
              )}
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPass ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full px-4 py-2.5 pr-11 rounded-xl bg-[#162032] border border-slate-700/80 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer p-1"
                aria-label={showPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Tombol Aksi Utama (Cyan Kontras Tinggi) */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 active:bg-cyan-500 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md shadow-cyan-500/20 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {isLoading
              ? <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
              : <span>{isRegister ? 'Daftar Sekarang' : 'Masuk ke Akun'}</span>
            }
          </button>
        </form>

        {/* Pembatas ATAU */}
        <div className="flex items-center gap-3 my-4">
          <div className="flex-1 h-px bg-slate-700/60" />
          <span className="text-[11px] text-slate-500 font-semibold tracking-wider">ATAU</span>
          <div className="flex-1 h-px bg-slate-700/60" />
        </div>

        {/* Tombol Masuk dengan Google */}
        <button
          type="button"
          disabled={isLoading}
          onClick={handleGoogleLogin}
          className="w-full flex items-center justify-center gap-2.5 py-2.5 rounded-xl bg-[#162032] hover:bg-[#1e293b] border border-slate-700/80 text-white transition-colors text-sm font-medium cursor-pointer disabled:opacity-60"
        >
          <svg viewBox="0 0 48 48" className="w-4 h-4 shrink-0" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.1 0 5.6 1.1 7.6 2.9l5.6-5.6C33.5 3.5 29 1.5 24 1.5 14.9 1.5 7.2 7.2 4.1 15.1l6.5 5C12.3 13.3 17.7 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h12.7c-.6 3-2.3 5.5-4.8 7.2l7.4 5.7c4.3-4 6.8-9.9 6.8-16.9z"/>
            <path fill="#FBBC05" d="M10.6 28.1a14.6 14.6 0 0 1 0-8.2l-6.5-5A23.3 23.3 0 0 0 1.5 24c0 3.8.9 7.3 2.6 10.4l6.5-6.3z"/>
            <path fill="#34A853" d="M24 46.5c5 0 9.2-1.7 12.3-4.5l-7.4-5.7c-1.7 1.1-3.8 1.8-4.9 1.8-6.3 0-11.6-4.2-13.4-9.9l-6.5 5A22.5 22.5 0 0 0 24 46.5z"/>
          </svg>
          <span>Masuk dengan Google</span>
        </button>

        {/* Mode Tamu */}
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => {
              if (onGuestEnter) {
                onGuestEnter();
              } else {
                handleClose();
              }
            }}
            className="text-xs text-slate-400 hover:text-cyan-400 hover:underline transition-colors cursor-pointer"
          >
            Lanjutkan tanpa login (Mode Tamu)
          </button>
        </div>
      </div>
    </div>
  );
}
