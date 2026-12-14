import {
  aggregateKeyAndFinalStats,
  buildTimeline,
  computeSummaryMetrics,
  type RawKeyEvent,
} from '@/core/metrics';
import type {
  ErrorMode,
  InputMode,
  PracticeStage,
  PracticeToken,
  SessionRecord,
} from '@/types';

export type TokenResult = 'pending' | 'correct' | 'error' | 'skipped';

export interface TypingState {
  status: 'idle' | 'running' | 'finished';
  tokens: PracticeToken[];
  tokenResults: TokenResult[];
  cursor: number;
  keyStep: 0 | 1;
  typedKey1: string | null;
  key1WasWrong: boolean;
  currentCharHasError: boolean;
  lastErrorKey: string | null;
  lastErrorTick: number;
  startTimeMs: number | null;
  endTimeMs: number | null;
  lastKeyTimeMs: number | null;
  totalKeystrokes: number;
  correctKeystrokes: number;
  errorCount: number;
  charsCompleted: number;
  events: RawKeyEvent[];
  imeInput: string;
}

export interface DirectKeyOptions {
  errorMode: ErrorMode;
  includePunctuation: boolean;
}

export interface DirectKeyOutcome {
  state: TypingState;
  feedback: 'none' | 'correct' | 'error' | 'completed';
}

function advanceCursor(
  tokens: PracticeToken[],
  tokenResults: TokenResult[],
  fromIndex: number,
  includePunctuation: boolean
): { cursor: number; tokenResults: TokenResult[] } {
  const results = [...tokenResults];
  let idx = fromIndex;
  while (idx < tokens.length) {
    const tok = tokens[idx];
    if (tok.kind === 'hanzi') break;
    if (tok.kind === 'punctuation' && includePunctuation) break;
    results[idx] = 'skipped';
    idx++;
  }
  return { cursor: idx, tokenResults: results };
}

export function createTypingState(
  tokens: PracticeToken[],
  includePunctuation: boolean,
  inputMode: InputMode = 'direct'
): TypingState {
  const initialResults: TokenResult[] = tokens.map(() => 'pending');
  const { cursor, tokenResults } =
    inputMode === 'direct'
      ? advanceCursor(tokens, initialResults, 0, includePunctuation)
      : { cursor: 0, tokenResults: initialResults };

  return {
    status: 'idle',
    tokens,
    tokenResults,
    cursor,
    keyStep: 0,
    typedKey1: null,
    key1WasWrong: false,
    currentCharHasError: false,
    lastErrorKey: null,
    lastErrorTick: 0,
    startTimeMs: null,
    endTimeMs: null,
    lastKeyTimeMs: null,
    totalKeystrokes: 0,
    correctKeystrokes: 0,
    errorCount: 0,
    charsCompleted: 0,
    events: [],
    imeInput: '',
  };
}

export function handleDirectKey(
  state: TypingState,
  rawKey: string,
  nowMs: number,
  options: DirectKeyOptions
): DirectKeyOutcome {
  if (state.status === 'finished' || state.cursor >= state.tokens.length) {
    return { state, feedback: 'none' };
  }

  // Handle Backspace
  if (rawKey === 'Backspace') {
    if (state.keyStep === 1) {
      return {
        state: {
          ...state,
          keyStep: 0,
          typedKey1: null,
          key1WasWrong: false,
          currentCharHasError: false,
        },
        feedback: 'none',
      };
    }

    if (options.errorMode === 'flow' && state.cursor > 0) {
      let prevIdx = state.cursor - 1;
      while (prevIdx >= 0 && state.tokenResults[prevIdx] === 'skipped') {
        prevIdx--;
      }
      if (prevIdx >= 0) {
        const nextResults = [...state.tokenResults];
        const wasCorrect = nextResults[prevIdx] === 'correct';
        nextResults[prevIdx] = 'pending';
        return {
          state: {
            ...state,
            cursor: prevIdx,
            tokenResults: nextResults,
            keyStep: 0,
            typedKey1: null,
            key1WasWrong: false,
            currentCharHasError: false,
            charsCompleted: wasCorrect
              ? Math.max(0, state.charsCompleted - 1)
              : state.charsCompleted,
          },
          feedback: 'none',
        };
      }
    }
    return { state, feedback: 'none' };
  }

  if (rawKey.length !== 1) {
    return { state, feedback: 'none' };
  }

  const tok = state.tokens[state.cursor];
  const pressedLower = rawKey.toLowerCase();

  // Punctuation token (only reachable when includePunctuation === true)
  if (tok.kind === 'punctuation') {
    const expected = tok.mappedPunctuationKey;
    const isMatch = rawKey === expected || pressedLower === expected || rawKey === tok.char;
    const startTimeMs = state.startTimeMs ?? nowMs;
    const latencyMs = state.lastKeyTimeMs ? nowMs - state.lastKeyTimeMs : undefined;

    if (isMatch) {
      const nextResults = [...state.tokenResults];
      nextResults[state.cursor] = 'correct';
      const advanced = advanceCursor(
        state.tokens,
        nextResults,
        state.cursor + 1,
        options.includePunctuation
      );
      const finished = advanced.cursor >= state.tokens.length;
      const nextEvents: RawKeyEvent[] = [
        ...state.events,
        { timestampMs: nowMs, correct: true, charCompleted: true, latencyMs },
      ];
      return {
        state: {
          ...state,
          status: finished ? 'finished' : 'running',
          startTimeMs,
          endTimeMs: finished ? nowMs : null,
          lastKeyTimeMs: nowMs,
          cursor: advanced.cursor,
          tokenResults: advanced.tokenResults,
          currentCharHasError: false,
          totalKeystrokes: state.totalKeystrokes + 1,
          correctKeystrokes: state.correctKeystrokes + 1,
          charsCompleted: state.charsCompleted + 1,
          events: nextEvents,
        },
        feedback: finished ? 'completed' : 'correct',
      };
    }

    const nextEvents: RawKeyEvent[] = [
      ...state.events,
      { timestampMs: nowMs, correct: false },
    ];
    if (options.errorMode === 'strict') {
      return {
        state: {
          ...state,
          status: 'running',
          startTimeMs,
          currentCharHasError: true,
          lastErrorKey: pressedLower,
          lastErrorTick: state.lastErrorTick + 1,
          totalKeystrokes: state.totalKeystrokes + 1,
          errorCount: state.errorCount + 1,
          events: nextEvents,
        },
        feedback: 'error',
      };
    } else {
      const nextResults = [...state.tokenResults];
      nextResults[state.cursor] = 'error';
      const advanced = advanceCursor(
        state.tokens,
        nextResults,
        state.cursor + 1,
        options.includePunctuation
      );
      const finished = advanced.cursor >= state.tokens.length;
      return {
        state: {
          ...state,
          status: finished ? 'finished' : 'running',
          startTimeMs,
          endTimeMs: finished ? nowMs : null,
          lastKeyTimeMs: nowMs,
          cursor: advanced.cursor,
          tokenResults: advanced.tokenResults,
          currentCharHasError: false,
          lastErrorKey: pressedLower,
          lastErrorTick: state.lastErrorTick + 1,
          totalKeystrokes: state.totalKeystrokes + 1,
          errorCount: state.errorCount + 1,
          events: nextEvents,
        },
        feedback: finished ? 'completed' : 'error',
      };
    }
  }

  // Hanzi token in Direct Shuangpin mode: accept only a-z
  if (!tok.xiaohe || !/^[a-z]$/.test(pressedLower)) {
    return { state, feedback: 'none' };
  }

  const startTimeMs = state.startTimeMs ?? nowMs;
  const latencyMs = state.lastKeyTimeMs ? nowMs - state.lastKeyTimeMs : undefined;
  const expectedKey = state.keyStep === 0 ? tok.xiaohe.key1 : tok.xiaohe.key2;
  const targetFinal = state.keyStep === 1 ? tok.xiaohe.final : undefined;
  const isCorrect = pressedLower === expectedKey;

  if (isCorrect) {
    if (state.keyStep === 0) {
      const nextEvents: RawKeyEvent[] = [
        ...state.events,
        {
          timestampMs: nowMs,
          correct: true,
          targetKey: expectedKey,
          latencyMs,
        },
      ];
      return {
        state: {
          ...state,
          status: 'running',
          startTimeMs,
          lastKeyTimeMs: nowMs,
          keyStep: 1,
          typedKey1: pressedLower,
          key1WasWrong: false,
          currentCharHasError: false,
          totalKeystrokes: state.totalKeystrokes + 1,
          correctKeystrokes: state.correctKeystrokes + 1,
          events: nextEvents,
        },
        feedback: 'correct',
      };
    } else {
      // Completing 2nd key of Hanzi
      const nextResults = [...state.tokenResults];
      const charIsCorrect = !state.key1WasWrong;
      nextResults[state.cursor] = charIsCorrect ? 'correct' : 'error';
      const advanced = advanceCursor(
        state.tokens,
        nextResults,
        state.cursor + 1,
        options.includePunctuation
      );
      const finished = advanced.cursor >= state.tokens.length;
      const nextEvents: RawKeyEvent[] = [
        ...state.events,
        {
          timestampMs: nowMs,
          correct: true,
          charCompleted: charIsCorrect,
          targetKey: expectedKey,
          targetFinal,
          latencyMs,
        },
      ];
      return {
        state: {
          ...state,
          status: finished ? 'finished' : 'running',
          startTimeMs,
          endTimeMs: finished ? nowMs : null,
          lastKeyTimeMs: nowMs,
          cursor: advanced.cursor,
          tokenResults: advanced.tokenResults,
          keyStep: 0,
          typedKey1: null,
          key1WasWrong: false,
          currentCharHasError: false,
          totalKeystrokes: state.totalKeystrokes + 1,
          correctKeystrokes: state.correctKeystrokes + 1,
          charsCompleted: charIsCorrect
            ? state.charsCompleted + 1
            : state.charsCompleted,
          events: nextEvents,
        },
        feedback: finished ? 'completed' : 'correct',
      };
    }
  }

  // Wrong key pressed
  const errorEvent: RawKeyEvent = {
    timestampMs: nowMs,
    correct: false,
    targetKey: expectedKey,
    targetFinal,
  };
  const nextEvents = [...state.events, errorEvent];

  if (options.errorMode === 'strict') {
    return {
      state: {
        ...state,
        status: 'running',
        startTimeMs,
        currentCharHasError: true,
        lastErrorKey: pressedLower,
        lastErrorTick: state.lastErrorTick + 1,
        totalKeystrokes: state.totalKeystrokes + 1,
        errorCount: state.errorCount + 1,
        events: nextEvents,
      },
      feedback: 'error',
    };
  }

  // Flow mode: do not block rhythm
  if (state.keyStep === 0) {
    return {
      state: {
        ...state,
        status: 'running',
        startTimeMs,
        lastKeyTimeMs: nowMs,
        keyStep: 1,
        typedKey1: pressedLower,
        key1WasWrong: true,
        currentCharHasError: true,
        lastErrorKey: pressedLower,
        lastErrorTick: state.lastErrorTick + 1,
        totalKeystrokes: state.totalKeystrokes + 1,
        errorCount: state.errorCount + 1,
        events: nextEvents,
      },
      feedback: 'error',
    };
  } else {
    const nextResults = [...state.tokenResults];
    nextResults[state.cursor] = 'error';
    const advanced = advanceCursor(
      state.tokens,
      nextResults,
      state.cursor + 1,
      options.includePunctuation
    );
    const finished = advanced.cursor >= state.tokens.length;
    return {
      state: {
        ...state,
        status: finished ? 'finished' : 'running',
        startTimeMs,
        endTimeMs: finished ? nowMs : null,
        lastKeyTimeMs: nowMs,
        cursor: advanced.cursor,
        tokenResults: advanced.tokenResults,
        keyStep: 0,
        typedKey1: null,
        key1WasWrong: false,
        currentCharHasError: false,
        lastErrorKey: pressedLower,
        lastErrorTick: state.lastErrorTick + 1,
        totalKeystrokes: state.totalKeystrokes + 1,
        errorCount: state.errorCount + 1,
        events: nextEvents,
      },
      feedback: finished ? 'completed' : 'error',
    };
  }
}

/**
 * OS IME Combat Mode update handler (called on committed text change).
 */
export function handleImeInputChange(
  state: TypingState,
  nextText: string,
  nowMs: number
): TypingState {
  if (state.status === 'finished') return state;

  const chars = Array.from(nextText);
  const startTimeMs =
    state.startTimeMs ?? (chars.length > 0 ? nowMs : null);
  const prevLen = Array.from(state.imeInput).length;

  const nextResults: TokenResult[] = state.tokens.map((tok, idx) => {
    if (idx >= chars.length) return 'pending';
    return chars[idx] === tok.char ? 'correct' : 'error';
  });

  let charsCompleted = 0;
  let errorCount = 0;
  for (let i = 0; i < Math.min(chars.length, state.tokens.length); i++) {
    if (nextResults[i] === 'correct') charsCompleted++;
    else errorCount++;
  }

  const nextEvents = [...state.events];
  if (chars.length > prevLen) {
    for (let i = prevLen; i < Math.min(chars.length, state.tokens.length); i++) {
      const ok = nextResults[i] === 'correct';
      const tok = state.tokens[i];
      nextEvents.push({
        timestampMs: nowMs,
        correct: ok,
        charCompleted: ok,
        targetKey: tok.xiaohe?.key2,
        targetFinal: tok.xiaohe?.final,
      });
    }
  }

  const finished = chars.length >= state.tokens.length && state.tokens.length > 0;

  return {
    ...state,
    status: finished ? 'finished' : chars.length > 0 ? 'running' : state.status,
    startTimeMs,
    endTimeMs: finished ? nowMs : null,
    lastKeyTimeMs: nowMs,
    cursor: Math.min(chars.length, state.tokens.length),
    tokenResults: nextResults,
    imeInput: nextText,
    charsCompleted,
    errorCount,
    totalKeystrokes: Math.max(state.totalKeystrokes, chars.length),
    correctKeystrokes: charsCompleted,
    events: nextEvents,
  };
}

export function finishTypingSession(
  state: TypingState,
  nowMs: number
): TypingState {
  if (state.status === 'finished') return state;
  return {
    ...state,
    status: 'finished',
    startTimeMs: state.startTimeMs ?? nowMs,
    endTimeMs: nowMs,
  };
}

export function buildSessionRecord(
  state: TypingState,
  meta: { stage: PracticeStage; title: string; inputMode: InputMode }
): SessionRecord {
  const start = state.startTimeMs ?? Date.now();
  const end = state.endTimeMs ?? Date.now();
  const durationMs = Math.max(500, end - start);

  const summary = computeSummaryMetrics({
    charsCompleted: state.charsCompleted,
    correctKeystrokes: state.correctKeystrokes,
    totalKeystrokes: state.totalKeystrokes,
    durationMs,
  });

  const timeline = buildTimeline(state.events, start, end);
  const { keyStats, finalStats } = aggregateKeyAndFinalStats(state.events);

  return {
    id: `session-${end}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: end,
    stage: meta.stage,
    title: meta.title,
    inputMode: meta.inputMode,
    cpm: summary.cpm,
    kps: summary.kps,
    accuracy: summary.accuracy,
    durationSec: summary.durationSec,
    charsCompleted: state.charsCompleted,
    totalKeystrokes: state.totalKeystrokes,
    errorCount: state.errorCount,
    timeline,
    keyStats,
    finalStats,
  };
}
