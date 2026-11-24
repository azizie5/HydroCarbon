import { describe, it, expect } from 'vitest';
import {
  KKM,
  THRESHOLD_SANGAT_BAIK,
  POINTS_PER_CORRECT,
  calcPercent,
  getPredicate,
  formatPercent,
  calcGamePoints,
} from './scoring';

describe('scoring utils', () => {
  const TOTAL_QUESTIONS = 8;

  it('memiliki konstanta kriteria ketuntasan yang benar', () => {
    expect(KKM).toBe(60);
    expect(THRESHOLD_SANGAT_BAIK).toBe(80);
    expect(POINTS_PER_CORRECT).toBe(100);
  });

  describe('calcPercent & formatPercent & getPredicate untuk total 8 soal', () => {
    it('0 benar dari 8 -> 0%, format "0%", Perlu Remedial, 0 poin game', () => {
      const percent = calcPercent(0, TOTAL_QUESTIONS);
      expect(percent).toBe(0);
      expect(formatPercent(percent)).toBe('0%');
      expect(getPredicate(percent)).toBe('Perlu Remedial');
      expect(calcGamePoints(0)).toBe(0);
    });

    it('1 benar dari 8 -> 12.5%, format "13%", Perlu Remedial, 100 poin game', () => {
      const percent = calcPercent(1, TOTAL_QUESTIONS);
      expect(percent).toBe(12.5);
      expect(formatPercent(percent)).toBe('13%');
      expect(getPredicate(percent)).toBe('Perlu Remedial');
      expect(calcGamePoints(1)).toBe(100);
    });

    it('4 benar dari 8 -> 50%, format "50%", Perlu Remedial, 400 poin game', () => {
      const percent = calcPercent(4, TOTAL_QUESTIONS);
      expect(percent).toBe(50);
      expect(formatPercent(percent)).toBe('50%');
      expect(getPredicate(percent)).toBe('Perlu Remedial');
      expect(calcGamePoints(4)).toBe(400);
    });

    it('5 benar dari 8 -> 62.5%, format "63%", Baik (>= KKM 60), 500 poin game', () => {
      const percent = calcPercent(5, TOTAL_QUESTIONS);
      expect(percent).toBe(62.5);
      expect(formatPercent(percent)).toBe('63%');
      expect(getPredicate(percent)).toBe('Baik');
      expect(calcGamePoints(5)).toBe(500);
    });

    it('6 benar dari 8 -> 75%, format "75%", Baik, 600 poin game', () => {
      const percent = calcPercent(6, TOTAL_QUESTIONS);
      expect(percent).toBe(75);
      expect(formatPercent(percent)).toBe('75%');
      expect(getPredicate(percent)).toBe('Baik');
      expect(calcGamePoints(6)).toBe(600);
    });

    it('7 benar dari 8 -> 87.5%, format "88%", Sangat Baik (>= 80), 700 poin game', () => {
      const percent = calcPercent(7, TOTAL_QUESTIONS);
      expect(percent).toBe(87.5);
      expect(formatPercent(percent)).toBe('88%');
      expect(getPredicate(percent)).toBe('Sangat Baik');
      expect(calcGamePoints(7)).toBe(700);
    });

    it('8 benar dari 8 -> 100%, format "100%", Sangat Baik, 800 poin game', () => {
      const percent = calcPercent(8, TOTAL_QUESTIONS);
      expect(percent).toBe(100);
      expect(formatPercent(percent)).toBe('100%');
      expect(getPredicate(percent)).toBe('Sangat Baik');
      expect(calcGamePoints(8)).toBe(800);
    });
  });

  describe('pengujian batas ambang kelulusan (boundary tests)', () => {
    it('batas 59.9 -> Perlu Remedial', () => {
      expect(getPredicate(59.9)).toBe('Perlu Remedial');
      expect(formatPercent(59.9)).toBe('60%');
    });

    it('batas 60.0 (KKM) -> Baik', () => {
      expect(getPredicate(60.0)).toBe('Baik');
      expect(formatPercent(60.0)).toBe('60%');
    });

    it('batas 79.9 -> Baik', () => {
      expect(getPredicate(79.9)).toBe('Baik');
      expect(formatPercent(79.9)).toBe('80%');
    });

    it('batas 80.0 (THRESHOLD_SANGAT_BAIK) -> Sangat Baik', () => {
      expect(getPredicate(80.0)).toBe('Sangat Baik');
      expect(formatPercent(80.0)).toBe('80%');
    });
  });

  describe('edge cases', () => {
    it('menangani total 0 tanpa melempar divide by zero NaN', () => {
      expect(calcPercent(0, 0)).toBe(0);
      expect(calcPercent(5, 0)).toBe(0);
    });

    it('formatPercent menangani input non-angka dengan aman', () => {
      expect(formatPercent(null)).toBe('0%');
      expect(formatPercent(undefined)).toBe('0%');
      expect(formatPercent(NaN)).toBe('0%');
    });
  });
});
