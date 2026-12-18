import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  RefreshCw,
  Target,
  XCircle,
} from 'lucide-react';
import type { QuizAttemptRecord } from '../types';

interface ResultsDashboardProps {
  attempt: QuizAttemptRecord;
  onStartWeakTopicRevision: (topics: string[], missedPrompts: string[]) => void;
  onCreateAnotherQuiz: () => void;
  onViewPerformance: () => void;
  isGeneratingRevision: boolean;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const ResultsDashboard: React.FC<ResultsDashboardProps> = ({
  attempt,
  onStartWeakTopicRevision,
  onCreateAnotherQuiz,
  onViewPerformance,
  isGeneratingRevision,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'incorrect' | 'correct'>('all');

  const incorrectCount = attempt.totalQuestions - attempt.score;
  const accuracyRounded = Math.round(attempt.accuracy);

  const formatDuration = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  const performanceBand =
    accuracyRounded >= 85
      ? 'Mastery Achieved'
      : accuracyRounded >= 65
      ? 'Solid Progress'
      : 'Needs Focused Revision';

  const filteredResults = attempt.results.filter((r) => {
    if (filterMode === 'incorrect') return !r.isCorrect;
    if (filterMode === 'correct') return r.isCorrect;
    return true;
  });

  const missedPrompts = attempt.results
    .filter((r) => !r.isCorrect)
    .map((r) => `${r.question.topic}: ${r.question.question}`);

  return (
    <div className="space-y-8">
      {/* Results Hero Summary */}
      <section className="bg-white border border-[#E6DDFB] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5F88]">
              <span className="font-semibold text-[#6D28D9]">
                {attempt.isRevision ? 'Targeted AI Revision' : 'Quiz Completed'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{attempt.difficulty} Difficulty</span>
              <span aria-hidden="true">·</span>
              <span>{performanceBand}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1633] tracking-tight">
              {attempt.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {attempt.weakTopics.length > 0 && (
              <button
                type="button"
                disabled={isGeneratingRevision}
                onClick={() =>
                  onStartWeakTopicRevision(attempt.weakTopics, missedPrompts)
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#BE185D] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity disabled:opacity-60 cursor-pointer"
              >
                <Target className="w-4 h-4" />
                {isGeneratingRevision
                  ? 'Preparing Revision...'
                  : 'Practice Weak Topics'}
              </button>
            )}
            <button
              type="button"
              onClick={onCreateAnotherQuiz}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DDD4F7] bg-[#F8F5FF] text-[#4C1D95] text-sm font-semibold hover:bg-[#EFE9FD] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              New Quiz
            </button>
            <button
              type="button"
              onClick={onViewPerformance}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E6DDFB] bg-white text-[#5B5273] text-sm font-semibold hover:text-[#1E1633] transition-colors cursor-pointer"
            >
              Dashboard
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 5-Metric Breakdown Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-2">
          <div className="rounded-xl bg-[#FAF9FE] border border-[#E6DDFB] p-4">
            <p className="text-xs font-medium text-[#6B5F88]">Accuracy</p>
            <p className="mt-1.5 text-2xl font-extrabold text-[#6D28D9] font-mono tabular-nums">
              {accuracyRounded}%
            </p>
          </div>
          <div className="rounded-xl bg-[#FAF9FE] border border-[#E6DDFB] p-4">
            <p className="text-xs font-medium text-[#6B5F88]">Final Score</p>
            <p className="mt-1.5 text-2xl font-extrabold text-[#1E1633] font-mono tabular-nums">
              {attempt.score} / {attempt.totalQuestions}
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50/60 border border-emerald-200 p-4">
            <p className="text-xs font-medium text-emerald-800">Correct</p>
            <p className="mt-1.5 text-2xl font-extrabold text-emerald-700 font-mono tabular-nums">
              {attempt.score}
            </p>
          </div>
          <div className="rounded-xl bg-rose-50/60 border border-rose-200 p-4">
            <p className="text-xs font-medium text-rose-800">Incorrect</p>
            <p className="mt-1.5 text-2xl font-extrabold text-rose-700 font-mono tabular-nums">
              {incorrectCount}
            </p>
          </div>
          <div className="rounded-xl bg-[#FAF9FE] border border-[#E6DDFB] p-4 col-span-2 sm:col-span-1">
            <p className="text-xs font-medium text-[#6B5F88]">Time Spent</p>
            <p className="mt-1.5 text-2xl font-extrabold text-[#1E1633] font-mono tabular-nums flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#BE185D]" />
              {formatDuration(attempt.timeSpentSeconds)}
            </p>
          </div>
        </div>

        {/* Weak Topic Detection Summary */}
        {attempt.weakTopics.length > 0 ? (
          <div className="rounded-xl bg-[#FDF2F8] border border-[#FBCFE8] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#9D174D]">
                Weak Topics Detected from Your Answers
              </p>
              <p className="text-sm font-medium text-[#1E1633]">
                {attempt.weakTopics.join(' · ')}
              </p>
            </div>
            <button
              type="button"
              disabled={isGeneratingRevision}
              onClick={() =>
                onStartWeakTopicRevision(attempt.weakTopics, missedPrompts)
              }
              className="text-xs font-semibold text-[#BE185D] hover:text-[#831843] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Generate AI Revision Quiz →
            </button>
          </div>
        ) : (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm font-medium text-emerald-900">
            Perfect accuracy across all covered topics. No weak topics flagged in this session.
          </div>
        )}
      </section>

      {/* Answer Review List */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-[#1E1633]">
            Answers & Explanations
          </h2>

          {/* Filter Tabs */}
          <div className="inline-flex items-center gap-1 p-1 bg-[#EFEAFC] rounded-xl self-start">
            {(
              [
                { id: 'all', label: `All (${attempt.totalQuestions})` },
                { id: 'incorrect', label: `Incorrect (${incorrectCount})` },
                { id: 'correct', label: `Correct (${attempt.score})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  filterMode === tab.id
                    ? 'bg-white text-[#4C1D95] shadow-sm'
                    : 'text-[#5B5273] hover:text-[#1E1633]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {filteredResults.map((item, idx) => {
            const { question, selectedIndex, isCorrect } = item;
            return (
              <article
                key={question.id}
                className="bg-white border border-[#E6DDFB] rounded-2xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-[#6B5F88] font-mono tabular-nums">
                    <span className="font-semibold text-[#4C1D95]">
                      Question {idx + 1}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-sans">{question.topic}</span>
                  </div>

                  <div
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                      isCorrect ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Correct</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        <span>
                          {selectedIndex === null ? 'Unanswered' : 'Incorrect'}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <h3 className="text-base font-bold text-[#1E1633] leading-snug">
                  {question.question}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {question.options.map((opt, optIdx) => {
                    const isRightAnswer = optIdx === question.correctIndex;
                    const isUserChoice = optIdx === selectedIndex;

                    let cardStyle =
                      'border-[#E6DDFB] bg-[#FAF9FE] text-[#5B5273]';
                    let statusTag = '';

                    if (isRightAnswer) {
                      cardStyle =
                        'border-emerald-300 bg-emerald-50 text-emerald-950 font-medium';
                      statusTag = 'Correct Answer';
                    } else if (isUserChoice && !isRightAnswer) {
                      cardStyle =
                        'border-rose-300 bg-rose-50 text-rose-950 font-medium';
                      statusTag = 'Your Choice';
                    }

                    return (
                      <div
                        key={optIdx}
                        className={`p-3.5 rounded-xl border text-sm flex items-start justify-between gap-3 ${cardStyle}`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="font-mono font-bold text-xs pt-0.5">
                            {OPTION_LETTERS[optIdx]}.
                          </span>
                          <span>{opt}</span>
                        </div>
                        {statusTag && (
                          <span className="text-[11px] font-semibold whitespace-nowrap shrink-0 pt-0.5">
                            {statusTag}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Explanation */}
                <div className="rounded-xl bg-[#F8F5FF] border border-[#E6DDFB] p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-[#5B21B6]">
                    Explanation
                  </p>
                  <p className="text-sm text-[#32284A] leading-relaxed">
                    {question.explanation}
                  </p>
                  {question.studyTip && (
                    <p className="text-xs text-[#6D28D9] pt-1">
                      Study tip: {question.studyTip}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
