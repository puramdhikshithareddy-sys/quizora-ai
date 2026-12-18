import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Cloud,
  LogIn,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { Difficulty, QuizAttemptRecord } from '../types';

interface PerformanceDashboardProps {
  attempts: QuizAttemptRecord[];
  user: User | null;
  onSignIn: () => void;
  onDeleteAttempt: (id: string) => void;
  onGoToStudio: () => void;
  onPracticeWeakTopic: (topic: string) => void;
}

export const PerformanceDashboard: React.FC<PerformanceDashboardProps> = ({
  attempts,
  user,
  onSignIn,
  onDeleteAttempt,
  onGoToStudio,
  onPracticeWeakTopic,
}) => {
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | Difficulty>('all');

  const filteredAttempts = useMemo(() => {
    if (difficultyFilter === 'all') return attempts;
    return attempts.filter((a) => a.difficulty === difficultyFilter);
  }, [attempts, difficultyFilter]);

  const stats = useMemo(() => {
    const count = attempts.length;
    if (count === 0) {
      return {
        totalQuizzes: 0,
        avgAccuracy: null as number | null,
        bestAccuracy: null as number | null,
        totalQuestions: 0,
      };
    }
    const avg = Math.round(
      attempts.reduce((sum, a) => sum + a.accuracy, 0) / count
    );
    const best = Math.round(Math.max(...attempts.map((a) => a.accuracy)));
    const totalQuestions = attempts.reduce((sum, a) => sum + a.totalQuestions, 0);
    return {
      totalQuizzes: count,
      avgAccuracy: avg,
      bestAccuracy: best,
      totalQuestions,
    };
  }, [attempts]);

  const chartPoints = useMemo(() => {
    return [...attempts]
      .slice(0, 10)
      .reverse()
      .map((a, idx) => ({
        idx,
        label: `Q${idx + 1}`,
        title: a.title,
        accuracy: Math.round(a.accuracy),
      }));
  }, [attempts]);

  const formatDate = (ms: number) => {
    return new Date(ms).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1633] tracking-tight">
            Performance Dashboard
          </h1>
          <p className="text-sm text-[#5B5273] mt-1">
            Monitor quiz accuracy trends, time spent, and recurring weak topics over time.
          </p>
        </div>

        {!user ? (
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DDD4F7] bg-[#F8F5FF] text-xs font-semibold text-[#4C1D95] hover:bg-[#EFE9FD] transition-colors self-start cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign In to Sync Cloud History
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#5B5273]">
            <Cloud className="w-4 h-4 text-[#6D28D9]" />
            <span>Synced to Firebase · {user.email}</span>
          </div>
        )}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E6DDFB] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#6B5F88]">Quizzes Taken</p>
          <p className="mt-2 text-2xl font-extrabold text-[#1E1633] font-mono tabular-nums">
            {stats.totalQuizzes}
          </p>
        </div>
        <div className="bg-white border border-[#E6DDFB] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#6B5F88]">Average Accuracy</p>
          <p className="mt-2 text-2xl font-extrabold text-[#6D28D9] font-mono tabular-nums">
            {stats.avgAccuracy !== null ? `${stats.avgAccuracy}%` : '—'}
          </p>
        </div>
        <div className="bg-white border border-[#E6DDFB] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#6B5F88]">Best Accuracy</p>
          <p className="mt-2 text-2xl font-extrabold text-[#BE185D] font-mono tabular-nums">
            {stats.bestAccuracy !== null ? `${stats.bestAccuracy}%` : '—'}
          </p>
        </div>
        <div className="bg-white border border-[#E6DDFB] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#6B5F88]">Questions Answered</p>
          <p className="mt-2 text-2xl font-extrabold text-[#1E1633] font-mono tabular-nums">
            {stats.totalQuestions}
          </p>
        </div>
      </div>

      {attempts.length === 0 ? (
        <div className="bg-white border border-[#E6DDFB] rounded-2xl p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F4EEFF] text-[#6D28D9] mx-auto flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-bold text-[#1E1633]">
              No Quiz History Recorded Yet
            </h2>
            <p className="text-sm text-[#5B5273] leading-relaxed">
              Generate and complete your first AI quiz from your notes to see accuracy charts, score records, and weak-topic trends here.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToStudio}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#BE185D] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
          >
            Create Your First Quiz
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <>
          {/* Accuracy Trend Bar Visualization */}
          <section className="bg-white border border-[#E6DDFB] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#1E1633]">
                Recent Accuracy Progression
              </h2>
              <span className="text-xs text-[#6B5F88]">
                Last {chartPoints.length} {chartPoints.length === 1 ? 'session' : 'sessions'}
              </span>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-10 gap-3 items-end h-44 pt-4 border-b border-[#EFEAFC] pb-2">
              {chartPoints.map((pt) => (
                <div
                  key={pt.idx}
                  title={`${pt.title}: ${pt.accuracy}%`}
                  className="flex flex-col items-center justify-end h-full gap-1.5"
                >
                  <span className="text-[11px] font-mono font-semibold text-[#4C1D95] tabular-nums">
                    {pt.accuracy}%
                  </span>
                  <div className="w-full max-w-[36px] flex-1 flex items-end bg-[#F4F0FC] rounded-t-lg overflow-hidden">
                    <div
                      className="w-full bg-gradient-to-t from-[#6D28D9] to-[#DB2777] rounded-t-lg transition-all duration-300"
                      style={{ height: `${Math.max(8, pt.accuracy)}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-mono text-[#6B5F88] tabular-nums">
                    {pt.label}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Quiz Attempt History Table */}
          <section className="bg-white border border-[#E6DDFB] rounded-2xl overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[#EFEAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[#1E1633]">
                Attempt History
              </h2>

              <div className="inline-flex items-center gap-1 p-1 bg-[#F4F0FC] rounded-xl self-start">
                {(['all', 'easy', 'medium', 'hard'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setDifficultyFilter(tier)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                      difficultyFilter === tier
                        ? 'bg-white text-[#4C1D95] shadow-sm'
                        : 'text-[#5B5273] hover:text-[#1E1633]'
                    }`}
                  >
                    {tier}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EFEAFC] text-xs font-semibold text-[#6B5F88] bg-[#FAF9FE]">
                    <th className="py-3 px-5">Quiz Title</th>
                    <th className="py-3 px-4">Difficulty</th>
                    <th className="py-3 px-4 text-right">Score</th>
                    <th className="py-3 px-4 text-right">Accuracy</th>
                    <th className="py-3 px-4">Weak Topics</th>
                    <th className="py-3 px-4 text-right">Date</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAFC] text-sm">
                  {filteredAttempts.map((attempt) => (
                    <tr
                      key={attempt.id}
                      className="hover:bg-[#FAF9FE] transition-colors"
                    >
                      <td className="py-3.5 px-5 font-semibold text-[#1E1633] max-w-[240px] truncate">
                        {attempt.title}
                      </td>
                      <td className="py-3.5 px-4 capitalize text-[#5B5273]">
                        {attempt.difficulty}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#1E1633]">
                        {attempt.score}/{attempt.totalQuestions}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-[#6D28D9]">
                        {Math.round(attempt.accuracy)}%
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#5B5273]">
                        {attempt.weakTopics.length > 0 ? (
                          <button
                            type="button"
                            onClick={() =>
                              onPracticeWeakTopic(attempt.weakTopics[0])
                            }
                            className="text-left text-[#BE185D] hover:underline font-medium cursor-pointer truncate max-w-[200px] block"
                            title={`Click to practice: ${attempt.weakTopics.join(', ')}`}
                          >
                            {attempt.weakTopics.slice(0, 2).join(' · ')}
                          </button>
                        ) : (
                          <span className="text-emerald-700 font-medium">
                            None
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs font-mono tabular-nums text-[#6B5F88]">
                        {formatDate(attempt.createdAtMs)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          aria-label={`Delete attempt ${attempt.title}`}
                          onClick={() => onDeleteAttempt(attempt.id)}
                          className="p-1.5 rounded-lg text-[#6B5F88] hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
