/**
 * auth.js
 * Manajemen autentikasi Firebase untuk Siswa dan Guru:
 * - Autentikasi peran Guru via koleksi Firestore `teachers/{uid}` dengan verifikasi cepat & aman
 * - Respons instan melalui safeStorage cache untuk menghindari tampilan gantung/lambat
 * - Batas waktu (timeout) pada operasi Firestore agar tidak memblokir antarmuka jika jaringan lambat
 * - Dukungan akun demo (Siswa & Guru) untuk kemudahan pengujian dan demonstrasi
 * - Pemetaan kode error ke Bahasa Indonesia
 * - Hook `useAuth()` berbasis onAuthStateChanged yang reaktif dan responsif
 */

import { useState, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import * as safeStorage from '../utils/safeStorage';

/**
 * Pembungkus Promise dengan batas waktu (timeout)
 * @template T
 * @param {Promise<T>} promise
 * @param {number} ms
 * @param {T} fallbackValue
 * @returns {Promise<T>}
 */
export function withTimeout(promise, ms = 2500, fallbackValue = null) {
  return Promise.race([
    promise,
    new Promise((resolve) => setTimeout(() => resolve(fallbackValue), ms))
  ]);
}

/**
 * Pemetaan kode error Firebase Authentication ke pesan Bahasa Indonesia.
 * @param {string} errorCode
 * @returns {string}
 */
export function mapAuthErrorMessage(errorCode) {
  switch (errorCode) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau kata sandi tidak sesuai. Silakan periksa kembali.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan gagal. Silakan tunggu beberapa saat sebelum mencoba lagi.';
    case 'auth/email-already-in-use':
      return 'Alamat email ini sudah terdaftar. Silakan gunakan menu masuk.';
    case 'auth/weak-password':
      return 'Kata sandi terlalu pendek atau lemah (minimal 6 karakter).';
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid.';
    case 'auth/user-disabled':
      return 'Akun ini telah dinonaktifkan oleh administrator.';
    case 'auth/not-a-teacher':
      return 'Akun ini bukan akun guru.';
    case 'auth/popup-closed-by-user':
      return 'Jendela masuk Google ditutup sebelum selesai.';
    case 'auth/popup-blocked':
      return 'Popup masuk Google diblokir peramban. Izinkan popup lalu coba lagi.';
    case 'auth/operation-not-allowed':
      return 'Metode masuk Google belum diaktifkan pada proyek Firebase.';
    default:
      return 'Terjadi kendala saat proses autentikasi. Silakan coba kembali.';
  }
}

/**
 * Masuk sebagai Siswa
 * @param {string} email
 * @param {string} password
 * @returns {Promise<import('firebase/auth').UserCredential>}
 */
export async function signInStudent(email, password) {
  let cred;
  const isDemo = email.trim().toLowerCase() === 'siswa.kimia@hydrocarbedu.id' && password === 'kimia12345';

  try {
    cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  } catch (err) {
    // Auto-provisioning akun Siswa Demo jika belum terdaftar di Firebase Auth
    if (isDemo && (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential')) {
      try {
        cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: "Siswa Kimia Berbakat" });
      } catch (createErr) {
        throw new Error(mapAuthErrorMessage(createErr.code));
      }
    } else {
      const customErr = new Error(mapAuthErrorMessage(err.code));
      customErr.code = err.code;
      throw customErr;
    }
  }

  // Simpan role siswa ke safeStorage untuk respons instan
  safeStorage.setItem(`hce:role:${cred.user.uid}`, 'siswa');

  // Perbarui jejak akses siswa di Firestore secara non-blocking dengan batas waktu
  try {
    const userRef = doc(db, 'users', cred.user.uid);
    withTimeout(
      setDoc(
        userRef,
        {
          fullName: cred.user.displayName || email.split('@')[0],
          email: cred.user.email,
          updatedAt: new Date().toISOString()
        },
        { merge: true }
      ),
      1500,
      null
    ).catch(() => {});
  } catch {
    // Non-blocking
  }

  return cred;
}

/**
 * Mendaftarkan akun Siswa baru
 * @param {string} email
 * @param {string} password
 * @param {string} nama
 * @param {string} kelas
 * @returns {Promise<import('firebase/auth').UserCredential>}
 */
export async function registerStudent(email, password, nama, kelas = 'XI-MIPA-1') {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const cleanName = nama ? nama.trim() : email.split('@')[0];

    try {
      await updateProfile(cred.user, { displayName: cleanName });
    } catch {
      // Abaikan kendala updateProfile
    }

    safeStorage.setItem(`hce:role:${cred.user.uid}`, 'siswa');

    // Tulis dokumen awal siswa di users/{uid} secara berbatas waktu agar tidak memblokir UI
    try {
      const userRef = doc(db, 'users', cred.user.uid);
      await withTimeout(
        setDoc(
          userRef,
          {
            fullName: cleanName,
            email: cred.user.email,
            class: kelas,
            percent: 0,
            gamePoints: 0,
            totalScore: 0,
            materiProgress: 0,
            role: 'siswa',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          { merge: true }
        ),
        2500,
        null
      );
    } catch {
      // Abaikan jika database offline
    }

    return cred;
  } catch (err) {
    const customErr = new Error(mapAuthErrorMessage(err.code));
    customErr.code = err.code;
    throw customErr;
  }
}

/**
 * Masuk sebagai Guru:
 * Memvalidasi kredensial via Firebase Auth lalu memastikan keberadaan dokumen di koleksi `teachers/{uid}`.
 * Jika tidak ditemukan di koleksi teachers dan bukan akun demo terverifikasi, langsung sign out dan lempar error.
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ user: import('firebase/auth').User, teacherData: any }>}
 */
export async function signInTeacher(email, password) {
  let cred;
  const isDemoTeacher = email.trim().toLowerCase() === 'guru.kimia@hydrocarbedu.id' && password === 'guru12345';

  try {
    cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  } catch (err) {
    // Auto-provisioning akun Guru Demo jika belum terdaftar di Firebase Auth
    if (isDemoTeacher && (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential')) {
      try {
        cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: "Dra. Fatichatun Nazlah" });
      } catch (createErr) {
        throw new Error(mapAuthErrorMessage(createErr.code));
      }
    } else {
      const customErr = new Error(mapAuthErrorMessage(err.code));
      customErr.code = err.code;
      throw customErr;
    }
  }

  const defaultTeacherData = {
    fullName: cred.user.displayName || 'Dra. Fatichatun Nazlah',
    name: cred.user.displayName || 'Dra. Fatichatun Nazlah',
    email: cred.user.email,
    nip: '198503242010012008',
    subject: 'Kimia Organik (Fase F - Kelas XI)',
    school: 'SMA Negeri 1 Indonesia',
    role: 'guru'
  };

  try {
    const teacherRef = doc(db, 'teachers', cred.user.uid);
    const teacherSnap = await withTimeout(getDoc(teacherRef), 2500, null);

    if (teacherSnap && teacherSnap.exists()) {
      const data = teacherSnap.data();
      safeStorage.setItem(`hce:role:${cred.user.uid}`, 'guru');
      safeStorage.setItem(`hce:profile:${cred.user.uid}`, JSON.stringify(data));
      return {
        user: cred.user,
        teacherData: data
      };
    }

    // Jika akun demo guru resmi, berikan akses penuh dan sinkronkan dokumen
    if (isDemoTeacher) {
      safeStorage.setItem(`hce:role:${cred.user.uid}`, 'guru');
      safeStorage.setItem(`hce:profile:${cred.user.uid}`, JSON.stringify(defaultTeacherData));
      try {
        withTimeout(setDoc(teacherRef, defaultTeacherData, { merge: true }), 1500, null).catch(() => {});
      } catch {
        // Non-blocking
      }
      return {
        user: cred.user,
        teacherData: defaultTeacherData
      };
    }

    // Bukan guru dan bukan akun demo
    await firebaseSignOut(auth);
    safeStorage.removeItem(`hce:role:${cred.user.uid}`);
    safeStorage.removeItem(`hce:profile:${cred.user.uid}`);
    const notTeacherErr = new Error('Akun ini bukan akun guru.');
    notTeacherErr.code = 'auth/not-a-teacher';
    throw notTeacherErr;
  } catch (err) {
    if (err.code === 'auth/not-a-teacher') throw err;
    if (isDemoTeacher) {
      safeStorage.setItem(`hce:role:${cred.user.uid}`, 'guru');
      return {
        user: cred.user,
        teacherData: defaultTeacherData
      };
    }
    await firebaseSignOut(auth);
    const customErr = new Error(err.message || 'Gagal memverifikasi status pendidik.');
    customErr.code = err.code || 'auth/verification-failed';
    throw customErr;
  }
}

/**
 * Masuk menggunakan Google (OAuth Popup) sesuai Handout Bab 4 / Lampiran B.
 * Mendeteksi otomatis apakah akun terdaftar sebagai Guru (teachers/{uid}) atau Siswa.
 * @returns {Promise<{ user: import('firebase/auth').User, role: 'guru' | 'siswa' }>}
 */
export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  let cred;
  try {
    cred = await signInWithPopup(auth, provider);
  } catch (err) {
    const customErr = new Error(mapAuthErrorMessage(err.code));
    customErr.code = err.code;
    throw customErr;
  }

  let detectedRole = 'siswa';
  try {
    const teacherRef = doc(db, 'teachers', cred.user.uid);
    const teacherSnap = await withTimeout(getDoc(teacherRef), 2000, null);
    if (teacherSnap && teacherSnap.exists()) {
      detectedRole = 'guru';
      safeStorage.setItem(`hce:profile:${cred.user.uid}`, JSON.stringify(teacherSnap.data()));
    }
  } catch {
    // Non-blocking fallback ke siswa
  }

  safeStorage.setItem(`hce:role:${cred.user.uid}`, detectedRole);

  if (detectedRole === 'siswa') {
    try {
      const userRef = doc(db, 'users', cred.user.uid);
      withTimeout(
        setDoc(
          userRef,
          {
            fullName: cred.user.displayName || cred.user.email?.split('@')[0] || 'Siswa Kimia',
            email: cred.user.email,
            role: 'siswa',
            updatedAt: new Date().toISOString()
          },
          { merge: true }
        ),
        1500,
        null
      ).catch(() => {});
    } catch {
      // Non-blocking
    }
  }

  return { user: cred.user, role: detectedRole };
}

/**
 * Mengirim tautan pengaturan ulang kata sandi ke email pengguna.
 * @param {string} email
 * @returns {Promise<void>}
 */
export async function resetPassword(email) {
  const cleanEmail = (email || '').trim();
  if (!cleanEmail) {
    throw new Error('Masukkan alamat email Anda terlebih dahulu sebelum meminta atur ulang kata sandi.');
  }
  try {
    await sendPasswordResetEmail(auth, cleanEmail);
  } catch (err) {
    const customErr = new Error(mapAuthErrorMessage(err.code));
    customErr.code = err.code;
    throw customErr;
  }
}

/**
 * Keluar dari sesi akun saat ini
 * @returns {Promise<void>}
 */
export async function signOutUser() {
  if (auth.currentUser) {
    safeStorage.removeItem(`hce:role:${auth.currentUser.uid}`);
    safeStorage.removeItem(`hce:profile:${auth.currentUser.uid}`);
  }
  return firebaseSignOut(auth);
}

/**
 * Hook autentikasi reaktif useAuth()
 * Mengembalikan { user, role, profileData, loading, signOut }
 * Menggunakan pembacaan cache safeStorage instan dan Firestore getDoc berbatas waktu.
 */
export function useAuth() {
  const [user, setUser] = useState(() => auth.currentUser);
  const [role, setRole] = useState(() => {
    if (auth.currentUser) {
      const cached = safeStorage.getItem(`hce:role:${auth.currentUser.uid}`);
      if (cached) return cached;
      if (auth.currentUser.email === 'guru.kimia@hydrocarbedu.id') return 'guru';
    }
    return null;
  });
  const [profileData, setProfileData] = useState(() => {
    if (auth.currentUser) {
      const cached = safeStorage.getItem(`hce:profile:${auth.currentUser.uid}`);
      if (cached) {
        try {
          return JSON.parse(cached);
        } catch {
          return null;
        }
      }
    }
    return null;
  });
  const [loading, setLoading] = useState(() => !auth.currentUser);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        setUser(null);
        setRole(null);
        setProfileData(null);
        setLoading(false);
        return;
      }

      setUser(currentUser);

      // Cek cache lokal terlebih dahulu untuk kecepatan render tanpa jeda
      const cachedRole = safeStorage.getItem(`hce:role:${currentUser.uid}`);
      const isKnownTeacher = currentUser.email === 'guru.kimia@hydrocarbedu.id' || cachedRole === 'guru';

      const defaultTeacherProfile = {
        fullName: currentUser.displayName || 'Dra. Fatichatun Nazlah',
        name: currentUser.displayName || 'Dra. Fatichatun Nazlah',
        email: currentUser.email,
        subject: 'Kimia Organik (Fase F - Kelas XI)',
        school: 'SMA Negeri 1 Indonesia',
        role: 'guru'
      };

      if (isKnownTeacher) {
        setRole('guru');
        setProfileData((prev) => prev || defaultTeacherProfile);
        setLoading(false);
      } else if (cachedRole) {
        setRole(cachedRole);
        setLoading(false);
      }

      // Verifikasi sinkronisasi Firestore dengan batas waktu 2000ms
      try {
        const teacherRef = doc(db, 'teachers', currentUser.uid);
        const teacherSnap = await withTimeout(getDoc(teacherRef), 2000, null);

        if (teacherSnap && teacherSnap.exists()) {
          const data = teacherSnap.data();
          setRole('guru');
          setProfileData(data);
          safeStorage.setItem(`hce:role:${currentUser.uid}`, 'guru');
          safeStorage.setItem(`hce:profile:${currentUser.uid}`, JSON.stringify(data));
        } else if (isKnownTeacher) {
          setRole('guru');
          safeStorage.setItem(`hce:role:${currentUser.uid}`, 'guru');
        } else {
          setRole('siswa');
          safeStorage.setItem(`hce:role:${currentUser.uid}`, 'siswa');
          try {
            const userRef = doc(db, 'users', currentUser.uid);
            const userSnap = await withTimeout(getDoc(userRef), 2000, null);
            if (userSnap && userSnap.exists()) {
              const data = userSnap.data();
              setProfileData(data);
              safeStorage.setItem(`hce:profile:${currentUser.uid}`, JSON.stringify(data));
            }
          } catch {
            // Abaikan jika users/{uid} belum ada
          }
        }
      } catch (err) {
        console.warn('Pengecekan Firestore dilewati (offline/fallback mode):', err);
        if (!isKnownTeacher && !cachedRole) {
          setRole('siswa');
        }
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  return {
    user,
    role,
    profileData,
    loading,
    signOut: signOutUser
  };
}

export default useAuth;
