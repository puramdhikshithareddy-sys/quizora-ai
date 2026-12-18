import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Clock,
  FileText,
  Layers,
  Target,
  TrendingUp,
} from 'lucide-react';
import type { AppSection, QuizAttemptRecord } from '../types';
import { SAMPLE_NOTES, type SampleNote } from '../lib/storage';

interface WelcomeDashboardProps {
  attempts: QuizAttemptRecord[];
  onNavigate: (section: AppSection) => void;
  onLoadSampleAndOpenStudio: (sample: SampleNote) => void;
}

export const WelcomeDashboard: React.FC<WelcomeDashboardProps> = ({
  attempts,
  onNavigate,
  onLoadSampleAndOpenStudio,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const totalQuizzes = attempts.length;
  const avgAccuracy =
    totalQuizzes > 0
      ? Math.round(
          attempts.reduce((sum, a) => sum + a.accuracy, 0) / totalQuizzes
        )
      : null;
  const bestScore =
    totalQuizzes > 0
      ? Math.max(...attempts.map((a) => Math.round(a.accuracy)))
      : null;
  const weakTopicCount = new Set(
    attempts.flatMap((a) => a.weakTopics)
  ).size;

  const workflowSteps = [
    {
      step: '01. Notes Input',
      title: 'Paste or upload study notes',
      detail: 'Bring lecture summaries, textbook excerpts, Markdown, or PDF files.',
      icon: FileText,
    },
    {
      step: '02. Smart Difficulty',
      title: 'Calibrate length & rigor',
      detail: 'Choose 5, 10, or 15 questions across Easy, Medium, or Hard tiers.',
      icon: Layers,
    },
    {
      step: '03. Time Challenge',
      title: 'Attempt with optional timer',
      detail: 'Practice under real exam pacing with instant progress tracking.',
      icon: Clock,
    },
    {
      step: '04. AI Revision',
      title: 'Target weak topics',
      detail: 'Detect missed concepts automatically and generate fresh practice.',
      icon: Target,
    },
  ];

  return (
    <div className="space-y-12">
      {/* Hero Split Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#E6DDFB] rounded-2xl p-8 sm:p-10 flex flex-col justify-between">
          <div className="space-y-5">
            <p className="text-xs font-semibold tracking-wide text-[#6D28D9]">
              QUIZORA AI · Smart Study Studio
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight text-[#1E1633] leading-[1.12] [text-wrap:balance]">
              Turn Your Notes Into Knowledge.
            </h1>
            <p className="text-base text-[#5B5273] leading-relaxed max-w-2xl">
              Transform lecture notes, study guides, and PDFs into tailored multiple-choice
              quizzes grounded strictly in your material. Track accuracy, isolate weak
              topics, and launch targeted AI revision in seconds.
            </p>
          </div>

          <div className="pt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#BE185D] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start Creating a Quiz
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('performance')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#DDD4F7] bg-[#F8F5FF] text-[#4C1D95] text-sm font-semibold hover:bg-[#EFE9FD] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <TrendingUp className="w-4 h-4" />
              View Performance
            </button>
          </div>
        </div>

        {/* Hero Visual Frame */}
        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#E6DDFB] bg-gradient-to-br from-[#F4EEFF] via-[#FAF5FF] to-[#FDF2F8] min-h-[260px] flex items-center justify-center relative">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_quizora_study_1797582248099.jpg"
              alt="Open study notebook and translucent lavender and rose flashcards on an alabaster desk"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover lg:h-full"
            />
          ) : (
            <div className="p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-white/90 border border-[#E4DCF7] mx-auto flex items-center justify-center text-[#6D28D9]">
                <BookOpen className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-[#4C1D95]">
                Notes to Interactive Assessment
              </p>
              <p className="text-xs text-[#5B5273] max-w-xs mx-auto">
                Structured multiple-choice generation with note-grounded explanations.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Full-Width 4-Column Live Performance Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E6DDFB] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#6B5F88]">Quizzes Completed</p>
          <p className="mt-2 text-2xl font-bold text-[#1E1633] font-mono tabular-nums">
            {totalQuizzes}
          </p>
        </div>
        <div className="bg-white border border-[#E6DDFB] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#6B5F88]">Average Accuracy</p>
          <p className="mt-2 text-2xl font-bold text-[#6D28D9] font-mono tabular-nums">
            {avgAccuracy !== null ? `${avgAccuracy}%` : '—'}
          </p>
        </div>
        <div className="bg-white border border-[#E6DDFB] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#6B5F88]">Best Score</p>
          <p className="mt-2 text-2xl font-bold text-[#BE185D] font-mono tabular-nums">
            {bestScore !== null ? `${bestScore}%` : '—'}
          </p>
        </div>
        <div className="bg-white border border-[#E6DDFB] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#6B5F88]">Weak Topics Flagged</p>
          <p className="mt-2 text-2xl font-bold text-[#1E1633] font-mono tabular-nums">
            {weakTopicCount}
          </p>
        </div>
      </section>

      {/* 4-Stage Learning Pipeline */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-[#1E1633]">
              How QUIZORA AI Works
            </h2>
            <p className="text-sm text-[#5B5273] mt-1">
              A focused four-step study loop from raw notes to concept mastery.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {workflowSteps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="bg-white border border-[#E6DDFB] rounded-2xl p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#6D28D9]">
                    {item.step}
                  </span>
                  <Icon className="w-4 h-4 text-[#9D7AD9]" />
                </div>
                <h3 className="text-base font-bold text-[#1E1633]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#5B5273] leading-relaxed">
                  {item.detail}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Sample Study Notes for Instant Demo */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-[#1E1633]">
              Try With Sample Study Notes
            </h2>
            <p className="text-sm text-[#5B5273] mt-1">
              Load a curated academic note set into the studio for an instant live demonstration.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('notes')}
            className="text-sm font-semibold text-[#6D28D9] hover:text-[#4C1D95] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open blank studio →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SAMPLE_NOTES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onLoadSampleAndOpenStudio(sample)}
              className="text-left bg-white border border-[#E6DDFB] rounded-2xl p-6 hover:border-[#A78BFA] hover:bg-[#FCFAFF] transition-colors flex flex-col justify-between gap-5 cursor-pointer group"
            >
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs text-[#6B5F88]">
                  <span className="font-semibold text-[#6D28D9]">{sample.subject}</span>
                  <span aria-hidden="true">·</span>
                  <span>{sample.readingTime}</span>
                </div>
                <h3 className="text-base font-bold text-[#1E1633] group-hover:text-[#5B21B6] transition-colors">
                  {sample.title}
                </h3>
                <p className="text-sm text-[#5B5273] line-clamp-3 leading-relaxed">
                  {sample.content.replace(/\n+/g, ' ').slice(0, 150)}...
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BE185D]">
                Load into Notes Studio
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
