import { useState } from 'react';
import {
  FINGER_ZONE_LABELS,
  KEYBOARD_ROWS,
  XIAOHE_KEY_INFO,
} from '@/core/xiaohe';
import type { FingerZone, KeyStatRecord } from '@/types';

interface VirtualKeyboardProps {
  mode: 'practice' | 'heatmap';
  activeKey?: string | null;
  activeStep?: 0 | 1;
  errorKey?: string | null;
  errorTick?: number;
  showNextKey?: boolean;
  showFingerZones?: boolean;
  keyStats?: Record<string, KeyStatRecord>;
  heatmapMetric?: 'latency' | 'errorRate';
  compact?: boolean;
}

const FINGER_COLORS: Record<FingerZone, string> = {
  'left-pinky': '#e07a5f',
  'left-ring': '#f2cc8f',
  'left-middle': '#81b29a',
  'left-index': '#5bc0be',
  'right-index': '#74a9cf',
  'right-middle': '#81b29a',
  'right-ring': '#f2cc8f',
  'right-pinky': '#e07a5f',
};

function getHeatmapStyle(
  stat: KeyStatRecord | undefined,
  metric: 'latency' | 'errorRate'
): { bg: string; border: string; badgeText: string } | null {
  if (!stat || stat.hits + stat.errors === 0) return null;

  const total = stat.hits + stat.errors;
  const errRate = stat.errors / total;

  let intensity = 0; // 0 = great (green), 0.5 = mid (amber), 1 = weak (red)
  if (metric === 'errorRate') {
    intensity = Math.min(1, errRate / 0.25);
  } else {
    // 140ms -> 0, 500ms+ -> 1
    const lat = stat.avgLatencyMs || 220;
    intensity = Math.max(0, Math.min(1, (lat - 140) / 360));
  }

  let bg = 'rgba(112, 194, 134, 0.22)';
  let border = 'rgba(112, 194, 134, 0.55)';
  if (intensity > 0.65) {
    bg = 'rgba(224, 93, 93, 0.28)';
    border = 'rgba(224, 93, 93, 0.72)';
  } else if (intensity > 0.32) {
    bg = 'rgba(226, 183, 20, 0.24)';
    border = 'rgba(226, 183, 20, 0.65)';
  }

  const badgeText =
    metric === 'errorRate'
      ? `${Math.round(errRate * 100)}%`
      : stat.avgLatencyMs > 0
      ? `${stat.avgLatencyMs}ms`
      : '-';

  return { bg, border, badgeText };
}

const ROW_OFFSETS = ['pl-0', 'pl-4 sm:pl-7', 'pl-9 sm:pl-14'];

export function VirtualKeyboard({
  mode,
  activeKey = null,
  activeStep = 0,
  errorKey = null,
  showNextKey = true,
  showFingerZones = true,
  keyStats = {},
  heatmapMetric = 'latency',
  compact = false,
}: VirtualKeyboardProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const hoveredInfo = hoveredKey ? XIAOHE_KEY_INFO[hoveredKey] : null;
  const hoveredStat = hoveredKey ? keyStats[hoveredKey] : undefined;

  return (
    <div className="w-full max-w-3xl mx-auto select-none">
      <div className="flex flex-col gap-1.5 sm:gap-2">
        {KEYBOARD_ROWS.map((row, rowIdx) => (
          <div
            key={rowIdx}
            className={`flex items-center gap-1.5 sm:gap-2 ${ROW_OFFSETS[rowIdx]}`}
          >
            {row.map((k) => {
              const info = XIAOHE_KEY_INFO[k];
              const isTarget =
                mode === 'practice' && showNextKey && activeKey === k;
              const isError = mode === 'practice' && errorKey === k;
              const stat = keyStats[k];
              const heat =
                mode === 'heatmap'
                  ? getHeatmapStyle(stat, heatmapMetric)
                  : null;

              let bgColor = 'var(--bg-key)';
              let borderColor = 'var(--border-subtle)';
              let textColor = 'var(--text-main)';

              if (mode === 'heatmap' && heat) {
                bgColor = heat.bg;
                borderColor = heat.border;
              } else if (isError) {
                bgColor = 'var(--error-soft)';
                borderColor = 'var(--error)';
                textColor = 'var(--error)';
              } else if (isTarget) {
                bgColor =
                  activeStep === 0
                    ? 'var(--accent-soft)'
                    : 'var(--accent-secondary-soft)';
                borderColor =
                  activeStep === 0
                    ? 'var(--accent)'
                    : 'var(--accent-secondary)';
                textColor =
                  activeStep === 0
                    ? 'var(--accent)'
                    : 'var(--accent-secondary)';
              }

              return (
                <div
                  key={k}
                  onMouseEnter={() => setHoveredKey(k)}
                  onMouseLeave={() => setHoveredKey(null)}
                  className={`relative flex-1 max-w-[68px] ${
                    compact ? 'h-12 sm:h-13' : 'h-13 sm:h-15'
                  } rounded-xl border px-1.5 py-1 flex flex-col justify-between transition-all duration-100 ${
                    isTarget ? 'scale-[1.04] shadow-sm' : ''
                  }`}
                  style={{
                    backgroundColor: bgColor,
                    borderColor,
                    color: textColor,
                  }}
                >
                  {/* Top row: Key letter + compound initial (zh/ch/sh) or heatmap stat */}
                  <div className="flex items-start justify-between leading-none">
                    <span className="font-mono-code text-xs sm:text-sm font-semibold uppercase">
                      {k}
                    </span>
                    {mode === 'heatmap' && heat ? (
                      <span
                        className="font-mono-code text-[9px] sm:text-[10px] font-medium"
                        style={{ color: 'var(--text-main)' }}
                      >
                        {heat.badgeText}
                      </span>
                    ) : info.initial ? (
                      <span
                        className="font-mono-code text-[10px] font-bold px-1 rounded"
                        style={{
                          color: 'var(--error)',
                          backgroundColor: 'var(--error-soft)',
                        }}
                      >
                        {info.initial}
                      </span>
                    ) : null}
                  </div>

                  {/* Bottom row: Xiaohe finals (stack neatly when 2 long finals like iang/uang) */}
                  <div
                    className={`font-mono-code text-right ${
                      info.finals.length > 1
                        ? 'text-[8.5px] sm:text-[9px] leading-[1.1] flex flex-col items-end'
                        : 'text-[9.5px] sm:text-[10.5px] leading-tight'
                    }`}
                    style={{
                      color: isTarget ? textColor : 'var(--text-muted)',
                    }}
                  >
                    {info.finals.map((f) => (
                      <span key={f}>{f}</span>
                    ))}
                  </div>

                  {/* Optional finger zone indicator strip */}
                  {mode === 'practice' && showFingerZones && (
                    <span
                      className="absolute bottom-0.5 left-2 right-2 h-[2px] rounded-full opacity-45"
                      style={{ backgroundColor: FINGER_COLORS[info.finger] }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Hover detail bar in heatmap mode */}
      {mode === 'heatmap' && (
        <div
          className="mt-3 h-7 flex items-center justify-between px-3 rounded-lg text-xs"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--text-muted)',
          }}
        >
          {hoveredInfo ? (
            <>
              <div className="flex items-center gap-2">
                <span
                  className="font-mono-code font-bold uppercase"
                  style={{ color: 'var(--text-main)' }}
                >
                  {hoveredInfo.key}
                </span>
                <span>
                  {hoveredInfo.initial ? `声母 ${hoveredInfo.initial} · ` : ''}
                  韵母 {hoveredInfo.finals.join(' / ')}
                </span>
                <span className="opacity-70">({FINGER_ZONE_LABELS[hoveredInfo.finger]})</span>
              </div>
              <div className="font-mono-code flex items-center gap-3">
                {hoveredStat ? (
                  <>
                    <span>命中 {hoveredStat.hits}</span>
                    <span>错键 {hoveredStat.errors}</span>
                    <span>
                      均耗 {hoveredStat.avgLatencyMs > 0 ? `${hoveredStat.avgLatencyMs}ms` : '-'}
                    </span>
                  </>
                ) : (
                  <span>暂无击键数据</span>
                )}
              </div>
            </>
          ) : (
            <span>悬停任意按键查看该键韵母、平均耗时与错键统计</span>
          )}
        </div>
      )}
    </div>
  );
}
