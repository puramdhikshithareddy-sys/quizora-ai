import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  Clock,
  FileUp,
  Loader2,
  Play,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import type {
  Difficulty,
  QuestionCountOption,
  SavedNoteRecord,
} from '../types';
import { SAMPLE_NOTES, type SampleNote } from '../lib/storage';

interface NotesStudioProps {
  noteTitle: string;
  noteText: string;
  onNoteTitleChange: (title: string) => void;
  onNoteTextChange: (text: string) => void;
  questionCount: QuestionCountOption;
  onQuestionCountChange: (count: QuestionCountOption) => void;
  difficulty: Difficulty;
  onDifficultyChange: (difficulty: Difficulty) => void;
  timedMode: boolean;
  onTimedModeChange: (timed: boolean) => void;
  timerMinutes: number;
  onTimerMinutesChange: (minutes: number) => void;
  savedNotes: SavedNoteRecord[];
  onSaveCurrentNote: () => Promise<void>;
  onGenerateQuiz: () => Promise<void>;
  isGenerating: boolean;
  generationError: string | null;
}

const DIFFICULTY_INFO: Record<
  Difficulty,
  { label: string; summary: string }
> = {
  easy: {
    label: 'Easy',
    summary: 'Core definitions, key facts, and direct recall from your notes.',
  },
  medium: {
    label: 'Medium',
    summary: 'Conceptual comparisons, cause-effect logic, and applied examples.',
  },
  hard: {
    label: 'Hard',
    summary: 'Multi-step synthesis, edge cases, and deeper analytical questions.',
  },
};

export const NotesStudio: React.FC<NotesStudioProps> = ({
  noteTitle,
  noteText,
  onNoteTitleChange,
  onNoteTextChange,
  questionCount,
  onQuestionCountChange,
  difficulty,
  onDifficultyChange,
  timedMode,
  onTimedModeChange,
  timerMinutes,
  onTimerMinutesChange,
  savedNotes,
  onSaveCurrentNote,
  onGenerateQuiz,
  isGenerating,
  generationError,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isExtractingFile, setIsExtractingFile] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const trimmedLength = noteText.trim().length;
  const wordCount = noteText.trim()
    ? noteText.trim().split(/\s+/).length
    : 0;
  const isNoteValid = trimmedLength >= 40 && trimmedLength <= 50000;

  const handleFileSelected = async (file: File) => {
    setFileError(null);
    setSaveFeedback(null);

    if (file.size > 8 * 1024 * 1024) {
      setFileError('File is too large. Please upload a file under 8 MB.');
      return;
    }

    const lowerName = file.name.toLowerCase();
    const isPlainText =
      lowerName.endsWith('.txt') ||
      lowerName.endsWith('.md') ||
      lowerName.endsWith('.csv') ||
      lowerName.endsWith('.json') ||
      file.type.startsWith('text/');
    const isPdf = lowerName.endsWith('.pdf') || file.type === 'application/pdf';

    if (!isPlainText && !isPdf) {
      setFileError(
        'Unsupported file type. Please upload a .txt, .md, .csv, .json, or .pdf file.'
      );
      return;
    }

    const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');

    if (isPlainText) {
      try {
        const text = await file.text();
        if (text.trim().length < 20) {
          setFileError('The uploaded file appears empty or too short.');
          return;
        }
        onNoteTextChange(text.slice(0, 50000));
        if (!noteTitle.trim()) {
          onNoteTitleChange(cleanTitle);
        }
        setUploadedFileName(file.name);
      } catch {
        setFileError('Could not read text from the selected file.');
      }
      return;
    }

    // PDF extraction via server Gemini multimodal route
    setIsExtractingFile(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      let binary = '';
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64Data = btoa(binary);

      const response = await fetch('/api/notes/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base64Data,
          mimeType: 'application/pdf',
          fileName: file.name,
        }),
      });
      const data = (await response.json()) as { text?: string; error?: string };
      if (!response.ok || !data.text) {
        throw new Error(data.error || 'Failed to extract notes from PDF.');
      }
      onNoteTextChange(data.text.slice(0, 50000));
      if (!noteTitle.trim()) {
        onNoteTitleChange(cleanTitle);
      }
      setUploadedFileName(file.name);
    } catch (error) {
      setFileError(
        error instanceof Error
          ? error.message
          : 'Failed to process PDF file.'
      );
    } finally {
      setIsExtractingFile(false);
    }
  };

  const handleLoadSample = (sample: SampleNote) => {
    setFileError(null);
    setSaveFeedback(null);
    setUploadedFileName(null);
    onNoteTitleChange(sample.title);
    onNoteTextChange(sample.content);
  };

  const handleSaveNote = async () => {
    if (trimmedLength < 20) {
      setFileError('Enter at least 20 characters before saving your note.');
      return;
    }
    setIsSavingNote(true);
    setSaveFeedback(null);
    try {
      await onSaveCurrentNote();
      setSaveFeedback('Note saved to your library.');
      setTimeout(() => setSaveFeedback(null), 3000);
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Unable to save note.');
    } finally {
      setIsSavingNote(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1633] tracking-tight">
            Notes Input & Quiz Configuration
          </h1>
          <p className="text-sm text-[#5B5273] mt-1">
            Paste study notes or upload a document, then configure question count, difficulty, and timer.
          </p>
        </div>

        {/* Quick Sample Loaders */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#6B5F88] mr-1">
            Samples:
          </span>
          {SAMPLE_NOTES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => handleLoadSample(sample)}
              className="px-3 py-1.5 rounded-lg border border-[#DDD4F7] bg-white text-xs font-semibold text-[#4C1D95] hover:bg-[#F4EEFF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {sample.subject}
            </button>
          ))}
        </div>
      </div>

      {/* Main Two-Column Studio Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Notes Input (7 cols) */}
        <div className="lg:col-span-7 bg-white border border-[#E6DDFB] rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1">
              <label
                htmlFor="note-title"
                className="block text-xs font-semibold text-[#5B5273] mb-1.5"
              >
                Study Topic / Note Title
              </label>
              <input
                id="note-title"
                type="text"
                value={noteTitle}
                onChange={(e) => onNoteTitleChange(e.target.value)}
                maxLength={160}
                placeholder="e.g., Cellular Respiration & ATP Synthesis"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD4F7] bg-[#FAF9FE] text-sm font-medium text-[#1E1633] placeholder:text-[#9689B3] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30 focus:border-[#6D28D9]"
              />
            </div>

            {/* File Upload Trigger */}
            <div className="sm:pt-5 flex items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.csv,.json,.pdf,text/plain,text/markdown,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileSelected(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={isExtractingFile}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DDD4F7] bg-[#F8F5FF] text-xs font-semibold text-[#4C1D95] hover:bg-[#EFE9FD] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {isExtractingFile ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Extracting...
                  </>
                ) : (
                  <>
                    <FileUp className="w-3.5 h-3.5" />
                    Upload File
                  </>
                )}
              </button>
            </div>
          </div>

          {uploadedFileName && (
            <div className="flex items-center justify-between text-xs text-[#4C1D95] bg-[#F8F5FF] border border-[#E6DDFB] rounded-xl px-3.5 py-2">
              <span>
                Loaded file: <strong className="font-semibold">{uploadedFileName}</strong>
              </span>
              <span className="text-[#6B5F88]">Ready for analysis</span>
            </div>
          )}

          {/* Notes Textarea */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="notes-content"
                className="text-xs font-semibold text-[#5B5273]"
              >
                Educational Notes Content
              </label>
              <span className="text-xs text-[#6B5F88] font-mono tabular-nums">
                {wordCount} words · {trimmedLength.toLocaleString()} / 50,000 chars
              </span>
            </div>
            <textarea
              id="notes-content"
              value={noteText}
              onChange={(e) => {
                setFileError(null);
                onNoteTextChange(e.target.value);
              }}
              rows={14}
              placeholder="Paste your lecture notes, textbook summary, definitions, or key concepts here (minimum 40 characters)..."
              className="w-full px-4 py-3.5 rounded-xl border border-[#DDD4F7] bg-[#FAF9FE] text-sm text-[#1E1633] leading-relaxed placeholder:text-[#9689B3] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/30 focus:border-[#6D28D9] resize-y"
            />
          </div>

          {/* Validation & Feedback Row */}
          {fileError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{fileError}</span>
            </div>
          )}

          {saveFeedback && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
              <BookmarkCheck className="w-4 h-4 text-emerald-600" />
              <span>{saveFeedback}</span>
            </div>
          )}

          {/* Note Actions Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSavingNote || trimmedLength < 20}
                onClick={handleSaveNote}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#DDD4F7] bg-white text-xs font-semibold text-[#4C1D95] hover:bg-[#F8F5FF] transition-colors disabled:opacity-50 cursor-pointer"
              >
                <BookmarkCheck className="w-3.5 h-3.5" />
                {isSavingNote ? 'Saving...' : 'Save to Library'}
              </button>
              <button
                type="button"
                disabled={!noteText}
                onClick={() => {
                  onNoteTextChange('');
                  onNoteTitleChange('');
                  setUploadedFileName(null);
                  setFileError(null);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-[#6B5F88] hover:text-rose-700 hover:bg-rose-50 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            </div>

            {!isNoteValid && trimmedLength > 0 && (
              <span className="text-xs font-medium text-amber-700">
                {trimmedLength < 40
                  ? `Add ${40 - trimmedLength} more characters to enable quiz generation`
                  : 'Notes exceed 50,000 characters'}
              </span>
            )}
          </div>

          {/* Saved Notes Library (if any) */}
          {savedNotes.length > 0 && (
            <div className="pt-4 border-t border-[#EFEAFC] space-y-2.5">
              <p className="text-xs font-semibold text-[#5B5273]">
                Saved Notes Library
              </p>
              <div className="flex flex-wrap gap-2">
                {savedNotes.slice(0, 6).map((saved) => (
                  <button
                    key={saved.id}
                    type="button"
                    onClick={() => {
                      onNoteTitleChange(saved.title);
                      onNoteTextChange(saved.content);
                      setUploadedFileName(null);
                      setFileError(null);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#E6DDFB] bg-[#FAF9FE] text-xs font-medium text-[#4C1D95] hover:bg-[#EFE9FD] transition-colors truncate max-w-[220px] cursor-pointer"
                  >
                    {saved.title} · {saved.wordCount}w
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Zone: Quiz Configuration (5 cols) */}
        <div className="lg:col-span-5 bg-white border border-[#E6DDFB] rounded-2xl p-6 space-y-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F4EEFF] text-[#6D28D9] flex items-center justify-center">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1E1633]">
                Quiz Configuration
              </h2>
              <p className="text-xs text-[#6B5F88]">
                Tailor question count, difficulty, and pacing
              </p>
            </div>
          </div>

          {/* Question Count Selector */}
          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-[#5B5273]">
              Number of Questions
            </label>
            <div className="grid grid-cols-3 gap-2 p-1 bg-[#F4F0FC] rounded-xl">
              {([5, 10, 15] as QuestionCountOption[]).map((count) => {
                const active = questionCount === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => {
                      onQuestionCountChange(count);
                      if (count === 5) onTimerMinutesChange(4);
                      if (count === 10) onTimerMinutesChange(8);
                      if (count === 15) onTimerMinutesChange(12);
                    }}
                    className={`py-2.5 rounded-lg text-sm font-semibold font-mono tabular-nums transition-all cursor-pointer ${
                      active
                        ? 'bg-white text-[#4C1D95] shadow-sm'
                        : 'text-[#5B5273] hover:text-[#1E1633]'
                    }`}
                  >
                    {count} Questions
                  </button>
                );
              })}
            </div>
          </div>

          {/* Smart Difficulty Selector */}
          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-[#5B5273]">
              Smart Difficulty
            </label>
            <div className="grid grid-cols-3 gap-2 p-1 bg-[#F4F0FC] rounded-xl">
              {(['easy', 'medium', 'hard'] as Difficulty[]).map((level) => {
                const active = difficulty === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => onDifficultyChange(level)}
                    className={`py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-white text-[#4C1D95] shadow-sm'
                        : 'text-[#5B5273] hover:text-[#1E1633]'
                    }`}
                  >
                    {DIFFICULTY_INFO[level].label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[#5B5273] leading-relaxed">
              {DIFFICULTY_INFO[difficulty].summary}
            </p>
          </div>

          {/* Time Challenge Toggle */}
          <div className="pt-2 border-t border-[#EFEAFC] space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#BE185D] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-[#1E1633]">
                    Time Challenge Mode
                  </p>
                  <p className="text-xs text-[#6B5F88]">
                    Add a live countdown timer with auto-submission
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={timedMode}
                onClick={() => onTimedModeChange(!timedMode)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  timedMode ? 'bg-[#6D28D9]' : 'bg-[#DDD4F7]'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    timedMode ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {timedMode && (
              <div className="grid grid-cols-4 gap-2 p-1 bg-[#FDF2F8] rounded-xl border border-[#FBCFE8]">
                {[3, 5, 8, 12].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onTimerMinutesChange(mins)}
                    className={`py-1.5 rounded-lg text-xs font-semibold font-mono tabular-nums transition-colors cursor-pointer ${
                      timerMinutes === mins
                        ? 'bg-white text-[#BE185D] shadow-sm'
                        : 'text-[#831843] hover:bg-white/60'
                    }`}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* API Generation Error */}
          {generationError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{generationError}</span>
            </div>
          )}

          {/* Primary Generate Button */}
          <button
            type="button"
            disabled={!isNoteValid || isGenerating || isExtractingFile}
            onClick={onGenerateQuiz}
            className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#BE185D] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2.5 cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating {questionCount} {DIFFICULTY_INFO[difficulty].label} Questions...
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Generate AI Quiz
              </>
            )}
          </button>

          {isGenerating && (
            <p className="text-xs text-center text-[#6B5F88]">
              Gemini AI is analyzing your notes and grounding explanations in the source text.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
