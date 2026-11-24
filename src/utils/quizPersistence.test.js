import { describe, it, expect, beforeEach } from 'vitest';
import {
  normalizeUid,
  saveQuizDraft,
  loadQuizDraft,
  clearQuizDraft,
  saveQuizResult,
  loadLatestQuizResult,
  addToSyncQueue,
  getSyncQueue,
  clearSyncQueue,
} from './quizPersistence';
import { safeStorage } from './safeStorage';

describe('quizPersistence utils', () => {
  beforeEach(() => {
    safeStorage.clear();
  });

  describe('normalizeUid', () => {
    it('mengembalikan "tamu" untuk nilai null, undefined, atau objek tanpa uid', () => {
      expect(normalizeUid(null)).toBe('tamu');
      expect(normalizeUid(undefined)).toBe('tamu');
      expect(normalizeUid({})).toBe('tamu');
    });

    it('mengembalikan uid jika input berupa string atau objek pengguna', () => {
      expect(normalizeUid('user_123')).toBe('user_123');
      expect(normalizeUid({ uid: 'siswa_abc' })).toBe('siswa_abc');
    });
  });

  describe('draf kuis dan isolasi antar akun', () => {
    it('menyimpan dan memuat draf kuis dengan versi yang sesuai', () => {
      const attemptId = 'att_001';
      const draft = {
        attemptId,
        questionIndex: 2,
        score: 200,
        questionVersion: '1.0.0',
        userAnswers: [{ questionId: 'q1', isCorrect: true }],
      };

      saveQuizDraft('siswa_1', draft);
      const loaded = loadQuizDraft('siswa_1', '1.0.0');

      expect(loaded).not.toBeNull();
      expect(loaded.attemptId).toBe(attemptId);
      expect(loaded.questionIndex).toBe(2);
      expect(loaded.score).toBe(200);
    });

    it('tidak membocorkan draf antar akun yang berbeda', () => {
      saveQuizDraft('siswa_A', {
        attemptId: 'att_A',
        questionIndex: 3,
        questionVersion: '1.0.0',
      });

      expect(loadQuizDraft('siswa_B', '1.0.0')).toBeNull();
      expect(loadQuizDraft('tamu', '1.0.0')).toBeNull();
    });

    it('membuang draf usang jika versi bank soal berbeda', () => {
      saveQuizDraft('siswa_1', {
        attemptId: 'att_old',
        questionIndex: 4,
        questionVersion: '0.9.0',
      });

      const loaded = loadQuizDraft('siswa_1', '1.0.0');
      expect(loaded).toEqual({
        expired: true,
        previousVersion: '0.9.0',
        attemptId: 'att_old',
      });

      // Panggilan berikutnya memastikan draf sudah bersih
      expect(loadQuizDraft('siswa_1', '1.0.0')).toBeNull();
    });

    it('dapat membersihkan draf kuis secara manual', () => {
      saveQuizDraft('tamu', {
        attemptId: 'att_tamu',
        questionIndex: 1,
        questionVersion: '1.0.0',
      });
      clearQuizDraft('tamu', 'att_tamu');

      expect(loadQuizDraft('tamu', '1.0.0')).toBeNull();
    });
  });

  describe('hasil akhir kuis (result persistence)', () => {
    it('menyimpan hasil kuis dan memuatnya kembali setelah refresh', () => {
      const result = {
        attemptId: 'att_final',
        percent: 87.5,
        gamePoints: 700,
        status: 'Sangat Baik',
      };

      saveQuizResult('siswa_1', result);
      const loaded = loadLatestQuizResult('siswa_1');

      expect(loaded).toEqual(result);
      expect(loadLatestQuizResult('siswa_2')).toBeNull();
    });
  });

  describe('antrean sinkronisasi offline (sync queue)', () => {
    it('menyimpan antrean sinkronisasi untuk siswa dan tidak untuk tamu', () => {
      addToSyncQueue('tamu', { attemptId: 'att_tamu' });
      expect(getSyncQueue('tamu')).toEqual([]);

      addToSyncQueue('siswa_1', { attemptId: 'att_sync_1', percent: 75 });
      const queue = getSyncQueue('siswa_1');
      expect(queue.length).toBe(1);
      expect(queue[0].attemptId).toBe('att_sync_1');

      clearSyncQueue('siswa_1');
      expect(getSyncQueue('siswa_1')).toEqual([]);
    });
  });
});
