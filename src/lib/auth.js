/**
 * auth.js
 * Manajemen autentikasi Firebase terpadu untuk Siswa dan Guru:
 * - Login universal (Email/Sandi & Google OAuth) yang memeriksa peran melalui koleksi Firestore `teachers/{uid}`
 * - Identitas pengguna diambil murni dari akun Firebase Auth / dokumen Firestore yang masuk
 * - Respons cepat melalui safeStorage cache dengan batas waktu (timeout) pada operasi Firestore
 * - Pemetaan kode error ke Bahasa Indonesia
 * - Hook `useAuth()` berbasis onAuthStateChanged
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
 * Helper internal: periksa apakah UID atau Email terdaftar sebagai guru dan sinkronkan cache/profil.
 * Mendukung pencarian melalui:
 * 1. Koleksi `teachers/{uid}` (rekomendasi berbasis UID)
 * 2. Koleksi `teachers/{email}` (memudahkan admin menambahkan guru sebelum akun pertama kali login)
 * 3. Koleksi `users/{uid}` dengan field `role === 'guru'`
 * @param {import('firebase/auth').User} user
 * @returns {Promise<{ role: 'guru' | 'siswa', profileData: any }>}
 */
async function resolveUserRoleAndSync(user) {
  let detectedRole = 'siswa';
  let profileData = null;

  try {
    // 1. Cek teachers/{uid}
    const teacherRef = doc(db, 'teachers', user.uid);
    let teacherSnap = await withTimeout(getDoc(teacherRef), 2000, null);

    // 2. Cek teachers/{email} jika belum ditemukan
    if ((!teacherSnap || !teacherSnap.exists()) && user.email) {
      const emailTeacherRef = doc(db, 'teachers', user.email.toLowerCase().trim());
      teacherSnap = await withTimeout(getDoc(emailTeacherRef), 2000, null);
    }

    // 3. Cek users/{uid} jika memiliki atribut role === 'guru'
    if (!teacherSnap || !teacherSnap.exists()) {
      const userDocRef = doc(db, 'users', user.uid);
      const userDocSnap = await withTimeout(getDoc(userDocRef), 2000, null);
      if (userDocSnap && userDocSnap.exists() && userDocSnap.data()?.role === 'guru') {
        teacherSnap = userDocSnap;
      }
    }

    if (teacherSnap && teacherSnap.exists()) {
      detectedRole = 'guru';
      profileData = teacherSnap.data();
      safeStorage.setItem(`hce:profile:${user.uid}`, JSON.stringify(profileData));
    }
  } catch {
    // Fallback ke siswa jika Firestore tidak terjangkau
  }

  safeStorage.setItem(`hce:role:${user.uid}`, detectedRole);

  if (detectedRole === 'siswa') {
    const actualName = user.displayName || user.email?.split('@')[0] || user.email || '';
    try {
      const userRef = doc(db, 'users', user.uid);
      withTimeout(
        setDoc(
          userRef,
          {
            fullName: actualName,
            email: user.email,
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

  return { role: detectedRole, profileData };
}

/**
 * Masuk universal dengan Email & Kata Sandi.
 * Otomatis mengenali peran Guru (`teachers/{uid}`) atau Siswa.
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ user: import('firebase/auth').User, role: 'guru' | 'siswa', profileData: any }>}
 */
export async function signInAccount(email, password) {
  let cred;
  try {
    cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  } catch (err) {
    const customErr = new Error(mapAuthErrorMessage(err.code));
    customErr.code = err.code;
    throw customErr;
  }

  const { role, profileData } = await resolveUserRoleAndSync(cred.user);
  return { user: cred.user, role, profileData };
}

/**
 * Masuk sebagai Siswa
 * @param {string} email
 * @param {string} password
 * @returns {Promise<import('firebase/auth').UserCredential>}
 */
export async function signInStudent(email, password) {
  let cred;
  try {
    cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  } catch (err) {
    const customErr = new Error(mapAuthErrorMessage(err.code));
    customErr.code = err.code;
    throw customErr;
  }

  await resolveUserRoleAndSync(cred.user);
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
 * Jika tidak ditemukan di koleksi teachers, langsung sign out dan lempar error.
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ user: import('firebase/auth').User, teacherData: any }>}
 */
export async function signInTeacher(email, password) {
  let cred;
  try {
    cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  } catch (err) {
    const customErr = new Error(mapAuthErrorMessage(err.code));
    customErr.code = err.code;
    throw customErr;
  }

  try {
    const teacherRef = doc(db, 'teachers', cred.user.uid);
    let teacherSnap = await withTimeout(getDoc(teacherRef), 2500, null);

    if ((!teacherSnap || !teacherSnap.exists()) && cred.user.email) {
      const emailTeacherRef = doc(db, 'teachers', cred.user.email.toLowerCase().trim());
      teacherSnap = await withTimeout(getDoc(emailTeacherRef), 2500, null);
    }

    if (!teacherSnap || !teacherSnap.exists()) {
      const userDocRef = doc(db, 'users', cred.user.uid);
      const userDocSnap = await withTimeout(getDoc(userDocRef), 2500, null);
      if (userDocSnap && userDocSnap.exists() && userDocSnap.data()?.role === 'guru') {
        teacherSnap = userDocSnap;
      }
    }

    if (teacherSnap && teacherSnap.exists()) {
      const data = teacherSnap.data();
      safeStorage.setItem(`hce:role:${cred.user.uid}`, 'guru');
      safeStorage.setItem(`hce:profile:${cred.user.uid}`, JSON.stringify(data));
      return {
        user: cred.user,
        teacherData: data
      };
    }

    await firebaseSignOut(auth);
    safeStorage.removeItem(`hce:role:${cred.user.uid}`);
    safeStorage.removeItem(`hce:profile:${cred.user.uid}`);
    const notTeacherErr = new Error('Akun ini bukan akun guru.');
    notTeacherErr.code = 'auth/not-a-teacher';
    throw notTeacherErr;
  } catch (err) {
    if (err.code === 'auth/not-a-teacher') throw err;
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

  const { role } = await resolveUserRoleAndSync(cred.user);
  return { user: cred.user, role };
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
 */
export function useAuth() {
  const [user, setUser] = useState(() => auth.currentUser);
  const [role, setRole] = useState(() => {
    if (auth.currentUser) {
      return safeStorage.getItem(`hce:role:${auth.currentUser.uid}`) || null;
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

      const cachedRole = safeStorage.getItem(`hce:role:${currentUser.uid}`);
      if (cachedRole) {
        setRole(cachedRole);
        setLoading(false);
      }

      try {
        const teacherRef = doc(db, 'teachers', currentUser.uid);
        const teacherSnap = await withTimeout(getDoc(teacherRef), 2000, null);

        if (teacherSnap && teacherSnap.exists()) {
          const data = teacherSnap.data();
          setRole('guru');
          setProfileData(data);
          safeStorage.setItem(`hce:role:${currentUser.uid}`, 'guru');
          safeStorage.setItem(`hce:profile:${currentUser.uid}`, JSON.stringify(data));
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
        if (!cachedRole) {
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
