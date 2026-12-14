import { DRILL_GROUPS, HIGH_FREQ_WORDS } from '@/data/builtinCorpus';
import { textToTokens } from '@/core/xiaohe';
import { getTargetCharCount, repeatShuffledWordsToLength } from '@/core/corpus';
import type { EndCondition, KeyStatRecord, PracticeToken } from '@/types';

export interface WeaknessItem {
  label: string;
  kind: 'key' | 'final';
  score: number;
  errorRate: number;
  avgLatencyMs: number;
  hits: number;
  errors: number;
}

/**
 * Compute ranked weakness list from key or final stats.
 * Higher score = weaker (higher error rate and/or slower than median latency).
 */
export function rankWeaknesses(
  stats: Record<string, KeyStatRecord>,
  kind: 'key' | 'final',
  minSamples = 2
): WeaknessItem[] {
  const entries = Object.entries(stats).filter(
    ([, s]) => s.hits + s.errors >= minSamples
  );
  if (entries.length === 0) return [];

  const latencies = entries
    .map(([, s]) => s.avgLatencyMs)
    .filter((v) => v > 0)
    .sort((a, b) => a - b);
  const medianLatency =
    latencies.length > 0 ? latencies[Math.floor(latencies.length / 2)] : 220;

  return entries
    .map(([label, s]) => {
      const total = s.hits + s.errors;
      const errorRate = total > 0 ? s.errors / total : 0;
      const latencyPenalty = Math.max(0, (s.avgLatencyMs - medianLatency) / 10);
      const score = errorRate * 100 + latencyPenalty;
      return {
        label,
        kind,
        score: Math.round(score * 10) / 10,
        errorRate,
        avgLatencyMs: Math.round(s.avgLatencyMs),
        hits: s.hits,
        errors: s.errors,
      };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * Generate an adaptive practice stream that heavily targets the user's weakest
 * Xiaohe keys and finals.
 */
export function buildAdaptiveWeaknessTokens(
  keyStats: Record<string, KeyStatRecord>,
  finalStats: Record<string, KeyStatRecord>,
  endCondition: EndCondition,
  overrideKeys?: string[]
): { title: string; focusLabels: string[]; tokens: PracticeToken[] } {
  const targetChars = getTargetCharCount(endCondition) || 50;

  const weakKeys =
    overrideKeys && overrideKeys.length > 0
      ? overrideKeys.map((k) => k.toLowerCase())
      : rankWeaknesses(keyStats, 'key', 1)
          .slice(0, 6)
          .map((w) => w.label);

  const weakFinals = rankWeaknesses(finalStats, 'final', 1)
    .slice(0, 6)
    .map((w) => w.label);

  // Fallback for brand-new users with no history yet: target notoriously tricky Xiaohe keys
  const effectiveKeys =
    weakKeys.length > 0 ? weakKeys : ['l', 'k', 's', 'v', 't', 'x'];
  const keySet = new Set(effectiveKeys);
  const finalSet = new Set(weakFinals);

  const wordPool = Array.from(
    new Set([...HIGH_FREQ_WORDS, ...DRILL_GROUPS.flatMap((g) => g.words)])
  );

  // Score each word by how densely it exercises weak keys/finals
  const scoredWords = wordPool.map((word) => {
    const tokens = textToTokens(word);
    let hits = 0;
    for (const t of tokens) {
      if (!t.xiaohe) continue;
      if (keySet.has(t.xiaohe.key1)) hits += 1.2;
      if (keySet.has(t.xiaohe.key2)) hits += 1.5;
      if (finalSet.has(t.xiaohe.final)) hits += 1.5;
    }
    const density = tokens.length > 0 ? hits / tokens.length : 0;
    return { word, density };
  });

  scoredWords.sort((a, b) => b.density - a.density);
  const topWords = scoredWords
    .filter((w) => w.density > 0)
    .slice(0, 45)
    .map((w) => w.word);

  const source = topWords.length >= 10 ? topWords : HIGH_FREQ_WORDS;
  const text = repeatShuffledWordsToLength(source, targetChars);

  const focusLabels = effectiveKeys.map((k) => k.toUpperCase());
  const title =
    weakKeys.length > 0
      ? `薄弱键强化 (${focusLabels.slice(0, 5).join(' · ')})`
      : '高频难点键推荐强化 (L · K · S · V · T · X)';

  return {
    title,
    focusLabels,
    tokens: textToTokens(text),
  };
}
