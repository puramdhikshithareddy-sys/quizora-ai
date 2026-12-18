import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { QuizAttemptRecord, SavedNoteRecord } from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function subscribeToAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  const userPath = `users/${user.uid}`;

  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const safeName = (user.displayName || user.email?.split('@')[0] || 'Student').slice(0, 120);
    const safeEmail = (user.email || 'student@example.com').slice(0, 254);

    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        displayName: safeName,
        email: safeEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (user.photoURL) {
        payload.photoURL = user.photoURL.slice(0, 1024);
      }
      await setDoc(ref, payload);
    } else {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        displayName: safeName,
        email: snap.data()?.email || safeEmail,
        createdAt: snap.data()?.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (user.photoURL) {
        payload.photoURL = user.photoURL.slice(0, 1024);
      }
      await setDoc(ref, payload, { merge: true });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  return user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function saveQuizAttemptToCloud(
  user: User,
  attempt: QuizAttemptRecord
): Promise<void> {
  const safeId = attempt.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const docPath = `users/${user.uid}/quizAttempts/${safeId}`;

  const cleanWeakTopics = attempt.weakTopics
    .map((t) => t.trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, 15);

  const payload = {
    id: safeId,
    userId: user.uid,
    title: (attempt.title.trim() || 'Study Quiz').slice(0, 200),
    difficulty: attempt.difficulty,
    questionCount: Math.max(1, Math.min(20, Math.round(attempt.questionCount))),
    score: Math.max(0, Math.min(attempt.totalQuestions, Math.round(attempt.score))),
    totalQuestions: Math.max(1, Math.min(20, Math.round(attempt.totalQuestions))),
    accuracy: Number(Math.max(0, Math.min(100, attempt.accuracy)).toFixed(1)),
    timeSpentSeconds: Math.max(0, Math.min(7200, Math.round(attempt.timeSpentSeconds))),
    timedMode: Boolean(attempt.timedMode),
    weakTopics: cleanWeakTopics,
    notesSnippet: attempt.notesSnippet.slice(0, 500),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', user.uid, 'quizAttempts', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function fetchQuizAttemptsFromCloud(
  user: User
): Promise<QuizAttemptRecord[]> {
  const colPath = `users/${user.uid}/quizAttempts`;
  try {
    const q = query(
      collection(db, 'users', user.uid, 'quizAttempts'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      const createdAtTs = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
      return {
        id: String(data.id || docSnap.id),
        userId: String(data.userId || user.uid),
        title: String(data.title || 'Study Quiz'),
        difficulty:
          data.difficulty === 'easy' || data.difficulty === 'hard' ? data.difficulty : 'medium',
        questionCount: Number(data.questionCount || 5),
        score: Number(data.score || 0),
        totalQuestions: Number(data.totalQuestions || 5),
        accuracy: Number(data.accuracy || 0),
        timeSpentSeconds: Number(data.timeSpentSeconds || 0),
        timedMode: Boolean(data.timedMode),
        weakTopics: Array.isArray(data.weakTopics) ? data.weakTopics.map(String) : [],
        topicBreakdown: [],
        results: [],
        notesSnippet: String(data.notesSnippet || ''),
        createdAtMs: createdAtTs,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function deleteQuizAttemptFromCloud(user: User, attemptId: string): Promise<void> {
  const safeId = attemptId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const docPath = `users/${user.uid}/quizAttempts/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'quizAttempts', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function saveNoteToCloud(user: User, note: SavedNoteRecord): Promise<void> {
  const safeId = note.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const trimmedContent = note.content.trim().slice(0, 50000);
  if (trimmedContent.length < 20) {
    throw new Error('Note must contain at least 20 characters before saving.');
  }
  const docPath = `users/${user.uid}/notes/${safeId}`;
  const wordCount = Math.max(1, Math.min(15000, trimmedContent.split(/\s+/).length));

  try {
    const ref = doc(db, 'users', user.uid, 'notes', safeId);
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        id: safeId,
        userId: user.uid,
        title: (note.title.trim() || 'Untitled Study Note').slice(0, 200),
        content: trimmedContent,
        wordCount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        ref,
        {
          id: safeId,
          userId: user.uid,
          title: (note.title.trim() || 'Untitled Study Note').slice(0, 200),
          content: trimmedContent,
          wordCount,
          createdAt: existingSnap.data()?.createdAt || serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function fetchSavedNotesFromCloud(user: User): Promise<SavedNoteRecord[]> {
  const colPath = `users/${user.uid}/notes`;
  try {
    const q = query(
      collection(db, 'users', user.uid, 'notes'),
      where('userId', '==', user.uid),
      orderBy('updatedAt', 'desc'),
      limit(25)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      const updatedMs = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : Date.now();
      return {
        id: String(data.id || docSnap.id),
        userId: String(data.userId || user.uid),
        title: String(data.title || 'Untitled Note'),
        content: String(data.content || ''),
        wordCount: Number(data.wordCount || 0),
        updatedAtMs: updatedMs,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}
