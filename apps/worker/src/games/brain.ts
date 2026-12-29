import type { Player, Question } from '@fumik/shared/types';

export interface BrainState {
  status: 'question' | 'reveal' | 'gameover';
  questions: Question[];
  currentIndex: number;
  answers: Record<string, number>; // userId -> optionIndex
  questionEndsAt: number;
  streaks: Record<string, number>;
  lastPoints: Record<string, number>;
}

export function initBrainState(questions: Question[]): BrainState {
  return {
    status: 'question',
    questions,
    currentIndex: 0,
    answers: {},
    questionEndsAt: Date.now() + 18_000,
    streaks: {},
    lastPoints: {},
  };
}

export function sanitizeBrainForPlayer(state: BrainState) {
  const q = state.questions[state.currentIndex];
  return {
    status: state.status,
    currentIndex: state.currentIndex,
    totalQuestions: state.questions.length,
    question: q
      ? {
          id: q.id,
          category: q.category,
          question: q.question,
          options: q.options,
          difficulty: q.difficulty,
          correctIndex: state.status === 'question' ? undefined : q.correctIndex,
        }
      : null,
    answeredUserIds: Object.keys(state.answers),
    answers: state.status === 'question' ? {} : state.answers,
    questionEndsAt: state.questionEndsAt,
    streaks: state.streaks,
    lastPoints: state.lastPoints,
  };
}

export function applyBrainInput(
  state: BrainState,
  players: Player[],
  userId: string,
  input: any
): { state: BrainState; changed: boolean; gameOver?: boolean; winnerUserId?: string } {
  const activeCount = Math.max(1, players.filter((p) => p.isConnected).length);

  if (input.action === 'answer' && state.status === 'question') {
    const idx = Number(input.index);
    if (!Number.isInteger(idx) || idx < 0 || idx > 3) return { state, changed: false };
    const answers = { ...state.answers, [userId]: idx };
    const allAnswered = Object.keys(answers).length >= activeCount;

    if (allAnswered) {
      return scoreCurrentQuestion({ ...state, answers }, players);
    }
    return { state: { ...state, answers }, changed: true };
  }

  if (input.action === 'reveal' && state.status === 'question') {
    return scoreCurrentQuestion(state, players);
  }

  if (input.action === 'next' && state.status === 'reveal') {
    const nextIdx = state.currentIndex + 1;
    if (nextIdx >= state.questions.length) {
      const sorted = [...players].sort((a, b) => b.score - a.score);
      return {
        state: { ...state, status: 'gameover' },
        changed: true,
        gameOver: true,
        winnerUserId: sorted[0]?.userId,
      };
    }
    return {
      state: {
        ...state,
        status: 'question',
        currentIndex: nextIdx,
        answers: {},
        lastPoints: {},
        questionEndsAt: Date.now() + 18_000,
      },
      changed: true,
    };
  }

  return { state, changed: false };
}

function scoreCurrentQuestion(state: BrainState, players: Player[]) {
  const q = state.questions[state.currentIndex];
  const streaks = { ...state.streaks };
  const lastPoints: Record<string, number> = {};

  for (const p of players) {
    const pick = state.answers[p.userId];
    if (q && pick === q.correctIndex) {
      const streak = (streaks[p.userId] || 0) + 1;
      streaks[p.userId] = streak;
      const bonus = Math.min(50, (streak - 1) * 15);
      const pts = 100 + bonus;
      p.score += pts;
      lastPoints[p.userId] = pts;
    } else {
      streaks[p.userId] = 0;
      lastPoints[p.userId] = 0;
    }
  }

  return {
    state: { ...state, status: 'reveal' as const, streaks, lastPoints },
    changed: true,
  };
}
