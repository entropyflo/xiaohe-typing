import { describe, expect, it } from 'vitest';
import { textToTokens } from '@/core/xiaohe';
import {
  buildSessionRecord,
  createTypingState,
  handleDirectKey,
  handleImeInputChange,
} from '@/core/typingEngine';

describe('Typing Engine (typingEngine.ts)', () => {
  it('handles strict mode: blocks on typo, allows Backspace, skips punctuation by default', () => {
    // 双(ul) 拼(pb) ，(skipped) 好(hc)
    const tokens = textToTokens('双拼，好');
    let state = createTypingState(tokens, false, 'direct');

    expect(state.cursor).toBe(0);
    expect(state.status).toBe('idle');

    // Type wrong initial 's' instead of 'u' for 双(ul)
    let out = handleDirectKey(state, 's', 1000, {
      errorMode: 'strict',
      includePunctuation: false,
    });
    expect(out.feedback).toBe('error');
    expect(out.state.cursor).toBe(0);
    expect(out.state.keyStep).toBe(0);
    expect(out.state.errorCount).toBe(1);
    expect(out.state.currentCharHasError).toBe(true);
    state = out.state;

    // Type 'u' then backspace, then 'u' + 'l'
    state = handleDirectKey(state, 'u', 1200, {
      errorMode: 'strict',
      includePunctuation: false,
    }).state;
    expect(state.keyStep).toBe(1);

    state = handleDirectKey(state, 'Backspace', 1300, {
      errorMode: 'strict',
      includePunctuation: false,
    }).state;
    expect(state.keyStep).toBe(0);

    state = handleDirectKey(state, 'u', 1400, {
      errorMode: 'strict',
      includePunctuation: false,
    }).state;
    state = handleDirectKey(state, 'l', 1600, {
      errorMode: 'strict',
      includePunctuation: false,
    }).state;

    expect(state.cursor).toBe(1);
    expect(state.charsCompleted).toBe(1);

    // Type 拼(pb) -> should auto-skip '，' and land on 好 (index 3)
    state = handleDirectKey(state, 'p', 1800, {
      errorMode: 'strict',
      includePunctuation: false,
    }).state;
    state = handleDirectKey(state, 'b', 2000, {
      errorMode: 'strict',
      includePunctuation: false,
    }).state;
    expect(state.tokenResults[2]).toBe('skipped');
    expect(state.cursor).toBe(3);

    // Finish 好(hc)
    state = handleDirectKey(state, 'h', 2200, {
      errorMode: 'strict',
      includePunctuation: false,
    }).state;
    out = handleDirectKey(state, 'c', 2400, {
      errorMode: 'strict',
      includePunctuation: false,
    });
    expect(out.feedback).toBe('completed');
    expect(out.state.status).toBe('finished');
    expect(out.state.charsCompleted).toBe(3);

    const record = buildSessionRecord(out.state, {
      stage: 'drill',
      title: '测试',
      inputMode: 'direct',
    });
    expect(record.cpm).toBeGreaterThan(0);
    expect(record.accuracy).toBeLessThan(100);
    expect(record.finalStats['uang']).toBeDefined();
  });

  it('handles flow mode: advances on error and supports Backspace to previous char', () => {
    const tokens = textToTokens('你好'); // ni(ni), hao(hc)
    let state = createTypingState(tokens, false, 'direct');

    // Type wrong code 'xx' for 你
    state = handleDirectKey(state, 'x', 1000, {
      errorMode: 'flow',
      includePunctuation: false,
    }).state;
    state = handleDirectKey(state, 'x', 1100, {
      errorMode: 'flow',
      includePunctuation: false,
    }).state;

    expect(state.cursor).toBe(1);
    expect(state.tokenResults[0]).toBe('error');
    expect(state.charsCompleted).toBe(0);

    // Backspace goes back to index 0
    state = handleDirectKey(state, 'Backspace', 1200, {
      errorMode: 'flow',
      includePunctuation: false,
    }).state;
    expect(state.cursor).toBe(0);
    expect(state.tokenResults[0]).toBe('pending');
  });

  it('validates mapped punctuation when includePunctuation is enabled', () => {
    const tokens = textToTokens('好，');
    let state = createTypingState(tokens, true, 'direct');

    state = handleDirectKey(state, 'h', 1000, {
      errorMode: 'strict',
      includePunctuation: true,
    }).state;
    state = handleDirectKey(state, 'c', 1100, {
      errorMode: 'strict',
      includePunctuation: true,
    }).state;

    // Now cursor is at '，'
    expect(state.cursor).toBe(1);
    const out = handleDirectKey(state, ',', 1300, {
      errorMode: 'strict',
      includePunctuation: true,
    });
    expect(out.feedback).toBe('completed');
    expect(out.state.status).toBe('finished');
  });

  it('handles OS IME combat mode character comparison and completion', () => {
    const tokens = textToTokens('小鹤双拼');
    let state = createTypingState(tokens, true, 'ime');

    state = handleImeInputChange(state, '小鹤', 1000);
    expect(state.status).toBe('running');
    expect(state.charsCompleted).toBe(2);
    expect(state.tokenResults.slice(0, 2)).toEqual(['correct', 'correct']);

    state = handleImeInputChange(state, '小鹤双拼', 2500);
    expect(state.status).toBe('finished');
    expect(state.charsCompleted).toBe(4);
    expect(state.errorCount).toBe(0);
  });
});
