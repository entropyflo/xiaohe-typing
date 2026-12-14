import type { KeyStatRecord, TimelineBucket } from '@/types';

export interface RawKeyEvent {
  timestampMs: number;
  correct: boolean;
  charCompleted?: boolean;
  targetKey?: string;
  targetFinal?: string;
  latencyMs?: number;
}

/**
 * Compute CPM (Characters Per Minute), KPS (Keystrokes Per Second), and Accuracy %.
 */
export function computeSummaryMetrics(params: {
  charsCompleted: number;
  correctKeystrokes: number;
  totalKeystrokes: number;
  durationMs: number;
}): { cpm: number; kps: number; accuracy: number; durationSec: number } {
  const durationSec = Math.max(0.5, params.durationMs / 1000);
  const minutes = durationSec / 60;
  const cpm = Math.round(params.charsCompleted / minutes);
  const kps = Math.round((params.totalKeystrokes / durationSec) * 10) / 10;
  const accuracy =
    params.totalKeystrokes > 0
      ? Math.round((params.correctKeystrokes / params.totalKeystrokes) * 1000) / 10
      : 100;

  return {
    cpm: Number.isFinite(cpm) ? cpm : 0,
    kps: Number.isFinite(kps) ? kps : 0,
    accuracy: Number.isFinite(accuracy) ? accuracy : 100,
    durationSec: Math.round(durationSec * 10) / 10,
  };
}

/**
 * Bucket events over time to render a clean speed & error curve.
 */
export function buildTimeline(
  events: RawKeyEvent[],
  startTimeMs: number,
  endTimeMs: number
): TimelineBucket[] {
  const totalSec = Math.max(1, Math.ceil((endTimeMs - startTimeMs) / 1000));
  const step = totalSec <= 20 ? 2 : totalSec <= 60 ? 3 : 5;
  const buckets: TimelineBucket[] = [];

  for (let sec = step; sec <= totalSec + step - 1; sec += step) {
    const clampedSec = Math.min(sec, totalSec);
    const windowStart = startTimeMs + Math.max(0, clampedSec - step) * 1000;
    const windowEnd = startTimeMs + clampedSec * 1000;
    const windowDurationSec = Math.max(1, (windowEnd - windowStart) / 1000);

    let charsInWindow = 0;
    let errorsInWindow = 0;
    for (const ev of events) {
      if (ev.timestampMs >= windowStart && ev.timestampMs <= windowEnd) {
        if (ev.charCompleted) charsInWindow++;
        if (!ev.correct) errorsInWindow++;
      }
    }

    const cpm = Math.round((charsInWindow / windowDurationSec) * 60);
    buckets.push({
      second: clampedSec,
      cpm,
      errors: errorsInWindow,
    });

    if (clampedSec >= totalSec) break;
  }

  return buckets;
}

/**
 * Aggregate per-key and per-final hit counts, error counts, and mean latency.
 */
export function aggregateKeyAndFinalStats(events: RawKeyEvent[]): {
  keyStats: Record<string, KeyStatRecord>;
  finalStats: Record<string, KeyStatRecord>;
} {
  const keyAcc: Record<string, { hits: number; errors: number; latencySum: number; latencyCount: number }> = {};
  const finalAcc: Record<string, { hits: number; errors: number; latencySum: number; latencyCount: number }> = {};

  const record = (
    map: typeof keyAcc,
    label: string | undefined,
    correct: boolean,
    latencyMs: number | undefined
  ) => {
    if (!label) return;
    if (!map[label]) {
      map[label] = { hits: 0, errors: 0, latencySum: 0, latencyCount: 0 };
    }
    if (correct) {
      map[label].hits++;
      if (latencyMs !== undefined && latencyMs > 15 && latencyMs < 4500) {
        map[label].latencySum += latencyMs;
        map[label].latencyCount++;
      }
    } else {
      map[label].errors++;
    }
  };

  for (const ev of events) {
    record(keyAcc, ev.targetKey, ev.correct, ev.latencyMs);
    record(finalAcc, ev.targetFinal, ev.correct, ev.latencyMs);
  }

  const finalize = (map: typeof keyAcc): Record<string, KeyStatRecord> => {
    const out: Record<string, KeyStatRecord> = {};
    for (const [k, v] of Object.entries(map)) {
      out[k] = {
        hits: v.hits,
        errors: v.errors,
        avgLatencyMs:
          v.latencyCount > 0 ? Math.round(v.latencySum / v.latencyCount) : 0,
      };
    }
    return out;
  };

  return {
    keyStats: finalize(keyAcc),
    finalStats: finalize(finalAcc),
  };
}

/**
 * Merge session stats into persistent cumulative stats using weighted average.
 */
export function mergeKeyStats(
  existing: Record<string, KeyStatRecord>,
  incoming: Record<string, KeyStatRecord>
): Record<string, KeyStatRecord> {
  const merged: Record<string, KeyStatRecord> = { ...existing };

  for (const [k, inc] of Object.entries(incoming)) {
    const prev = merged[k];
    if (!prev) {
      merged[k] = { ...inc };
      continue;
    }
    const totalHits = prev.hits + inc.hits;
    const totalErrors = prev.errors + inc.errors;

    let avgLatencyMs = prev.avgLatencyMs;
    if (inc.avgLatencyMs > 0) {
      if (prev.avgLatencyMs <= 0) {
        avgLatencyMs = inc.avgLatencyMs;
      } else {
        // Exponentially favor recent speed slightly while retaining history
        const weight = Math.min(0.45, inc.hits / Math.max(1, totalHits) + 0.15);
        avgLatencyMs = Math.round(
          prev.avgLatencyMs * (1 - weight) + inc.avgLatencyMs * weight
        );
      }
    }

    merged[k] = {
      hits: totalHits,
      errors: totalErrors,
      avgLatencyMs,
    };
  }

  return merged;
}
