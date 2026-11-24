import { describe, it, expect } from 'vitest';
import { mapAuthErrorMessage } from './auth';

describe('auth error message mapping', () => {
  it('memetakan invalid-credential ke pesan ramah bahasa Indonesia', () => {
    expect(mapAuthErrorMessage('auth/invalid-credential')).toBe(
      'Email atau kata sandi tidak sesuai. Silakan periksa kembali.'
    );
  });

  it('memetakan user-not-found ke pesan ramah bahasa Indonesia', () => {
    expect(mapAuthErrorMessage('auth/user-not-found')).toBe(
      'Email atau kata sandi tidak sesuai. Silakan periksa kembali.'
    );
  });

  it('memetakan wrong-password ke pesan ramah bahasa Indonesia', () => {
    expect(mapAuthErrorMessage('auth/wrong-password')).toBe(
      'Email atau kata sandi tidak sesuai. Silakan periksa kembali.'
    );
  });

  it('memetakan too-many-requests ke pesan pembatasan akses', () => {
    expect(mapAuthErrorMessage('auth/too-many-requests')).toBe(
      'Terlalu banyak percobaan gagal. Silakan tunggu beberapa saat sebelum mencoba lagi.'
    );
  });

  it('memetakan not-a-teacher ke pesan penolakan bukan akun guru', () => {
    expect(mapAuthErrorMessage('auth/not-a-teacher')).toBe('Akun ini bukan akun guru.');
  });

  it('memetakan email-already-in-use ke pesan informatif', () => {
    expect(mapAuthErrorMessage('auth/email-already-in-use')).toBe(
      'Alamat email ini sudah terdaftar. Silakan gunakan menu masuk.'
    );
  });
});
