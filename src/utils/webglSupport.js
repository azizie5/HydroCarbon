/**
 * webglSupport.js
 * Deteksi ketersediaan WebGL (WebGL2 / WebGL) pada peramban.
 */

export function isWebGLAvailable() {
  try {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return false;
    }
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl && typeof gl.getParameter === 'function');
  } catch {
    return false;
  }
}

export default isWebGLAvailable;
