import React, { useState } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import MateriSection from './components/MateriSection';
import MoleculeLab from './components/MoleculeLab';
import QuizSection from './components/QuizSection';
import ProfileModal from './components/ProfileModal';
import TeacherPortalModal from './components/TeacherPortalModal';
import InitialLoginPanel from './components/InitialLoginPanel';
import OnboardingTour from './components/OnboardingTour';
import ReferenceModal from './components/ReferenceModal';
import Footer from './components/Footer';
import ErrorBoundary from './components/ErrorBoundary';
import MoleculeFallback from './components/MoleculeFallback';
import { isPersistent } from './utils/safeStorage';

export default function App() {
  const [isInitialAuthOpen, setIsInitialAuthOpen] = useState(true);
  const [isStoragePersistent] = useState(() => isPersistent());
  const [isGuest, setIsGuest] = useState(false);

  // State Modal Profil Siswa, Portal Guru, & Referensi
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isTeacherPortalOpen, setIsTeacherPortalOpen] = useState(false);
  const [isRefModalOpen, setIsRefModalOpen] = useState(false);

  const handleGuestEnter = () => {
    setIsInitialAuthOpen(false);
    setIsGuest(true);
  };

  // Callback saat Siswa berhasil login dari panel awal
  const handleStudentLoginSuccess = () => {
    setIsGuest(false);
    setIsInitialAuthOpen(false);
    setIsProfileOpen(true);
  };

  // Callback saat Guru berhasil login dari panel awal
  const handleTeacherLoginSuccess = () => {
    setIsGuest(false);
    setIsInitialAuthOpen(false);
    setIsTeacherPortalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-800 selection:bg-emerald-200 selection:text-emerald-950 font-sans">
      {/* Banner Peringatan jika browser storage tidak persisten/tersedia */}
      {!isStoragePersistent && (
        <aside
          role="status"
          aria-live="polite"
          className="bg-amber-500 text-stone-900 px-4 py-2 text-xs sm:text-sm font-semibold text-center sticky top-0 z-[60] shadow-sm flex items-center justify-center gap-2 border-b border-amber-600/30"
        >
          <span aria-hidden="true">⚠️</span>
          <span>Penyimpanan browser tidak tersedia. Progres tidak akan tersimpan setelah halaman ditutup.</span>
        </aside>
      )}

      {/* Sticky Glass Navbar */}
      <Navbar
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenTeacherPortal={() => setIsTeacherPortalOpen(true)}
        onOpenLoginPanel={() => setIsInitialAuthOpen(true)}
        isGuest={isGuest}
      />

      {/* Main Single Page Content */}
      <main>
        {/* 1. Hero Section */}
        <ErrorBoundary errorMessage="Gagal memuat bagian beranda utama.">
          <Hero />
        </ErrorBoundary>

        {/* 2. Materi & Modul Section */}
        <ErrorBoundary errorMessage="Gagal memuat modul materi hidrokarbon.">
          <MateriSection onOpenReferences={() => setIsRefModalOpen(true)} />
        </ErrorBoundary>

        {/* 3. Interactive 3D Molecule Lab */}
        <ErrorBoundary
          errorMessage="Gagal memuat Lab Molekul 3D."
          fallback={<section id="lab" className="py-20 px-4 max-w-7xl mx-auto"><MoleculeFallback /></section>}
        >
          <MoleculeLab />
        </ErrorBoundary>

        {/* 4. Gamified Quiz Section */}
        <ErrorBoundary errorMessage="Gagal memuat kuis interaktif.">
          <QuizSection />
        </ErrorBoundary>
      </main>

      {/* Panel Login Awal (Siswa, Guru & Mode Tamu) */}
      <InitialLoginPanel
        isOpen={isInitialAuthOpen}
        onClose={() => setIsInitialAuthOpen(false)}
        onStudentLoginSuccess={handleStudentLoginSuccess}
        onTeacherLoginSuccess={handleTeacherLoginSuccess}
        onGuestEnter={handleGuestEnter}
      />

      {/* Pop-up Modal Profil Siswa */}
      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />

      {/* Pop-up Portal & Dashboard Khusus Guru Kimia */}
      <TeacherPortalModal
        isOpen={isTeacherPortalOpen}
        onClose={() => setIsTeacherPortalOpen(false)}
      />

      {/* Modal Sumber Belajar & Referensi (APA) */}
      <ReferenceModal
        isOpen={isRefModalOpen}
        onClose={() => setIsRefModalOpen(false)}
      />

      {/* Panduan Tur Onboarding — hanya tampil sekali untuk pengguna baru */}
      <OnboardingTour />

      {/* Footer */}
      <Footer onOpenReferences={() => setIsRefModalOpen(true)} />
    </div>
  );
}
