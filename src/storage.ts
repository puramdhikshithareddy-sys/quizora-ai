import type { QuizAttemptRecord, SavedNoteRecord } from '../types';

const ATTEMPTS_STORAGE_KEY = 'quizora_ai_attempts_v1';
const NOTES_STORAGE_KEY = 'quizora_ai_saved_notes_v1';

export interface SampleNote {
  id: string;
  subject: string;
  title: string;
  readingTime: string;
  content: string;
}

export const SAMPLE_NOTES: SampleNote[] = [
  {
    id: 'bio_cellular_respiration',
    subject: 'Biology',
    title: 'Cellular Respiration & ATP Synthesis',
    readingTime: '2 min read',
    content: `Cellular Respiration & Energy Metabolism

1. Overview of Cellular Respiration
Cellular respiration is the catabolic pathway by which eukaryotic and prokaryotic cells convert biochemical energy from nutrients—primarily glucose (C6H12O6)—into adenosine triphosphate (ATP), releasing carbon dioxide and water as byproducts. The overall balanced equation is:
C6H12O6 + 6 O2 -> 6 CO2 + 6 H2O + ~30 to 32 ATP.

2. Stage 1: Glycolysis (Cytosol)
Glycolysis takes place in the cytosol and does not require oxygen (anaerobic). One 6-carbon glucose molecule is split into two 3-carbon pyruvate molecules. It consists of an energy-investment phase (consuming 2 ATP) and an energy-payoff phase (producing 4 ATP via substrate-level phosphorylation and 2 NADH). The net yield per glucose is 2 pyruvate, 2 net ATP, and 2 NADH.

3. Pyruvate Oxidation & Citric Acid Cycle (Mitochondrial Matrix)
In the presence of oxygen, pyruvate enters the mitochondrial matrix. Pyruvate dehydrogenase converts each pyruvate into acetyl-CoA, releasing 1 CO2 and generating 1 NADH. Acetyl-CoA (2 carbons) then enters the Citric Acid Cycle (Krebs Cycle), combining with oxaloacetate (4 carbons) to form citrate (6 carbons). Per turn of the cycle (one acetyl-CoA), it generates 3 NADH, 1 FADH2, 1 GTP/ATP (substrate-level), and releases 2 CO2. Because one glucose produces two acetyl-CoA molecules, the cycle turns twice per glucose.

4. Oxidative Phosphorylation (Inner Mitochondrial Membrane)
Oxidative phosphorylation combines the Electron Transport Chain (ETC) and chemiosmosis, accounting for roughly 90% of ATP generated. NADH donates electrons to Complex I, while FADH2 donates electrons at a lower energy level to Complex II. As electrons pass down Complexes I, III, and IV, protons (H+) are pumped from the mitochondrial matrix into the intermembrane space, creating an electrochemical gradient (proton-motive force). Oxygen serves as the final electron acceptor at Complex IV, combining with electrons and protons to form water (H2O). Protons flow back into the matrix through ATP synthase, driving the synthesis of ~26–28 ATP.

5. Anaerobic Fermentation
When oxygen is unavailable, the ETC halts because there is no final electron acceptor. Cells regenerate NAD+ from NADH so glycolysis can continue producing 2 ATP per glucose. Animal muscle cells perform lactic acid fermentation (reducing pyruvate to lactate), whereas yeast performs alcohol fermentation (releasing CO2 and producing ethanol).`,
  },
  {
    id: 'cs_operating_systems',
    subject: 'Computer Science',
    title: 'Operating Systems: CPU Scheduling & Deadlocks',
    readingTime: '2 min read',
    content: `Operating Systems: CPU Scheduling & Deadlock Handling

1. Process States and Context Switching
A process transitions through five primary states: New, Ready (waiting in memory for CPU assignment), Running (instructions executing on CPU), Waiting/Blocked (paused for I/O or an event), and Terminated. During a context switch, the kernel saves the state (registers, program counter, memory map) of the current process into its Process Control Block (PCB) and loads the saved state of the next scheduled process. Context switching is pure overhead because no useful user work occurs during the switch.

2. CPU Scheduling Algorithms
- First-Come, First-Served (FCFS): Non-preemptive queue ordered by arrival time. Simple to implement but suffers from the Convoy Effect, where short CPU-bound processes wait behind a long-running process, increasing average waiting time.
- Shortest Job First (SJF) / Shortest Remaining Time First (SRTF): Provably minimizes average waiting time for a given set of processes. SRTF is the preemptive version. However, exact next CPU burst length cannot be known in advance and must be estimated using exponential averaging, and long jobs can suffer from starvation.
- Round Robin (RR): Preemptive algorithm designed for time-sharing systems. Each process gets a fixed time quantum q. If q is too large, RR degenerates into FCFS; if q is too small, frequent context switches degrade throughput.
- Multilevel Feedback Queue (MLFQ): Allows processes to move between priority queues based on CPU burst behavior, rewarding interactive I/O-bound tasks with higher priority while aging prevents starvation of lower-priority processes.

3. Deadlocks and Coffman Conditions
A deadlock occurs when a set of processes is permanently blocked because each process holds a resource while waiting for another resource held by a process in the same set. Four necessary conditions (Coffman conditions) must hold simultaneously for a deadlock to occur:
1) Mutual Exclusion: At least one resource must be non-shareable.
2) Hold and Wait: A process holds at least one resource while waiting to acquire additional resources.
3) No Preemption: Resources cannot be forcibly taken away; they must be released voluntarily.
4) Circular Wait: A closed chain of processes exists where each waits for a resource held by the next.

4. Deadlock Prevention & Avoidance
Breaking any one of the four Coffman conditions prevents deadlock—for example, imposing a strict total ordering on resource acquisition breaks Circular Wait. Deadlock avoidance algorithms like Dijkstra's Banker's Algorithm evaluate each allocation request dynamically to verify that the system remains in a "safe state," meaning there exists at least one safe sequence allowing all processes to finish without deadlocking.`,
  },
  {
    id: 'econ_monetary_policy',
    subject: 'Economics',
    title: 'Macroeconomics: Central Banking & Monetary Policy',
    readingTime: '2 min read',
    content: `Macroeconomics: Central Banking & Monetary Policy

1. Functions of Money and the Central Bank
Money serves three foundational roles: a medium of exchange (eliminating the double coincidence of wants required in barter), a unit of account (standardizing price measurement), and a store of value (preserving purchasing power across time). Central banks—such as the Federal Reserve or European Central Bank—manage the national money supply, supervise commercial banks, act as lender of last resort during liquidity crises, and pursue dual mandates centered on price stability (low, predictable inflation) and maximum sustainable employment.

2. Monetary Policy Tools
- Open Market Operations (OMO): The most frequently used tool, where the central bank buys or sells government securities (bonds) in the open market. Buying bonds injects reserves into the banking system, expanding the money supply and lowering short-term interest rates; selling bonds drains reserves and raises interest rates.
- Reserve Requirements: The fraction of customer deposits commercial banks must hold as reserves rather than lending out. Lowering the reserve ratio increases the money multiplier (1 / reserve ratio), enabling greater credit expansion.
- Discount Rate / Policy Rate: The interest rate the central bank charges commercial banks for short-term overnight loans. Raising policy rates increases borrowing costs across the economy.

3. Expansionary vs. Contractionary Policy
During a recession or output gap (high unemployment, weak aggregate demand), the central bank conducts expansionary (dovish) monetary policy: lowering interest rates and increasing liquidity to stimulate business investment, consumer borrowing, and net exports (via currency depreciation). Conversely, when inflation accelerates above target in an overheating economy, the central bank uses contractionary (hawkish) policy—raising interest rates to cool aggregate demand and anchor inflation expectations.

4. Limitations: Liquidity Trap and Policy Lags
Monetary policy faces transmission lags between rate adjustments and real-economy effects (often 6 to 18 months). Furthermore, when nominal interest rates approach the Zero Lower Bound (ZLB), traditional rate cuts lose traction—a condition known as a liquidity trap, where households and banks hoard cash despite abundant reserves. In such periods, central banks deploy unconventional tools like Quantitative Easing (QE), purchasing long-term assets to compress long-term yields.`,
  },
];

export function loadLocalAttempts(): QuizAttemptRecord[] {
  try {
    const raw = localStorage.getItem(ATTEMPTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QuizAttemptRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalAttempt(attempt: QuizAttemptRecord): QuizAttemptRecord[] {
  const existing = loadLocalAttempts().filter((a) => a.id !== attempt.id);
  const updated = [attempt, ...existing].slice(0, 50);
  try {
    localStorage.setItem(ATTEMPTS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function deleteLocalAttempt(attemptId: string): QuizAttemptRecord[] {
  const updated = loadLocalAttempts().filter((a) => a.id !== attemptId);
  try {
    localStorage.setItem(ATTEMPTS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function loadLocalNotes(): SavedNoteRecord[] {
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedNoteRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalNote(note: SavedNoteRecord): SavedNoteRecord[] {
  const existing = loadLocalNotes().filter((n) => n.id !== note.id);
  const updated = [note, ...existing].slice(0, 25);
  try {
    localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}
