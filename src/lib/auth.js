/**
 * auth.js
 * Manajemen autentikasi Firebase untuk Siswa dan Guru:
 * - Autentikasi ketat peran Guru via koleksi Firestore `teachers/{uid}`
 * - Pendaftaran khusus untuk Siswa (Akun Guru dikelola manual di Firebase Console)
 * - Pemetaan kode error ke Bahasa Indonesia
 * - Hook `useAuth()` berbasis onAuthStateChanged
 */

import { useState, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut as firebaseSignOut,
  onAuthStateChanged
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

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
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    // Perbarui jejak akses siswa
    try {
      const userRef = doc(db, 'users', cred.user.uid);
      await setDoc(
        userRef,
        {
          fullName: cred.user.displayName || email.split('@')[0],
          email: cred.user.email,
          updatedAt: new Date().toISOString()
        },
        { merge: true }
      );
    } catch {
      // Abaikan kendala update non-kritis
    }
    return cred;
  } catch (err) {
    const customErr = new Error(mapAuthErrorMessage(err.code));
    customErr.code = err.code;
    throw customErr;
  }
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
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const cleanName = nama ? nama.trim() : email.split('@')[0];

    await updateProfile(cred.user, { displayName: cleanName });

    // Tulis dokumen awal siswa di users/{uid}
    const userRef = doc(db, 'users', cred.user.uid);
    await setDoc(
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
    );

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
 * Jika tidak ditemukan di koleksi teachers, langsung sign out dan lemparkan error "Akun ini bukan akun guru."
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ user: import('firebase/auth').User, teacherData: any }>}
 */
export async function signInTeacher(email, password) {
  let cred;
  try {
    cred = await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    const customErr = new Error(mapAuthErrorMessage(err.code));
    customErr.code = err.code;
    throw customErr;
  }

  try {
    const teacherRef = doc(db, 'teachers', cred.user.uid);
    const teacherSnap = await getDoc(teacherRef);

    if (!teacherSnap.exists()) {
      await firebaseSignOut(auth);
      const notTeacherErr = new Error('Akun ini bukan akun guru.');
      notTeacherErr.code = 'auth/not-a-teacher';
      throw notTeacherErr;
    }

    return {
      user: cred.user,
      teacherData: teacherSnap.data()
    };
  } catch (err) {
    if (err.code === 'auth/not-a-teacher') throw err;
    // Jika getDoc gagal karena kendala jaringan / permission
    await firebaseSignOut(auth);
    const customErr = new Error(err.message || 'Gagal memverifikasi status pendidik.');
    customErr.code = err.code || 'auth/verification-failed';
    throw customErr;
  }
}

/**
 * Keluar dari sesi akun saat ini
 * @returns {Promise<void>}
 */
export async function signOutUser() {
  return firebaseSignOut(auth);
}

/**
 * Hook autentikasi reaktif useAuth()
 * Mengembalikan { user, role, profileData, loading, signOut }
 * Role 'guru' HANYA diberikan jika dokumen `teachers/{uid}` ada di Firestore.
 */
export function useAuth() {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null); // 'guru' | 'siswa' | null
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);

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
      try {
        const teacherRef = doc(db, 'teachers', currentUser.uid);
        const teacherSnap = await getDoc(teacherRef);

        if (teacherSnap.exists()) {
          setRole('guru');
          setProfileData(teacherSnap.data());
        } else {
          setRole('siswa');
          try {
            const userRef = doc(db, 'users', currentUser.uid);
            const userSnap = await getDoc(userRef);
            setProfileData(userSnap.exists() ? userSnap.data() : null);
          } catch {
            setProfileData(null);
          }
        }
      } catch (err) {
        console.warn('Gagal membaca peran pengguna dari Firestore:', err);
        setRole('siswa');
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
