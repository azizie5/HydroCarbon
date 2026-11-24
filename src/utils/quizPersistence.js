/**
 * quizPersistence.js
 * Utilitas persistensi kuis: draf, hasil akhir, antrean sinkronisasi offline Firestore,
 * dan pengecekan versi bank soal.
 */

import { safeStorage } from './safeStorage';

/**
 * Normalisasi ID pengguna (UID Firebase atau 'tamu')
 * @param {any} user
 * @returns {string}
 */
export function normalizeUid(user) {
  if (!user) return 'tamu';
  if (typeof user === 'string') return user;
  return user.uid || 'tamu';
}

/**
 * Menyimpan draf kuis berjalan ke safeStorage
 * Format kunci: hce:draft:{uid}:{attemptId}
 */
export function saveQuizDraft(user, draft) {
  const uid = normalizeUid(user);
  if (!draft || !draft.attemptId) return;

  const key = `hce:draft:${uid}:${draft.attemptId}`;
  safeStorage.setItem(key, JSON.stringify(draft));
  safeStorage.setItem(`hce:active_draft:${uid}`, draft.attemptId);
}

/**
 * Memuat draf kuis yang belum selesai.
 * Jika versi soal berbeda dengan expectedVersion, buang draf dan laporkan expired.
 */
export function loadQuizDraft(user, expectedVersion) {
  const uid = normalizeUid(user);
  const activeAttemptId = safeStorage.getItem(`hce:active_draft:${uid}`);
  if (!activeAttemptId) return null;

  const key = `hce:draft:${uid}:${activeAttemptId}`;
  const raw = safeStorage.getItem(key);
  if (!raw) return null;

  try {
    const draft = JSON.parse(raw);
    if (expectedVersion && draft.questionVersion && draft.questionVersion !== expectedVersion) {
      // Buang draf usang jika versi bank soal berubah
      safeStorage.removeItem(key);
      safeStorage.removeItem(`hce:active_draft:${uid}`);
      return {
        expired: true,
        previousVersion: draft.questionVersion,
        attemptId: activeAttemptId
      };
    }
    return draft;
  } catch {
    return null;
  }
}

/**
 * Menghapus draf kuis tertentu
 */
export function clearQuizDraft(user, attemptId) {
  const uid = normalizeUid(user);
  if (attemptId) {
    safeStorage.removeItem(`hce:draft:${uid}:${attemptId}`);
  }
  safeStorage.removeItem(`hce:active_draft:${uid}`);
}

/**
 * Menyimpan hasil kuis final ke safeStorage
 * Format kunci: hce:result:{uid}:{attemptId}
 */
export function saveQuizResult(user, result) {
  const uid = normalizeUid(user);
  if (!result || !result.attemptId) return;

  const key = `hce:result:${uid}:${result.attemptId}`;
  safeStorage.setItem(key, JSON.stringify(result));
  safeStorage.setItem(`hce:latest_result:${uid}`, result.attemptId);
}

/**
 * Memuat hasil kuis terakhir pengguna
 */
export function loadLatestQuizResult(user) {
  const uid = normalizeUid(user);
  const latestAttemptId = safeStorage.getItem(`hce:latest_result:${uid}`);
  if (!latestAttemptId) return null;

  const key = `hce:result:${uid}:${latestAttemptId}`;
  const raw = safeStorage.getItem(key);
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Menghapus catatan hasil kuis
 */
export function clearQuizResult(user, attemptId) {
  const uid = normalizeUid(user);
  if (attemptId) {
    safeStorage.removeItem(`hce:result:${uid}:${attemptId}`);
  }
  safeStorage.removeItem(`hce:latest_result:${uid}`);
}

/**
 * Memasukkan paket sinkronisasi ke antrean lokal saat offline / jaringan gagal
 */
export function addToSyncQueue(user, payload) {
  const uid = normalizeUid(user);
  if (uid === 'tamu') return;

  const queueKey = `hce:sync_queue:${uid}`;
  const raw = safeStorage.getItem(queueKey);
  let queue = [];
  try {
    if (raw) queue = JSON.parse(raw);
  } catch {
    queue = [];
  }

  // Hindari duplikasi attemptId yang sama di antrean
  const existingIdx = queue.findIndex(item => item.attemptId === payload.attemptId);
  if (existingIdx >= 0) {
    queue[existingIdx] = { ...payload, queuedAt: new Date().toISOString() };
  } else {
    queue.push({ ...payload, queuedAt: new Date().toISOString() });
  }

  safeStorage.setItem(queueKey, JSON.stringify(queue));
}

/**
 * Mengambil seluruh isi antrean sinkronisasi
 */
export function getSyncQueue(user) {
  const uid = normalizeUid(user);
  if (uid === 'tamu') return [];

  const queueKey = `hce:sync_queue:${uid}`;
  const raw = safeStorage.getItem(queueKey);
  try {
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Membersihkan antrean sinkronisasi pengguna
 */
export function clearSyncQueue(user) {
  const uid = normalizeUid(user);
  safeStorage.removeItem(`hce:sync_queue:${uid}`);
}
