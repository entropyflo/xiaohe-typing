import { describe, expect, it } from 'vitest';
import { buildAdaptiveWeaknessTokens, rankWeaknesses } from '@/core/adaptive';
import type { KeyStatRecord } from '@/types';

describe('Adaptive Weakness Engine (adaptive.ts)', () => {
  it('ranks keys with high error rate and high latency at the top', () => {
    const stats: Record<string, KeyStatRecord> = {
      a: { hits: 50, errors: 0, avgLatencyMs: 140 },
      e: { hits: 50, errors: 1, avgLatencyMs: 160 },
      l: { hits: 20, errors: 8, avgLatencyMs: 420 },
      k: { hits: 30, errors: 5, avgLatencyMs: 360 },
    };

    const ranked = rankWeaknesses(stats, 'key', 2);
    expect(ranked[0].label).toBe('l');
    expect(ranked[1].label).toBe('k');
    expect(ranked[ranked.length - 1].label).toBe('a');
  });

  it('generates practice tokens densely targeting weak keys', () => {
    const keyStats: Record<string, KeyStatRecord> = {
      l: { hits: 10, errors: 5, avgLatencyMs: 480 },
      k: { hits: 10, errors: 4, avgLatencyMs: 410 },
      a: { hits: 40, errors: 0, avgLatencyMs: 130 },
    };

    const result = buildAdaptiveWeaknessTokens(
      keyStats,
      {},
      { type: 'length', count: 30 }
    );

    expect(result.tokens.length).toBeGreaterThanOrEqual(30);
    const hitWeakCount = result.tokens.filter(
      (t) =>
        t.xiaohe &&
        (t.xiaohe.key1 === 'l' ||
          t.xiaohe.key2 === 'l' ||
          t.xiaohe.key1 === 'k' ||
          t.xiaohe.key2 === 'k')
    ).length;

    // Weak keys should appear heavily in the generated drill
    expect(hitWeakCount).toBeGreaterThanOrEqual(12);
  });
});
