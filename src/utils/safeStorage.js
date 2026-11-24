/**
 * safeStorage.js
 * Penyimpanan aman dengan fallback memori ketika localStorage / sessionStorage
 * tidak tersedia atau melempar SecurityError (misal: private browsing / cookie diblokir).
 */

const localMemoryFallback = new Map();
const sessionMemoryFallback = new Map();

/**
 * Mengakses objek Storage dengan aman tanpa menyebabkan SecurityError unhandled.
 * @param {'localStorage' | 'sessionStorage'} type
 * @returns {Storage | null}
 */
function getStorage(type = 'localStorage') {
  try {
    if (typeof window !== 'undefined' && window[type]) {
      return window[type];
    }
  } catch {
    // Akses diblokir oleh browser (SecurityError / DOMException)
  }
  return null;
}

/**
 * Mengecek apakah storage browser benar-benar berfungsi dan dapat menyimpan data secara persisten.
 * @returns {boolean}
 */
export function isPersistent() {
  try {
    const storage = getStorage('localStorage');
    if (!storage) return false;
    const testKey = '__hce_storage_test__';
    storage.setItem(testKey, '1');
    const read = storage.getItem(testKey);
    storage.removeItem(testKey);
    return read === '1';
  } catch {
    return false;
  }
}

/**
 * Mengambil data dari safeStorage
 * @param {string} key
 * @returns {string | null}
 */
export function getItem(key) {
  try {
    const storage = getStorage('localStorage');
    if (storage) {
      const val = storage.getItem(key);
      if (val !== null) return val;
    }
  } catch {
    // Gagal membaca localStorage, beralih ke fallback memori
  }
  return localMemoryFallback.has(key) ? localMemoryFallback.get(key) : null;
}

/**
 * Menyimpan data ke safeStorage
 * @param {string} key
 * @param {any} value
 */
export function setItem(key, value) {
  const strVal = String(value);
  try {
    const storage = getStorage('localStorage');
    if (storage) {
      storage.setItem(key, strVal);
      localMemoryFallback.set(key, strVal);
      return;
    }
  } catch {
    // Gagal menulis ke localStorage (misal QuotaExceeded atau SecurityError)
  }
  localMemoryFallback.set(key, strVal);
}

/**
 * Menghapus data dari safeStorage
 * @param {string} key
 */
export function removeItem(key) {
  try {
    const storage = getStorage('localStorage');
    if (storage) {
      storage.removeItem(key);
    }
  } catch {
    // Abaikan error pada browser
  }
  localMemoryFallback.delete(key);
}

/**
 * Membersihkan semua data di safeStorage
 */
export function clear() {
  try {
    const storage = getStorage('localStorage');
    if (storage) {
      storage.clear();
    }
  } catch {
    // Abaikan error
  }
  localMemoryFallback.clear();
}

/**
 * Penyimpanan sesi aman (sessionStorage) dengan fallback memori
 */
export const safeSessionStorage = {
  getItem(key) {
    try {
      const storage = getStorage('sessionStorage');
      if (storage) {
        const val = storage.getItem(key);
        if (val !== null) return val;
      }
    } catch {
      // Abaikan
    }
    return sessionMemoryFallback.has(key) ? sessionMemoryFallback.get(key) : null;
  },
  setItem(key, value) {
    const strVal = String(value);
    try {
      const storage = getStorage('sessionStorage');
      if (storage) {
        storage.setItem(key, strVal);
        sessionMemoryFallback.set(key, strVal);
        return;
      }
    } catch {
      // Abaikan
    }
    sessionMemoryFallback.set(key, strVal);
  },
  removeItem(key) {
    try {
      const storage = getStorage('sessionStorage');
      if (storage) {
        storage.removeItem(key);
      }
    } catch {
      // Abaikan
    }
    sessionMemoryFallback.delete(key);
  },
  clear() {
    try {
      const storage = getStorage('sessionStorage');
      if (storage) {
        storage.clear();
      }
    } catch {
      // Abaikan
    }
    sessionMemoryFallback.clear();
  }
};

export const safeStorage = {
  getItem,
  setItem,
  removeItem,
  clear,
  isPersistent
};

export default safeStorage;
