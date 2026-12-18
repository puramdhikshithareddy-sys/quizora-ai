import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Send,
} from 'lucide-react';
import type { GeneratedQuiz } from '../types';

interface InteractiveQuizProps {
  quiz: GeneratedQuiz;
  timedMode: boolean;
  timerDurationSeconds: number;
  onSubmitQuiz: (answers: (number | null)[], timeSpentSeconds: number) => void;
  onExitQuiz: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const InteractiveQuiz: React.FC<InteractiveQuizProps> = ({
  quiz,
  timedMode,
  timerDurationSeconds,
  onSubmitQuiz,
  onExitQuiz,
}) => {
  const totalQuestions = quiz.questions.length;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    Array(totalQuestions).fill(null)
  );
  const [secondsLeft, setSecondsLeft] = useState(timerDurationSeconds);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [confirmUnanswered, setConfirmUnanswered] = useState(false);
  const hasSubmittedRef = useRef(false);

  const finalizeSubmit = useCallback(
    (finalElapsed: number) => {
      if (hasSubmittedRef.current) return;
      hasSubmittedRef.current = true;
      onSubmitQuiz(answers, finalElapsed);
    },
    [answers, onSubmitQuiz]
  );

  // Elapsed time + Time Challenge countdown
  useEffect(() => {
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      if (timedMode) {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timedMode]);

  // Trigger auto-submit when countdown hits 0
  useEffect(() => {
    if (timedMode && secondsLeft === 0 && !hasSubmittedRef.current) {
      finalizeSubmit(timerDurationSeconds);
    }
  }, [timedMode, secondsLeft, timerDurationSeconds, finalizeSubmit]);

  // Keyboard shortcuts 1-4 for answer selection
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (hasSubmittedRef.current) return;
      const num = Number(e.key);
      if (num >= 1 && num <= 4) {
        setAnswers((prev) => {
          const next = [...prev];
          next[currentIndex] = num - 1;
          return next;
        });
        setConfirmUnanswered(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex]);

  const currentQuestion = quiz.questions[currentIndex];
  const answeredCount = answers.filter((a) => a !== null).length;
  const unansweredCount = totalQuestions - answeredCount;
  const progressPct = Math.round(((currentIndex + 1) / totalQuestions) * 100);

  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const isTimeLow = timedMode && secondsLeft <= 30;

  const handleAttemptSubmit = () => {
    if (hasSubmittedRef.current) return;
    if (unansweredCount > 0 && !confirmUnanswered) {
      setConfirmUnanswered(true);
      return;
    }
    finalizeSubmit(elapsedSeconds);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Quiz Progress & Timer Header */}
      <div className="bg-white border border-[#E6DDFB] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5F88]">
              <span className="font-semibold text-[#6D28D9]">
                {quiz.isRevision ? 'AI Targeted Revision' : 'AI Assessment'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{quiz.difficulty} Difficulty</span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.topic}</span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-[#1E1633] truncate">
              {quiz.title}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {timedMode ? (
              <div
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-sm font-mono font-semibold tabular-nums ${
                  isTimeLow
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-[#F8F5FF] border-[#DDD4F7] text-[#4C1D95]'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>{formatTime(secondsLeft)}</span>
                {isTimeLow && (
                  <span className="font-sans text-xs font-semibold">
                    Time Low
                  </span>
                )}
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F8F5FF] border border-[#E6DDFB] text-xs font-mono font-medium text-[#5B5273] tabular-nums">
                <Clock className="w-3.5 h-3.5 text-[#6D28D9]" />
                {formatTime(elapsedSeconds)}
              </div>
            )}

            <button
              type="button"
              onClick={onExitQuiz}
              className="px-3 py-2 rounded-xl text-xs font-semibold text-[#5B5273] hover:text-[#1E1633] hover:bg-[#F4F0FC] transition-colors cursor-pointer"
            >
              Exit
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[#5B5273] font-mono tabular-nums">
            <span>
              Question {currentIndex + 1} of {totalQuestions}
            </span>
            <span>
              {answeredCount} of {totalQuestions} answered ({progressPct}%)
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#EFEAFC] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#6D28D9] to-[#DB2777] rounded-full transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Active Question Stage */}
      <div className="bg-white border border-[#E6DDFB] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <span className="text-xs font-semibold text-[#6D28D9] font-mono tabular-nums">
            Q{String(currentIndex + 1).padStart(2, '0')} · {currentQuestion.topic}
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-[#1E1633] leading-snug">
            {currentQuestion.question}
          </h2>
        </div>

        {/* Answer Options */}
        <div className="space-y-3" role="radiogroup" aria-label="Answer choices">
          {currentQuestion.options.map((option, idx) => {
            const isSelected = answers[currentIndex] === idx;
            return (
              <button
                key={idx}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  setAnswers((prev) => {
                    const next = [...prev];
                    next[currentIndex] = idx;
                    return next;
                  });
                  setConfirmUnanswered(false);
                }}
                className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 cursor-pointer ${
                  isSelected
                    ? 'border-[#6D28D9] bg-[#F5F0FF] ring-2 ring-[#6D28D9]/15'
                    : 'border-[#E6DDFB] bg-[#FAF9FE] hover:border-[#C4B5FD] hover:bg-white'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold font-mono shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-[#6D28D9] text-white'
                      : 'bg-white border border-[#DDD4F7] text-[#4C1D95]'
                  }`}
                >
                  {OPTION_LETTERS[idx]}
                </span>
                <span className="text-sm sm:text-base text-[#1E1633] leading-relaxed pt-0.5 flex-1">
                  {option}
                </span>
                {isSelected && (
                  <CheckCircle2 className="w-5 h-5 text-[#6D28D9] shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>

        {/* Unanswered Confirmation Banner */}
        {confirmUnanswered && unansweredCount > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                You still have <strong>{unansweredCount}</strong> unanswered{' '}
                {unansweredCount === 1 ? 'question' : 'questions'}. Click{' '}
                <strong>Confirm Submit</strong> to finish anyway, or keep reviewing.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmUnanswered(false)}
                className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-amber-900 font-semibold hover:bg-amber-100 transition-colors cursor-pointer"
              >
                Keep Reviewing
              </button>
              <button
                type="button"
                onClick={() => finalizeSubmit(elapsedSeconds)}
                className="px-3.5 py-1.5 rounded-lg bg-[#BE185D] text-white font-semibold hover:opacity-95 transition-opacity cursor-pointer"
              >
                Confirm Submit
              </button>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="pt-4 border-t border-[#EFEAFC] flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DDD4F7] bg-white text-sm font-semibold text-[#4C1D95] hover:bg-[#F8F5FF] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </button>

          <div className="flex items-center gap-3">
            {currentIndex < totalQuestions - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((prev) => Math.min(totalQuestions - 1, prev + 1))
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#5B21B6] transition-colors cursor-pointer"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleAttemptSubmit}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#BE185D] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Submit Quiz
            </button>
          </div>
        </div>
      </div>

      {/* Question Navigator Strip */}
      <div className="bg-white border border-[#E6DDFB] rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-semibold text-[#5B5273]">
            Question Navigator
          </span>
          <span className="text-xs text-[#6B5F88]">
            Tip: Press keys 1–4 to pick an option quickly
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {quiz.questions.map((q, idx) => {
            const isCurrent = idx === currentIndex;
            const isAnswered = answers[idx] !== null;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`w-9 h-9 rounded-lg text-xs font-mono font-semibold tabular-nums transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-[#6D28D9] text-white ring-2 ring-[#6D28D9]/25'
                    : isAnswered
                    ? 'bg-[#EDE9FE] text-[#4C1D95] border border-[#C4B5FD]'
                    : 'bg-[#FAF9FE] text-[#6B5F88] border border-[#E6DDFB] hover:border-[#C4B5FD]'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
