export type Difficulty = 'easy' | 'medium' | 'hard';

export type QuestionCountOption = 5 | 10 | 15;

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  topic: string;
  studyTip?: string;
}

export interface GeneratedQuiz {
  title: string;
  summary: string;
  detectedTopics: string[];
  difficulty: Difficulty;
  questions: QuizQuestion[];
  isRevision?: boolean;
  targetWeakTopics?: string[];
}

export interface QuestionResult {
  question: QuizQuestion;
  selectedIndex: number | null;
  isCorrect: boolean;
}

export interface TopicPerformance {
  topic: string;
  total: number;
  correct: number;
  incorrect: number;
  accuracy: number;
}

export interface QuizAttemptRecord {
  id: string;
  userId?: string;
  title: string;
  difficulty: Difficulty;
  questionCount: number;
  score: number;
  totalQuestions: number;
  accuracy: number;
  timeSpentSeconds: number;
  timedMode: boolean;
  weakTopics: string[];
  topicBreakdown: TopicPerformance[];
  results: QuestionResult[];
  notesSnippet: string;
  isRevision?: boolean;
  createdAtMs: number;
}

export interface SavedNoteRecord {
  id: string;
  userId?: string;
  title: string;
  content: string;
  wordCount: number;
  updatedAtMs: number;
}

export type AppSection =
  | 'welcome'
  | 'notes'
  | 'quiz'
  | 'results'
  | 'revision'
  | 'performance';
