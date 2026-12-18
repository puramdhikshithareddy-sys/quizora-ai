import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Loader2,
  Plus,
  Target,
} from 'lucide-react';
import type { QuizAttemptRecord } from '../types';

interface WeakTopicsRevisionProps {
  attempts: QuizAttemptRecord[];
  hasNotesLoaded: boolean;
  onGenerateRevisionQuiz: (
    selectedTopics: string[],
    questionCount: number
  ) => Promise<void>;
  onGoToNotes: () => void;
  isGenerating: boolean;
  error: string | null;
}

export const WeakTopicsRevision: React.FC<WeakTopicsRevisionProps> = ({
  attempts,
  hasNotesLoaded,
  onGenerateRevisionQuiz,
  onGoToNotes,
  isGenerating,
  error,
}) => {
  const topicFrequency = useMemo(() => {
    const counts = new Map<string, number>();
    for (const attempt of attempts) {
      for (const topic of attempt.weakTopics) {
        const clean = topic.trim();
        if (clean) {
          counts.set(clean, (counts.get(clean) || 0) + 1);
        }
      }
    }
    return Array.from(counts.entries())
      .map(([topic, misses]) => ({ topic, misses }))
      .sort((a, b) => b.misses - a.misses);
  }, [attempts]);

  const [selectedTopics, setSelectedTopics] = useState<string[]>(() =>
    topicFrequency.slice(0, 4).map((t) => t.topic)
  );
  const [customTopic, setCustomTopic] = useState('');
  const [revisionCount, setRevisionCount] = useState<number>(5);

  const toggleTopic = (topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const addCustomTopic = () => {
    const trimmed = customTopic.trim();
    if (!trimmed) return;
    if (!selectedTopics.includes(trimmed)) {
      setSelectedTopics((prev) => [...prev, trimmed]);
    }
    setCustomTopic('');
  };

  const effectiveTopics =
    selectedTopics.length > 0
      ? selectedTopics
      : topicFrequency.slice(0, 3).map((t) => t.topic);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1633] tracking-tight">
            Weak Topics & AI Revision
          </h1>
          <p className="text-sm text-[#5B5273] mt-1">
            Review concepts missed in previous quizzes and generate targeted practice sets to close knowledge gaps.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToNotes}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DDD4F7] bg-white text-xs font-semibold text-[#4C1D95] hover:bg-[#F8F5FF] transition-colors self-start cursor-pointer"
        >
          Open Notes Studio
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {topicFrequency.length === 0 && selectedTopics.length === 0 ? (
        <div className="bg-white border border-[#E6DDFB] rounded-2xl p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F4EEFF] text-[#6D28D9] mx-auto flex items-center justify-center">
            <Target className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-bold text-[#1E1633]">
              No Weak Topics Detected Yet
            </h2>
            <p className="text-sm text-[#5B5273] leading-relaxed">
              Complete a quiz in the Notes Studio first. Any missed questions will automatically populate here so Gemini AI can build targeted revision drills—or add a custom topic below.
            </p>
          </div>

          <div className="max-w-md mx-auto pt-2 flex items-center gap-2">
            <input
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addCustomTopic();
              }}
              placeholder="Or type a topic to revise (e.g., Krebs Cycle)"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#DDD4F7] bg-[#FAF9FE] text-sm text-[#1E1633] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30"
            />
            <button
              type="button"
              onClick={addCustomTopic}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#6D28D9] text-white text-xs font-semibold hover:bg-[#5B21B6] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Detected Topics Breakdown */}
          <div className="lg:col-span-7 bg-white border border-[#E6DDFB] rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#1E1633]">
                  Detected Focus Areas
                </h2>
                <p className="text-xs text-[#6B5F88] mt-0.5">
                  Select one or more topics for your AI revision session
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-[#6D28D9] tabular-nums">
                {effectiveTopics.length} selected
              </span>
            </div>

            <div className="space-y-2.5">
              {topicFrequency.map(({ topic, misses }) => {
                const isSelected = effectiveTopics.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => toggleTopic(topic)}
                    className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between gap-4 cursor-pointer ${
                      isSelected
                        ? 'border-[#6D28D9] bg-[#F5F0FF]'
                        : 'border-[#E6DDFB] bg-[#FAF9FE] hover:border-[#C4B5FD]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                          isSelected
                            ? 'bg-[#6D28D9] border-[#6D28D9] text-white'
                            : 'bg-white border-[#C4B5FD]'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span className="text-sm font-semibold text-[#1E1633]">
                        {topic}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-[#BE185D] tabular-nums shrink-0">
                      Flagged in {misses} {misses === 1 ? 'quiz' : 'quizzes'}
                    </span>
                  </button>
                );
              })}

              {/* Custom added topics not in topicFrequency */}
              {selectedTopics
                .filter((t) => !topicFrequency.some((f) => f.topic === t))
                .map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => toggleTopic(topic)}
                    className="w-full text-left p-4 rounded-xl border border-[#6D28D9] bg-[#F5F0FF] flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-5 h-5 rounded-md bg-[#6D28D9] text-white flex items-center justify-center">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-sm font-semibold text-[#1E1633]">
                        {topic}
                      </span>
                    </div>
                    <span className="text-xs text-[#6D28D9]">Custom topic</span>
                  </button>
                ))}
            </div>

            {/* Add Custom Topic */}
            <div className="pt-3 border-t border-[#EFEAFC] flex items-center gap-2">
              <input
                type="text"
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addCustomTopic();
                }}
                placeholder="Add another concept to revise..."
                className="flex-1 px-3.5 py-2 rounded-xl border border-[#DDD4F7] bg-[#FAF9FE] text-sm text-[#1E1633] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30"
              />
              <button
                type="button"
                onClick={addCustomTopic}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#DDD4F7] bg-[#F8F5FF] text-xs font-semibold text-[#4C1D95] hover:bg-[#EFE9FD] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </div>

          {/* Right: Revision Launcher */}
          <div className="lg:col-span-5 bg-white border border-[#E6DDFB] rounded-2xl p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#1E1633]">
                AI Revision Drill Builder
              </h2>
              <p className="text-xs text-[#5B5273] leading-relaxed">
                Gemini generates brand-new diagnostic questions focused strictly on your selected weak areas, complete with memory tips.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#5B5273]">
                Revision Question Count
              </label>
              <div className="grid grid-cols-3 gap-2 p-1 bg-[#F4F0FC] rounded-xl">
                {[3, 5, 8].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setRevisionCount(count)}
                    className={`py-2 rounded-lg text-sm font-semibold font-mono tabular-nums transition-colors cursor-pointer ${
                      revisionCount === count
                        ? 'bg-white text-[#4C1D95] shadow-sm'
                        : 'text-[#5B5273] hover:text-[#1E1633]'
                    }`}
                  >
                    {count} Questions
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#FAF9FE] border border-[#E6DDFB] p-4 text-xs text-[#5B5273] space-y-1">
              <p className="font-semibold text-[#1E1633]">
                Source Context Status
              </p>
              <p>
                {hasNotesLoaded
                  ? 'Your current study notes are attached and will ground every revision question.'
                  : 'No active notes loaded in studio—AI will build conceptual practice questions from your selected topics.'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              disabled={effectiveTopics.length === 0 || isGenerating}
              onClick={() =>
                onGenerateRevisionQuiz(effectiveTopics, revisionCount)
              }
              className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#BE185D] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating AI Revision Quiz...
                </>
              ) : (
                <>
                  <Target className="w-4 h-4" />
                  Start Revision Quiz ({effectiveTopics.length} Topics)
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
