import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add it in the Settings > Secrets panel.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const status =
        typeof error === 'object' && error !== null && 'status' in error
          ? Number((error as { status?: unknown }).status)
          : 0;
      const isTransient = status === 429 || status === 503 || status === 500 || status === 0;
      if (!isTransient || attempt === maxRetries) {
        break;
      }
      const delayMs = 700 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

interface RawQuizQuestion {
  question?: unknown;
  options?: unknown;
  correctIndex?: unknown;
  explanation?: unknown;
  topic?: unknown;
  studyTip?: unknown;
}

interface RawQuizPayload {
  title?: unknown;
  summary?: unknown;
  detectedTopics?: unknown;
  questions?: unknown;
}

interface ValidatedQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  topic: string;
  studyTip?: string;
}

function extractJsonText(rawText: string | undefined): string {
  if (!rawText) {
    throw new Error('Empty response received from Gemini AI.');
  }
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return cleaned;
}

function validateQuizPayload(rawText: string | undefined, expectedCount: number) {
  const jsonStr = extractJsonText(rawText);
  let parsed: RawQuizPayload;
  try {
    parsed = JSON.parse(jsonStr) as RawQuizPayload;
  } catch {
    throw new Error('Gemini returned malformed JSON. Please try generating again.');
  }

  if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
    throw new Error('No quiz questions could be generated from these notes.');
  }

  const validQuestions: ValidatedQuestion[] = [];
  for (let i = 0; i < parsed.questions.length; i++) {
    const q = parsed.questions[i] as RawQuizQuestion;
    const questionText = typeof q?.question === 'string' ? q.question.trim() : '';
    const explanation = typeof q?.explanation === 'string' ? q.explanation.trim() : '';
    const topic = typeof q?.topic === 'string' && q.topic.trim() ? q.topic.trim() : 'Core Concept';
    const studyTip = typeof q?.studyTip === 'string' && q.studyTip.trim() ? q.studyTip.trim() : undefined;
    const rawOptions = Array.isArray(q?.options)
      ? q.options.map((opt) => (typeof opt === 'string' ? opt.trim() : '')).filter(Boolean)
      : [];
    const correctIndex = typeof q?.correctIndex === 'number' ? Math.round(q.correctIndex) : -1;

    if (
      questionText &&
      explanation &&
      rawOptions.length === 4 &&
      correctIndex >= 0 &&
      correctIndex <= 3
    ) {
      validQuestions.push({
        id: `q_${Date.now()}_${i + 1}`,
        question: questionText,
        options: [rawOptions[0], rawOptions[1], rawOptions[2], rawOptions[3]],
        correctIndex,
        explanation,
        topic,
        ...(studyTip ? { studyTip } : {}),
      });
    }
  }

  if (validQuestions.length === 0) {
    throw new Error('Generated questions failed structural validation. Please try again.');
  }

  const trimmedQuestions = validQuestions.slice(0, expectedCount);
  const detectedTopics = Array.isArray(parsed.detectedTopics)
    ? parsed.detectedTopics
        .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        .map((t) => t.trim())
        .slice(0, 12)
    : Array.from(new Set(trimmedQuestions.map((q) => q.topic)));

  return {
    title:
      typeof parsed.title === 'string' && parsed.title.trim()
        ? parsed.title.trim().slice(0, 160)
        : 'Study Quiz',
    summary:
      typeof parsed.summary === 'string' && parsed.summary.trim()
        ? parsed.summary.trim()
        : 'Questions grounded directly in your submitted study notes.',
    detectedTopics,
    questions: trimmedQuestions,
  };
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const status =
    typeof error === 'object' && error !== null && 'status' in error
      ? Number((error as { status?: unknown }).status)
      : 500;

  if (rawMessage.includes('GEMINI_API_KEY')) {
    return { status: 500, message: rawMessage };
  }
  if (status === 403 || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please wait a moment and try again.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage || 'Unexpected error communicating with Gemini AI.',
  };
}

const QUIZ_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Concise academic title summarizing the submitted study notes (3-8 words).',
    },
    summary: {
      type: 'string',
      description: 'One-sentence overview of the key concepts covered in the quiz.',
    },
    detectedTopics: {
      type: 'array',
      items: { type: 'string' },
      description: 'List of 3 to 8 distinct topic names extracted from the notes.',
    },
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: {
            type: 'string',
            description: 'Clear, unambiguous multiple-choice question grounded strictly in the notes.',
          },
          options: {
            type: 'array',
            items: { type: 'string' },
            description: 'Exactly 4 distinct answer choices. Do not prefix with A/B/C/D.',
          },
          correctIndex: {
            type: 'integer',
            description: 'Zero-based index (0, 1, 2, or 3) of the single correct option.',
          },
          explanation: {
            type: 'string',
            description: 'Clear explanation citing why the correct answer is right based on the provided notes.',
          },
          topic: {
            type: 'string',
            description: 'Short topic label (2-4 words) categorizing this question.',
          },
          studyTip: {
            type: 'string',
            description: 'Optional concise memory cue or study tip based on the notes.',
          },
        },
        required: ['question', 'options', 'correctIndex', 'explanation', 'topic'],
      },
    },
  },
  required: ['title', 'summary', 'detectedTopics', 'questions'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'QUIZORA AI' });
  });

  app.post('/api/notes/extract', async (req, res) => {
    try {
      const { base64Data, mimeType, fileName } = req.body as {
        base64Data?: string;
        mimeType?: string;
        fileName?: string;
      };

      if (!base64Data || typeof base64Data !== 'string') {
        res.status(400).json({ error: 'Uploaded file payload is empty.' });
        return;
      }

      const allowedMime = mimeType === 'application/pdf' ? 'application/pdf' : 'text/plain';
      const ai = createGeminiClient();

      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          store: false,
          generation_config: { thinking_level: 'low' },
          system_instruction:
            'Extract all readable educational study notes, headings, definitions, and key facts cleanly as plain text. Preserve logical structure without adding outside commentary.',
          input: [
            {
              type: 'document',
              mime_type: allowedMime,
              data: base64Data,
            },
            {
              type: 'text',
              text: `Extract the full study notes text from "${fileName || 'uploaded document'}".`,
            },
          ],
        })
      );

      const extractedText = interaction.output_text?.trim() || '';
      if (extractedText.length < 20) {
        res.status(422).json({
          error: 'Could not extract sufficient readable text from this file. Try pasting your notes directly.',
        });
        return;
      }

      res.json({ text: extractedText });
    } catch (error) {
      const { status, message } = formatGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/quiz/generate', async (req, res) => {
    try {
      const { notes, questionCount, difficulty } = req.body as {
        notes?: unknown;
        questionCount?: unknown;
        difficulty?: unknown;
      };

      if (typeof notes !== 'string' || notes.trim().length < 40) {
        res.status(400).json({
          error: 'Please provide at least 40 characters of educational notes so Gemini AI can build meaningful questions.',
        });
        return;
      }

      if (notes.length > 50000) {
        res.status(400).json({
          error: 'Notes exceed the 50,000-character limit. Please shorten or split your notes.',
        });
        return;
      }

      const count = questionCount === 5 || questionCount === 10 || questionCount === 15 ? questionCount : 5;
      const level = difficulty === 'easy' || difficulty === 'medium' || difficulty === 'hard' ? difficulty : 'medium';

      const difficultyGuidance: Record<string, string> = {
        easy: 'EASY: Focus on foundational definitions, direct key facts, terminology, and straightforward comprehension stated in the notes.',
        medium: 'MEDIUM: Focus on conceptual relationships, cause-and-effect, comparing mechanisms, and applying principles described in the notes.',
        hard: 'HARD: Focus on multi-step analytical synthesis, subtle distinctions, scenario-based application, and deep reasoning strictly derivable from the notes.',
      };

      const ai = createGeminiClient();
      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          store: false,
          generation_config: { thinking_level: 'low' },
          system_instruction: `You are QUIZORA AI, an expert academic assessment designer.
Rules:
1. Analyze ONLY the student's provided study notes. Never invent facts, formulas, or trivia outside the notes.
2. Generate EXACTLY ${count} unique multiple-choice questions.
3. Follow the difficulty calibration: ${difficultyGuidance[level]}
4. Every question must have exactly 4 plausible, distinct options (no "All of the above" or letter prefixes like "A)").
5. Randomize which index (0, 1, 2, or 3) holds the correct answer across questions.
6. Provide a clear explanation grounded in the supplied notes and assign a concise topic label (2-4 words) for weak-topic analytics.`,
          input: `Generate a ${count}-question ${level.toUpperCase()} difficulty quiz from the following study notes:\n\n"""\n${notes.trim()}\n"""`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: QUIZ_RESPONSE_SCHEMA,
          },
        })
      );

      const validated = validateQuizPayload(interaction.output_text, count);
      res.json({
        ...validated,
        difficulty: level,
        isRevision: false,
      });
    } catch (error) {
      const { status, message } = formatGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/quiz/revision', async (req, res) => {
    try {
      const { notes, weakTopics, missedQuestions, questionCount } = req.body as {
        notes?: unknown;
        weakTopics?: unknown;
        missedQuestions?: unknown;
        questionCount?: unknown;
      };

      const topics = Array.isArray(weakTopics)
        ? weakTopics.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).slice(0, 10)
        : [];

      if (topics.length === 0) {
        res.status(400).json({
          error: 'No weak topics were provided for targeted revision.',
        });
        return;
      }

      const notesText = typeof notes === 'string' ? notes.trim().slice(0, 45000) : '';
      const count = typeof questionCount === 'number' && questionCount >= 3 && questionCount <= 10 ? questionCount : 5;
      const missedContext = Array.isArray(missedQuestions)
        ? missedQuestions
            .slice(0, 10)
            .map((m) => (typeof m === 'string' ? `- ${m}` : ''))
            .filter(Boolean)
            .join('\n')
        : '';

      const ai = createGeminiClient();
      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          store: false,
          generation_config: { thinking_level: 'low' },
          system_instruction: `You are QUIZORA AI's adaptive revision tutor.
Rules:
1. Focus specifically on reinforcing the student's weak topics: ${topics.join(', ')}.
2. Ground all questions and explanations in the student's provided notes when present; do not repeat previously missed questions verbatim—create fresh diagnostic practice questions that test true understanding of those weak concepts.
3. Generate EXACTLY ${count} multiple-choice questions with 4 distinct options each.
4. Include both an explanation and a helpful studyTip memory cue for every question.`,
          input: `Target Weak Topics: ${topics.join(', ')}\n\n${
            missedContext ? `Previously Missed Concepts:\n${missedContext}\n\n` : ''
          }${notesText ? `Student Study Notes:\n"""\n${notesText}\n"""` : 'Generate targeted conceptual practice questions on the weak topics above.'}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: QUIZ_RESPONSE_SCHEMA,
          },
        })
      );

      const validated = validateQuizPayload(interaction.output_text, count);
      res.json({
        ...validated,
        title: `Targeted Revision: ${topics.slice(0, 2).join(' & ')}`,
        difficulty: 'medium',
        isRevision: true,
        targetWeakTopics: topics,
      });
    } catch (error) {
      const { status, message } = formatGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`QUIZORA AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
