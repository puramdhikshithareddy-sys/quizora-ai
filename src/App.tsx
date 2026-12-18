import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { TopBar } from './components/TopBar';
import { WelcomeDashboard } from './components/WelcomeDashboard';
import { NotesStudio } from './components/NotesStudio';
import { InteractiveQuiz } from './components/InteractiveQuiz';
import { ResultsDashboard } from './components/ResultsDashboard';
import { WeakTopicsRevision } from './components/WeakTopicsRevision';
import { PerformanceDashboard } from './components/PerformanceDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  deleteQuizAttemptFromCloud,
  fetchQuizAttemptsFromCloud,
  fetchSavedNotesFromCloud,
  saveNoteToCloud,
  saveQuizAttemptToCloud,
  signInWithGoogle,
  signOutUser,
  subscribeToAuth,
} from './lib/firebase';
import {
  deleteLocalAttempt,
  loadLocalAttempts,
  loadLocalNotes,
  saveLocalAttempt,
  saveLocalNote,
  type SampleNote,
} from './lib/storage';
import type {
  AppSection,
  Difficulty,
  GeneratedQuiz,
  QuestionCountOption,
  QuestionResult,
  QuizAttemptRecord,
  SavedNoteRecord,
  TopicPerformance,
} from './types';

function mergeAttempts(
  cloud: QuizAttemptRecord[],
  local: QuizAttemptRecord[]
): QuizAttemptRecord[] {
  const map = new Map<string, QuizAttemptRecord>();
  for (const item of local) {
    map.set(item.id, item);
  }
  for (const item of cloud) {
    const existing = map.get(item.id);
    if (existing && existing.results.length > 0 && item.results.length === 0) {
      map.set(item.id, { ...item, results: existing.results, topicBreakdown: existing.topicBreakdown });
    } else {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export function QuizoraApp() {
  const [activeSection, setActiveSection] = useState<AppSection>('welcome');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Notes & Configuration State
  const [noteTitle, setNoteTitle] = useState('');
  const [noteText, setNoteText] = useState('');
  const [questionCount, setQuestionCount] = useState<QuestionCountOption>(5);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [timedMode, setTimedMode] = useState(false);
  const [timerMinutes, setTimerMinutes] = useState(4);

  // Active Quiz & Results State
  const [activeQuiz, setActiveQuiz] = useState<GeneratedQuiz | null>(null);
  const [latestAttempt, setLatestAttempt] = useState<QuizAttemptRecord | null>(null);
  const [attempts, setAttempts] = useState<QuizAttemptRecord[]>(() => loadLocalAttempts());
  const [savedNotes, setSavedNotes] = useState<SavedNoteRecord[]>(() => loadLocalNotes());

  // Loading & Error States
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [isGeneratingRevision, setIsGeneratingRevision] = useState(false);
  const [revisionError, setRevisionError] = useState<string | null>(null);

  // Auth & Cloud Sync Subscription
  useEffect(() => {
    const unsubscribe = subscribeToAuth(async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);

      if (firebaseUser) {
        try {
          const [cloudAttempts, cloudNotes] = await Promise.all([
            fetchQuizAttemptsFromCloud(firebaseUser),
            fetchSavedNotesFromCloud(firebaseUser),
          ]);
          setAttempts((prev) => mergeAttempts(cloudAttempts, prev));
          if (cloudNotes.length > 0) {
            setSavedNotes(cloudNotes);
          }
        } catch (err) {
          console.error('Failed to sync cloud records:', err);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthNotice(
        err instanceof Error ? err.message : 'Unable to complete Google sign-in.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthNotice(null);
    await signOutUser();
  };

  const handleLoadSampleAndOpenStudio = (sample: SampleNote) => {
    setNoteTitle(sample.title);
    setNoteText(sample.content);
    setGenerationError(null);
    setActiveSection('notes');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveCurrentNote = async () => {
    const trimmed = noteText.trim();
    const record: SavedNoteRecord = {
      id: `note_${Date.now()}`,
      userId: user?.uid,
      title: noteTitle.trim() || 'Study Note',
      content: trimmed,
      wordCount: trimmed.split(/\s+/).length,
      updatedAtMs: Date.now(),
    };

    const updatedLocal = saveLocalNote(record);
    setSavedNotes(updatedLocal);

    if (user) {
      await saveNoteToCloud(user, record);
    }
  };

  const handleGenerateQuiz = async () => {
    setGenerationError(null);
    setIsGeneratingQuiz(true);
    try {
      const response = await fetch('/api/quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes: noteText,
          questionCount,
          difficulty,
        }),
      });
      const data = (await response.json()) as GeneratedQuiz & { error?: string };
      if (!response.ok || !Array.isArray(data.questions)) {
        throw new Error(data.error || 'Failed to generate quiz from your notes.');
      }

      const finalQuiz: GeneratedQuiz = {
        ...data,
        title: noteTitle.trim() || data.title || 'Study Quiz',
      };
      setActiveQuiz(finalQuiz);
      setActiveSection('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setGenerationError(
        error instanceof Error
          ? error.message
          : 'Network error while contacting Gemini AI.'
      );
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const handleGenerateRevision = async (
    targetTopics: string[],
    revisionCount = 5,
    missedPrompts: string[] = []
  ) => {
    setRevisionError(null);
    setIsGeneratingRevision(true);
    try {
      const response = await fetch('/api/quiz/revision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes: noteText,
          weakTopics: targetTopics,
          missedQuestions: missedPrompts,
          questionCount: revisionCount,
        }),
      });
      const data = (await response.json()) as GeneratedQuiz & { error?: string };
      if (!response.ok || !Array.isArray(data.questions)) {
        throw new Error(
          data.error || 'Failed to generate AI revision questions.'
        );
      }
      setActiveQuiz(data);
      setActiveSection('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setRevisionError(
        error instanceof Error
          ? error.message
          : 'Network error while generating revision quiz.'
      );
    } finally {
      setIsGeneratingRevision(false);
    }
  };

  const handleSubmitQuiz = async (
    answers: (number | null)[],
    timeSpentSeconds: number
  ) => {
    if (!activeQuiz) return;

    const results: QuestionResult[] = activeQuiz.questions.map((question, idx) => {
      const selectedIndex = answers[idx] ?? null;
      const isCorrect = selectedIndex === question.correctIndex;
      return { question, selectedIndex, isCorrect };
    });

    const score = results.filter((r) => r.isCorrect).length;
    const totalQuestions = results.length;
    const accuracy =
      totalQuestions > 0 ? Number(((score / totalQuestions) * 100).toFixed(1)) : 0;

    // Topic breakdown & Weak Topic Detection
    const topicMap = new Map<string, { total: number; correct: number }>();
    for (const r of results) {
      const topicName = r.question.topic || 'Core Concept';
      const entry = topicMap.get(topicName) || { total: 0, correct: 0 };
      entry.total += 1;
      if (r.isCorrect) entry.correct += 1;
      topicMap.set(topicName, entry);
    }

    const topicBreakdown: TopicPerformance[] = Array.from(topicMap.entries()).map(
      ([topic, data]) => ({
        topic,
        total: data.total,
        correct: data.correct,
        incorrect: data.total - data.correct,
        accuracy: Math.round((data.correct / data.total) * 100),
      })
    );

    const weakTopics = topicBreakdown
      .filter((t) => t.incorrect > 0)
      .map((t) => t.topic);

    const attemptRecord: QuizAttemptRecord = {
      id: `attempt_${Date.now()}`,
      userId: user?.uid,
      title: activeQuiz.title,
      difficulty: activeQuiz.difficulty,
      questionCount: totalQuestions,
      score,
      totalQuestions,
      accuracy,
      timeSpentSeconds,
      timedMode: activeQuiz.isRevision ? false : timedMode,
      weakTopics,
      topicBreakdown,
      results,
      notesSnippet: noteText.trim().slice(0, 400),
      isRevision: activeQuiz.isRevision,
      createdAtMs: Date.now(),
    };

    const updatedLocal = saveLocalAttempt(attemptRecord);
    setAttempts(updatedLocal);
    setLatestAttempt(attemptRecord);
    setActiveQuiz(null);
    setActiveSection('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (user) {
      try {
        await saveQuizAttemptToCloud(user, attemptRecord);
      } catch (err) {
        console.error('Could not save quiz attempt to Firestore:', err);
      }
    }
  };

  const handleDeleteAttempt = async (attemptId: string) => {
    const updated = deleteLocalAttempt(attemptId);
    setAttempts(updated);
    if (user) {
      try {
        await deleteQuizAttemptFromCloud(user, attemptId);
      } catch (err) {
        console.error('Could not delete attempt from Firestore:', err);
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#FAF9FE] via-[#F7F3FD] to-[#FDF6FA] text-[#1E1633]">
      <TopBar
        activeSection={activeSection}
        onNavigate={(sec) => {
          setActiveSection(sec);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        user={user}
        authLoading={authLoading}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        hasActiveQuiz={Boolean(activeQuiz)}
      />

      {authNotice && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4">
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center justify-between">
            <span>{authNotice}</span>
            <button
              type="button"
              onClick={() => setAuthNotice(null)}
              className="font-semibold underline ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {activeSection === 'welcome' && (
          <WelcomeDashboard
            attempts={attempts}
            onNavigate={setActiveSection}
            onLoadSampleAndOpenStudio={handleLoadSampleAndOpenStudio}
          />
        )}

        {activeSection === 'notes' && (
          <NotesStudio
            noteTitle={noteTitle}
            noteText={noteText}
            onNoteTitleChange={setNoteTitle}
            onNoteTextChange={setNoteText}
            questionCount={questionCount}
            onQuestionCountChange={setQuestionCount}
            difficulty={difficulty}
            onDifficultyChange={setDifficulty}
            timedMode={timedMode}
            onTimedModeChange={setTimedMode}
            timerMinutes={timerMinutes}
            onTimerMinutesChange={setTimerMinutes}
            savedNotes={savedNotes}
            onSaveCurrentNote={handleSaveCurrentNote}
            onGenerateQuiz={handleGenerateQuiz}
            isGenerating={isGeneratingQuiz}
            generationError={generationError}
          />
        )}

        {activeSection === 'quiz' && activeQuiz && (
          <InteractiveQuiz
            key={activeQuiz.questions[0]?.id || activeQuiz.title}
            quiz={activeQuiz}
            timedMode={activeQuiz.isRevision ? false : timedMode}
            timerDurationSeconds={timerMinutes * 60}
            onSubmitQuiz={handleSubmitQuiz}
            onExitQuiz={() => {
              setActiveQuiz(null);
              setActiveSection('notes');
            }}
          />
        )}

        {activeSection === 'results' && latestAttempt && (
          <ResultsDashboard
            attempt={latestAttempt}
            onStartWeakTopicRevision={(topics, missed) =>
              void handleGenerateRevision(topics, 5, missed)
            }
            onCreateAnotherQuiz={() => setActiveSection('notes')}
            onViewPerformance={() => setActiveSection('performance')}
            isGeneratingRevision={isGeneratingRevision}
          />
        )}

        {activeSection === 'revision' && (
          <WeakTopicsRevision
            attempts={attempts}
            hasNotesLoaded={noteText.trim().length >= 40}
            onGenerateRevisionQuiz={(topics, count) =>
              handleGenerateRevision(topics, count)
            }
            onGoToNotes={() => setActiveSection('notes')}
            isGenerating={isGeneratingRevision}
            error={revisionError}
          />
        )}

        {activeSection === 'performance' && (
          <PerformanceDashboard
            attempts={attempts}
            user={user}
            onSignIn={handleSignIn}
            onDeleteAttempt={handleDeleteAttempt}
            onGoToStudio={() => setActiveSection('notes')}
            onPracticeWeakTopic={(topic) => {
              setActiveSection('revision');
              void handleGenerateRevision([topic], 5);
            }}
          />
        )}
      </main>

      <footer className="border-t border-[#E8E1FA] bg-white/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6B5F88]">
          <span>QUIZORA AI — Turn Your Notes Into Knowledge.</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveSection('notes')}
              className="hover:text-[#4C1D95] transition-colors cursor-pointer"
            >
              Notes Studio
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('revision')}
              className="hover:text-[#4C1D95] transition-colors cursor-pointer"
            >
              Weak Topics
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('performance')}
              className="hover:text-[#4C1D95] transition-colors cursor-pointer"
            >
              Performance
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <QuizoraApp />
    </ErrorBoundary>
  );
}
