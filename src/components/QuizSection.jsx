import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { QUIZ_QUESTIONS, QUESTION_BANK_VERSION } from '../data/hydrocarbonData';
import { auth, db } from '../firebase/config';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { calcPercent, getPredicate, formatPercent } from '../utils/scoring';
import {
  saveQuizDraft,
  loadQuizDraft,
  clearQuizDraft,
  saveQuizResult,
  loadLatestQuizResult,
  addToSyncQueue,
  getSyncQueue,
  clearSyncQueue
} from '../utils/quizPersistence';
import { 
  Trophy, 
  Flame, 
  CheckCircle, 
  XCircle, 
  ArrowRight, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  Award, 
  Zap,
  Check,
  Loader2,
  CloudOff,
  AlertCircle,
  Play
} from 'lucide-react';

export default function QuizSection() {
  const [attemptId, setAttemptId] = useState(() => 'att_' + Date.now());
  const [startedAt, setStartedAt] = useState(() => new Date().toISOString());
  const attemptIdRef = useRef(attemptId);
  const startedAtRef = useRef(startedAt);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [userAnswers, setUserAnswers] = useState([]);
  const [isQuizCompleted, setIsQuizCompleted] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Status sinkronisasi & persistensi
  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle' | 'syncing' | 'saved' | 'error'
  const [pendingDraft, setPendingDraft] = useState(null);
  const [versionNotice, setVersionNotice] = useState(null);
  const [completedResult, setCompletedResult] = useState(null);

  useEffect(() => {
    attemptIdRef.current = attemptId;
  }, [attemptId]);

  useEffect(() => {
    startedAtRef.current = startedAt;
  }, [startedAt]);

  const totalQuestions = QUIZ_QUESTIONS.length;
  const currentQ = QUIZ_QUESTIONS[currentQuestionIndex];

  // Web Audio API Synthesizer
  const playSoundEffect = (type) => {
    if (!soundEnabled) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();

      if (type === 'correct') {
        const notes = [523.25, 659.25, 783.99];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.08);
          gain.gain.setValueAtTime(0.12, ctx.currentTime + idx * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.08 + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + idx * 0.08);
          osc.stop(ctx.currentTime + idx * 0.08 + 0.35);
        });
      } else if (type === 'wrong') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(180, ctx.currentTime);
        osc.frequency.setValueAtTime(140, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.25);
      } else if (type === 'victory') {
        [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.1);
          gain.gain.setValueAtTime(0.18, ctx.currentTime + idx * 0.1);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.1 + 0.45);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + idx * 0.1);
          osc.stop(ctx.currentTime + idx * 0.1 + 0.45);
        });
      }
    } catch (e) {
      console.warn("AudioContext notice:", e);
    }
  };

  // Sinkronisasi attempt ke Firestore (Hanya untuk siswa yang login)
  const syncAttempt = async (status, answers, currentScore, isFinal = false) => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;
    const currentAttemptId = attemptIdRef.current;
    const currentCorrect = answers.filter(a => a.isCorrect).length;
    const calculatedPercent = calcPercent(currentCorrect, totalQuestions);

    const payload = {
      attemptId: currentAttemptId,
      startedAt: startedAtRef.current,
      finishedAt: isFinal ? new Date().toISOString() : null,
      status,
      questionVersion: QUESTION_BANK_VERSION,
      answers: answers.map(a => ({
        questionId: a.questionId,
        selected: a.selected,
        correct: a.correct,
        isCorrect: a.isCorrect
      })),
      correctCount: currentCorrect,
      totalQuestions,
      percent: calculatedPercent,
      gamePoints: currentScore
    };

    setSyncStatus('syncing');
    try {
      const attemptDocRef = doc(db, 'users', uid, 'attempts', currentAttemptId);
      await setDoc(attemptDocRef, payload, { merge: true });

      if (isFinal) {
        const userDocRef = doc(db, 'users', uid);
        const userSnap = await getDoc(userDocRef);
        const prevData = userSnap.exists() ? userSnap.data() : {};
        const prevBest = typeof prevData.bestPercent === 'number'
          ? prevData.bestPercent
          : (typeof prevData.percent === 'number' ? prevData.percent : 0);
        const bestPercent = Math.max(prevBest, calculatedPercent);

        await setDoc(userDocRef, {
          fullName: auth.currentUser.displayName || auth.currentUser.email?.split('@')[0] || auth.currentUser.email,
          email: auth.currentUser.email,
          bestPercent,
          lastPercent: calculatedPercent,
          lastAttemptId: currentAttemptId,
          percent: calculatedPercent,
          gamePoints: currentScore,
          totalScore: currentScore,
          correctCount: currentCorrect,
          totalQuestions,
          materiProgress: Math.round(bestPercent),
          status: getPredicate(bestPercent),
          role: 'siswa',
          updatedAt: new Date().toISOString()
        }, { merge: true });
      }

      setSyncStatus('saved');
    } catch (err) {
      console.warn("Sinkronisasi Firestore gagal, menyimpan ke antrean offline:", err);
      setSyncStatus('error');
      addToSyncQueue(auth.currentUser, payload);
    }
  };

  // Mengirim ulang antrean sinkronisasi offline jika jaringan pulih
  const flushSyncQueue = async () => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;
    const queue = getSyncQueue(auth.currentUser);
    if (!queue || queue.length === 0) return;

    try {
      for (const item of queue) {
        const attemptDocRef = doc(db, 'users', uid, 'attempts', item.attemptId);
        await setDoc(attemptDocRef, item, { merge: true });
      }
      clearSyncQueue(auth.currentUser);
      setSyncStatus('saved');
    } catch (err) {
      console.warn("Gagal menguras antrean sinkronisasi:", err);
    }
  };

  // Listener autentikasi pengguna untuk memulihkan draf / hasil per-akun
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setSyncStatus('idle');
      const draftResult = loadQuizDraft(user, QUESTION_BANK_VERSION);
      if (draftResult?.expired) {
        setVersionNotice(
          `Versi bank soal telah diperbarui ke v${QUESTION_BANK_VERSION}. Draf pengerjaan sebelumnya telah direset.`
        );
        setPendingDraft(null);
      } else if (draftResult && draftResult.attemptId) {
        setPendingDraft(draftResult);
      } else {
        setPendingDraft(null);
        const latestResult = loadLatestQuizResult(user);
        if (latestResult && latestResult.attemptId) {
          setCompletedResult(latestResult);
        }
      }
      flushSyncQueue();
    });

    const handleOnline = () => {
      flushSyncQueue();
    };
    window.addEventListener('online', handleOnline);

    return () => {
      unsubscribe();
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const handleResumeDraft = () => {
    if (!pendingDraft) return;
    setAttemptId(pendingDraft.attemptId);
    attemptIdRef.current = pendingDraft.attemptId;
    setCurrentQuestionIndex(pendingDraft.questionIndex || 0);
    setUserAnswers(pendingDraft.userAnswers || []);
    setScore(pendingDraft.score || 0);
    setStreak(pendingDraft.streak || 0);
    setMaxStreak(pendingDraft.maxStreak || 0);
    setStartedAt(pendingDraft.startedAt || new Date().toISOString());
    startedAtRef.current = pendingDraft.startedAt || new Date().toISOString();
    setSelectedOption(pendingDraft.selectedOption !== undefined ? pendingDraft.selectedOption : null);
    setIsAnswerSubmitted(pendingDraft.isAnswerSubmitted || false);
    setIsQuizCompleted(false);
    setCompletedResult(null);
    setPendingDraft(null);
  };

  const handleRestartQuiz = () => {
    const user = auth.currentUser;
    if (attemptId) {
      clearQuizDraft(user, attemptId);
    }
    const newAttemptId = 'att_' + Date.now();
    const newStartedAt = new Date().toISOString();
    setAttemptId(newAttemptId);
    attemptIdRef.current = newAttemptId;
    setStartedAt(newStartedAt);
    startedAtRef.current = newStartedAt;

    setCurrentQuestionIndex(0);
    setSelectedOption(null);
    setIsAnswerSubmitted(false);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setUserAnswers([]);
    setIsQuizCompleted(false);
    setCompletedResult(null);
    setPendingDraft(null);
    setSyncStatus('idle');
  };

  const handleSelectOption = (index) => {
    if (isAnswerSubmitted) return;
    setSelectedOption(index);
  };

  const handleSubmitAnswer = () => {
    if (selectedOption === null || isAnswerSubmitted) return;

    const isCorrect = selectedOption === currentQ.correctIndex;
    setIsAnswerSubmitted(true);

    const newStreak = isCorrect ? streak + 1 : 0;
    setStreak(newStreak);
    if (newStreak > maxStreak) {
      setMaxStreak(newStreak);
    }

    let updatedScore = score;
    if (isCorrect) {
      const streakBonus = (newStreak - 1) * 20;
      updatedScore = score + 100 + Math.max(0, streakBonus);
      setScore(updatedScore);
      playSoundEffect('correct');

      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#4B9F84', '#6DBDA3', '#FAF6EF', '#F59E0B']
      });
    } else {
      playSoundEffect('wrong');
    }

    const updatedAnswers = [
      ...userAnswers,
      {
        questionId: currentQ.id,
        question: currentQ.question,
        selected: selectedOption,
        correct: currentQ.correctIndex,
        isCorrect,
        explanation: currentQ.explanation
      }
    ];
    setUserAnswers(updatedAnswers);

    // Simpan draf ke safeStorage & sinkronkan draft attempt ke Firestore
    saveQuizDraft(auth.currentUser, {
      attemptId: attemptIdRef.current,
      questionIndex: currentQuestionIndex,
      selectedOption,
      isAnswerSubmitted: true,
      userAnswers: updatedAnswers,
      score: updatedScore,
      streak: newStreak,
      maxStreak: Math.max(maxStreak, newStreak),
      startedAt: startedAtRef.current,
      questionVersion: QUESTION_BANK_VERSION
    });

    syncAttempt('draft', updatedAnswers, updatedScore, false);
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      const nextIndex = currentQuestionIndex + 1;
      setCurrentQuestionIndex(nextIndex);
      setSelectedOption(null);
      setIsAnswerSubmitted(false);

      saveQuizDraft(auth.currentUser, {
        attemptId: attemptIdRef.current,
        questionIndex: nextIndex,
        selectedOption: null,
        isAnswerSubmitted: false,
        userAnswers,
        score,
        streak,
        maxStreak,
        startedAt: startedAtRef.current,
        questionVersion: QUESTION_BANK_VERSION
      });
    } else {
      setIsQuizCompleted(true);
      playSoundEffect('victory');
      confetti({
        particleCount: 100,
        spread: 90,
        origin: { y: 0.5 },
        colors: ['#4B9F84', '#10B981', '#F59E0B', '#3B82F6']
      });

      const currentCorrect = userAnswers.filter(a => a.isCorrect).length;
      const percent = calcPercent(currentCorrect, totalQuestions);
      const predicate = getPredicate(percent);

      const resultPayload = {
        attemptId: attemptIdRef.current,
        startedAt: startedAtRef.current,
        finishedAt: new Date().toISOString(),
        questionVersion: QUESTION_BANK_VERSION,
        correctCount: currentCorrect,
        totalQuestions,
        percent,
        gamePoints: score,
        predicate,
        userAnswers
      };

      // Bersihkan draf & simpan hasil akhir permanen ke safeStorage
      clearQuizDraft(auth.currentUser, attemptIdRef.current);
      saveQuizResult(auth.currentUser, resultPayload);
      setCompletedResult(resultPayload);

      // Sinkronkan hasil final ke Firestore
      syncAttempt('final', userAnswers, score, true);
    }
  };

  // Perhitungan evaluasi nilai aktif atau hasil tersimpan
  const activeAnswers = completedResult ? completedResult.userAnswers : userAnswers;
  const activeCorrect = activeAnswers.filter(a => a.isCorrect).length;
  const activePercent = completedResult ? completedResult.percent : calcPercent(activeCorrect, totalQuestions);
  const activePredicate = completedResult ? completedResult.predicate : getPredicate(activePercent);
  const activeScore = completedResult ? completedResult.gamePoints : score;

  const getBadgeInfo = () => {
    if (activePredicate === 'Sangat Baik') {
      return {
        title: "Master Kimia Hidrokarbon 🏆",
        desc: "Luar biasa! Pemahamanmu mengenai Alkana, Alkena, Alkuna, serta Isomer sangat mendalam.",
        badgeColor: "bg-emerald-100 text-emerald-900 border-emerald-300"
      };
    } else if (activePredicate === 'Baik') {
      return {
        title: "Peneliti Berbakat 🧪",
        desc: "Bagus sekali! Kamu sudah menguasai sebagian besar konsep penting tata nama dan struktur.",
        badgeColor: "bg-amber-100 text-amber-900 border-amber-300"
      };
    } else {
      return {
        title: "Calon Ahli Kimia 🔬",
        desc: "Tetap semangat! Pelajari kembali materi modul dan bentuk molekul di Lab 3D untuk memperkuat dasar.",
        badgeColor: "bg-stone-100 text-stone-800 border-stone-300"
      };
    }
  };

  const isShowingCompleted = isQuizCompleted || (completedResult !== null && pendingDraft === null && userAnswers.length === 0);

  return (
    <section id="quiz" className="py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      {/* Section Header */}
      <div className="text-center max-w-2xl mx-auto mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100/80 text-emerald-800 text-xs font-semibold uppercase tracking-wider mb-3">
          <Zap className="w-3.5 h-3.5 text-emerald-600" />
          Kuis Interaktif & Gamifikasi
        </div>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-800 tracking-tight font-heading">
          Uji Pemahaman Hidrokarbon
        </h2>
        <p className="mt-3 text-base text-stone-600">
          Uji ketangkasan konsep tata nama IUPAC, ikatan jenuh/tak jenuh, dan isomer dengan animasi feedback langsung serta poin skor!
        </p>
      </div>

      {/* Banner Notifikasi Pembaruan Versi Soal */}
      {versionNotice && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>{versionNotice}</span>
          </div>
          <button
            onClick={() => setVersionNotice(null)}
            className="text-xs font-bold text-amber-800 hover:underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Banner Pemulihan Draf Kuis */}
      {pendingDraft && !isShowingCompleted && (
        <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-emerald-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 font-bold text-sm sm:text-base text-emerald-900 font-heading">
              <Play className="w-4 h-4 text-emerald-700" />
              <span>Draf Pengerjaan Kuis Ditemukan!</span>
            </div>
            <p className="text-xs text-stone-600">
              Anda memiliki sesi kuis yang belum selesai (Soal {(pendingDraft.questionIndex || 0) + 1} dari {totalQuestions}, Skor {pendingDraft.score || 0} Pts).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              onClick={handleResumeDraft}
              className="flex-1 sm:flex-none px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Lanjutkan Kuis</span>
            </button>
            <button
              onClick={handleRestartQuiz}
              className="flex-1 sm:flex-none px-3.5 py-2 bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Mulai Ulang</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Quiz Box */}
      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xl overflow-hidden">
        
        {/* Top Gamification Bar (Status, Score, Streak, Sound, Status Sync) */}
        <div className="p-4 sm:p-6 bg-[#FAF7F2] border-b border-stone-200 flex flex-wrap items-center justify-between gap-3">
          
          {/* Question Counter & Progress */}
          <div className="flex items-center gap-3">
            <span className="font-heading font-bold text-sm sm:text-base text-stone-800">
              Soal {Math.min(currentQuestionIndex + 1, totalQuestions)} <span className="text-stone-400 font-normal">/ {totalQuestions}</span>
            </span>
            <div className="w-24 sm:w-36 h-2 bg-stone-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                style={{ width: `${((currentQuestionIndex + 1) / totalQuestions) * 100}%` }}
              ></div>
            </div>
          </div>

          {/* Gamified stats: Score & Streak & Sync Indicator */}
          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
            {/* Status Indikator Sinkronisasi */}
            {auth.currentUser ? (
              syncStatus === 'syncing' ? (
                <span className="text-stone-500 text-xs font-medium flex items-center gap-1 bg-stone-100 px-2.5 py-1 rounded-lg">
                  <Loader2 className="w-3 h-3 animate-spin text-stone-600" />
                  <span>Menyimpan...</span>
                </span>
              ) : syncStatus === 'saved' ? (
                <span className="text-emerald-700 text-xs font-semibold flex items-center gap-1 bg-emerald-100/70 px-2.5 py-1 rounded-lg">
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span>Tersimpan</span>
                </span>
              ) : syncStatus === 'error' ? (
                <span className="text-amber-800 text-xs font-medium flex items-center gap-1 bg-amber-100 px-2.5 py-1 rounded-lg">
                  <CloudOff className="w-3 h-3 text-amber-600" />
                  <span>Gagal kirim, akan dicoba lagi</span>
                </span>
              ) : null
            ) : (
              <span className="text-stone-500 text-[11px] bg-stone-100 px-2 py-0.5 rounded-md">
                Mode Tamu (Lokal)
              </span>
            )}

            {streak > 1 && (
              <div className="flex items-center gap-1 bg-amber-100 text-amber-800 px-2.5 py-1 rounded-xl text-xs font-bold animate-pulse">
                <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                <span>{streak}x Streak!</span>
              </div>
            )}

            <div className="flex items-center gap-1.5 bg-emerald-100/80 text-emerald-900 px-3 py-1 rounded-xl text-xs sm:text-sm font-bold">
              <Trophy className="w-4 h-4 text-emerald-700" />
              <span>{score} Pts</span>
            </div>

            {/* Sound Toggle */}
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? "Nonaktifkan Suara" : "Aktifkan Suara"}
              className="p-1.5 rounded-lg text-stone-500 hover:text-stone-800 hover:bg-stone-200/60 transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-700" /> : <VolumeX className="w-4 h-4 text-stone-400" />}
            </button>
          </div>
        </div>

        {/* Content Area: Quiz Playing OR Completed Screen */}
        {!isShowingCompleted ? (
          <div className="p-6 sm:p-8">
            
            {/* Question Text */}
            <h3 className="text-lg sm:text-xl font-bold text-stone-900 font-heading leading-relaxed mb-6">
              {currentQ.question}
            </h3>

            {/* Options List */}
            <div className="space-y-3 mb-6">
              {currentQ.options.map((option, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === currentQ.correctIndex;

                let cardStyle = "bg-[#FAF8F5] border-stone-200 text-stone-700 hover:bg-emerald-50/60 hover:border-emerald-300";

                if (isAnswerSubmitted) {
                  if (isCorrect) {
                    cardStyle = "bg-emerald-100 border-emerald-500 text-emerald-950 font-semibold ring-2 ring-emerald-500/30";
                  } else if (isSelected && !isCorrect) {
                    cardStyle = "bg-rose-100 border-rose-400 text-rose-950 ring-2 ring-rose-400/30";
                  } else {
                    cardStyle = "bg-stone-50 border-stone-200 text-stone-400 opacity-60";
                  }
                } else if (isSelected) {
                  cardStyle = "bg-emerald-50 border-emerald-600 text-emerald-900 font-medium ring-2 ring-emerald-600/30";
                }

                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectOption(idx)}
                    disabled={isAnswerSubmitted}
                    className={`w-full p-4 rounded-2xl border text-left text-sm sm:text-base transition-all duration-200 flex items-center justify-between cursor-pointer ${cardStyle}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-xl bg-white/80 border border-stone-300/60 flex items-center justify-center font-bold text-xs shrink-0 text-stone-700">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{option}</span>
                    </div>

                    {isAnswerSubmitted && (
                      <div className="shrink-0 ml-2">
                        {isCorrect && <CheckCircle className="w-5 h-5 text-emerald-700" />}
                        {isSelected && !isCorrect && <XCircle className="w-5 h-5 text-rose-700" />}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Explanation card after submit */}
            {isAnswerSubmitted && (
              <div className="p-4 sm:p-5 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-700 mb-6 animate-fadeIn">
                <div className="font-bold flex items-center gap-1.5 mb-1.5">
                  {selectedOption === currentQ.correctIndex ? (
                    <span className="text-emerald-700 flex items-center gap-1">
                      <CheckCircle className="w-4 h-4" />
                      <span>Jawaban Tepat! (+100 Poin)</span>
                    </span>
                  ) : (
                    <span className="text-rose-700 flex items-center gap-1">
                      <XCircle className="w-4 h-4" />
                      <span>Belum Tepat. Kunci Jawaban: {String.fromCharCode(65 + currentQ.correctIndex)}</span>
                    </span>
                  )}
                </div>
                <p className="leading-relaxed text-stone-600 mt-1">
                  {currentQ.explanation}
                </p>
              </div>
            )}

            {/* Footer Action Buttons */}
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-stone-400">
                Poin per jawaban benar: 100 Pts
              </span>

              {!isAnswerSubmitted ? (
                <button
                  onClick={handleSubmitAnswer}
                  disabled={selectedOption === null}
                  className={`px-6 py-3 rounded-xl font-heading font-bold text-sm sm:text-base transition-all cursor-pointer ${
                    selectedOption !== null 
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/25" 
                      : "bg-stone-200 text-stone-400 cursor-not-allowed"
                  }`}
                >
                  Kunci Jawaban
                </button>
              ) : (
                <button
                  onClick={handleNextQuestion}
                  className="px-6 py-3 rounded-xl font-heading font-bold text-sm sm:text-base bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/25 flex items-center gap-2 cursor-pointer transition-all"
                >
                  <span>{currentQuestionIndex < totalQuestions - 1 ? "Soal Berikutnya" : "Lihat Hasil Akhir"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

          </div>
        ) : (
          /* Quiz Results Completion Card */
          <div className="p-6 sm:p-10 text-center animate-fadeIn">
            
            <div className="w-20 h-20 bg-emerald-100 rounded-3xl mx-auto flex items-center justify-center text-emerald-700 shadow-inner mb-4">
              <Award className="w-10 h-10" />
            </div>

            {(() => {
              const badge = getBadgeInfo();
              return (
                <div className="max-w-md mx-auto">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border mb-3 ${badge.badgeColor}`}>
                    {badge.title}
                  </span>
                  <h3 className="text-3xl font-extrabold text-stone-900 font-heading">
                    Kuis Selesai!
                  </h3>
                  <p className="mt-2 text-stone-600 text-sm">
                    {badge.desc}
                  </p>
                </div>
              );
            })()}

            {/* Score & Stat Summary (Pemisahan Poin Game & Nilai Akademik) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl mx-auto my-6">
              <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-stone-200">
                <div className="text-xs text-stone-500">Poin Game</div>
                <div className="text-2xl font-extrabold text-emerald-700 font-mono mt-0.5">{activeScore}</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-stone-200">
                <div className="text-xs text-stone-500">Nilai Akhir</div>
                <div className="text-2xl font-extrabold text-stone-800 font-mono mt-0.5">{formatPercent(activePercent)}</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-stone-200">
                <div className="text-xs text-stone-500">Predikat</div>
                <div className="text-sm sm:text-base font-extrabold text-[#667436] mt-1.5">{activePredicate}</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-stone-200">
                <div className="text-xs text-stone-500">Benar / Total</div>
                <div className="text-2xl font-extrabold text-stone-800 font-mono mt-0.5">{activeCorrect}/{totalQuestions}</div>
              </div>
            </div>

            {/* Question Review Accordion */}
            {activeAnswers.length > 0 && (
              <div className="text-left max-w-xl mx-auto mt-8 border-t border-stone-100 pt-6">
                <h4 className="text-sm font-bold uppercase tracking-wider text-stone-700 mb-3">
                  Ringkasan Evaluasi Soal:
                </h4>
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {activeAnswers.map((ans, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-[#FAF8F5] border border-stone-200 text-xs flex items-start gap-2.5">
                      {ans.isCorrect ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="font-semibold text-stone-800">
                          {idx + 1}. {ans.question}
                        </div>
                        <div className="text-stone-500 mt-1">
                          {ans.isCorrect ? (
                            <span className="text-emerald-700 font-medium">Benar!</span>
                          ) : (
                            <span>Kunci: <strong className="text-stone-700">{QUIZ_QUESTIONS[idx] ? QUIZ_QUESTIONS[idx].options[ans.correct] : ''}</strong></span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Restart Button */}
            <div className="mt-8">
              <button
                onClick={handleRestartQuiz}
                className="px-6 py-3 rounded-xl font-heading font-bold text-sm bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/25 flex items-center gap-2 cursor-pointer transition-all mx-auto"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Mulai Kuis Baru</span>
              </button>
            </div>

          </div>
        )}

      </div>
    </section>
  );
}
