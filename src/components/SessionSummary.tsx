import { useState } from 'react';
import {
  ArrowRight,
  Award,
  Flame,
  RotateCcw,
} from 'lucide-react';
import { rankWeaknesses } from '@/core/adaptive';
import { VirtualKeyboard } from '@/components/VirtualKeyboard';
import type { SessionRecord } from '@/types';

interface SessionSummaryProps {
  session: SessionRecord;
  onRetry: () => void;
  onNext: () => void;
  onPracticeWeakKeys: (weakKeys: string[]) => void;
}

export function SessionSummary({
  session,
  onRetry,
  onNext,
  onPracticeWeakKeys,
}: SessionSummaryProps) {
  const [heatmapMetric, setHeatmapMetric] = useState<'latency' | 'errorRate'>(
    'latency'
  );

  const weakKeys = rankWeaknesses(session.keyStats, 'key', 1).slice(0, 5);
  const weakFinals = rankWeaknesses(session.finalStats, 'final', 1).slice(0, 5);

  // SVG Speed Chart computation
  const pts = session.timeline;
  const maxCpm = Math.max(40, ...pts.map((p) => p.cpm));
  const chartW = 560;
  const chartH = 140;
  const padX = 28;
  const padY = 18;

  const polylinePoints =
    pts.length > 1
      ? pts
          .map((p, idx) => {
            const x =
              padX + (idx / (pts.length - 1)) * (chartW - padX * 2);
            const y =
              chartH - padY - (p.cpm / maxCpm) * (chartH - padY * 2);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ')
      : '';

  return (
    <div className="w-full max-w-4xl mx-auto px-6 py-4 space-y-6">
      {/* Top summary hero card */}
      <div
        className="rounded-2xl border p-6"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">本次练习复盘</h2>
              {session.isPB && (
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent)',
                  }}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>新纪录 PB</span>
                </span>
              )}
            </div>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {session.title} ·{' '}
              {session.inputMode === 'direct' ? '英文直打双拼' : '系统输入法实战'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRetry}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-main)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>再来一次</span>
            </button>
            <button
              type="button"
              onClick={onNext}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-opacity cursor-pointer hover:opacity-90"
              style={{
                backgroundColor: 'var(--accent)',
                color: '#111318',
              }}
            >
              <span>下一组</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 4 Key metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <MetricCard
            label="平均字速"
            value={`${session.cpm}`}
            unit="字/分"
            accent
          />
          <MetricCard
            label="准确率"
            value={`${session.accuracy}%`}
            unit={`错 ${session.errorCount} 次`}
          />
          <MetricCard
            label="击键速度"
            value={`${session.kps}`}
            unit="键/秒"
          />
          <MetricCard
            label="完成字数"
            value={`${session.charsCompleted}`}
            unit={`用时 ${session.durationSec}s`}
          />
        </div>

        {/* Speed Curve SVG */}
        {pts.length > 1 && (
          <div
            className="rounded-xl p-4 border"
            style={{
              backgroundColor: 'var(--bg-main)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center justify-between text-xs mb-2">
              <span style={{ color: 'var(--text-muted)' }}>
                全程字速曲线 (CPM)
              </span>
              <span className="font-mono-code" style={{ color: 'var(--text-muted)' }}>
                峰值 {maxCpm} 字/分
              </span>
            </div>
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-36 overflow-visible"
            >
              {/* Horizontal reference lines */}
              {[0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = chartH - padY - ratio * (chartH - padY * 2);
                return (
                  <g key={ratio}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={chartW - padX}
                      y2={y}
                      stroke="var(--border-subtle)"
                      strokeDasharray="3 4"
                      strokeWidth="1"
                    />
                  </g>
                );
              })}

              {/* Speed polyline */}
              <polyline
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />

              {/* Data points + error markers */}
              {pts.map((p, idx) => {
                const x =
                  padX + (idx / (pts.length - 1)) * (chartW - padX * 2);
                const y =
                  chartH - padY - (p.cpm / maxCpm) * (chartH - padY * 2);
                return (
                  <g key={idx}>
                    <circle
                      cx={x}
                      cy={y}
                      r={p.errors > 0 ? 4 : 2.5}
                      fill={p.errors > 0 ? 'var(--error)' : 'var(--accent)'}
                    />
                    {(idx === 0 ||
                      idx === pts.length - 1 ||
                      idx === Math.floor(pts.length / 2)) && (
                      <text
                        x={x}
                        y={chartH - 2}
                        textAnchor="middle"
                        fontSize="10"
                        fill="var(--text-muted)"
                      >
                        {p.second}s
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>

      {/* Heatmap & Weak Finals Diagnosis */}
      {Object.keys(session.keyStats).length > 0 && (
        <div
          className="rounded-2xl border p-6 space-y-5"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">本次小鹤键位热力图与薄弱诊断</h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                绿色表示流畅熟练，黄色表示略有思考停顿，红色表示需要重点强化
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div
                className="flex items-center p-0.5 rounded-lg text-xs"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <button
                  type="button"
                  onClick={() => setHeatmapMetric('latency')}
                  className="px-2.5 py-1 rounded-md cursor-pointer"
                  style={
                    heatmapMetric === 'latency'
                      ? { backgroundColor: 'var(--bg-elevated)', color: 'var(--accent)' }
                      : { color: 'var(--text-muted)' }
                  }
                >
                  按耗时
                </button>
                <button
                  type="button"
                  onClick={() => setHeatmapMetric('errorRate')}
                  className="px-2.5 py-1 rounded-md cursor-pointer"
                  style={
                    heatmapMetric === 'errorRate'
                      ? { backgroundColor: 'var(--bg-elevated)', color: 'var(--accent)' }
                      : { color: 'var(--text-muted)' }
                  }
                >
                  按错率
                </button>
              </div>

              {weakKeys.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onPracticeWeakKeys(weakKeys.map((w) => w.label))
                  }
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--error-soft)',
                    color: 'var(--error)',
                  }}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>一键强化本次薄弱键</span>
                </button>
              )}
            </div>
          </div>

          <VirtualKeyboard
            mode="heatmap"
            keyStats={session.keyStats}
            heatmapMetric={heatmapMetric}
            compact
          />

          {/* Top weak finals badges */}
          {weakFinals.length > 0 && (
            <div className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>
                本次最需提速的韵母 Top 5：
              </div>
              <div className="flex flex-wrap gap-2">
                {weakFinals.map((wf) => (
                  <div
                    key={wf.label}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-mono-code"
                    style={{
                      backgroundColor: 'var(--bg-main)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <span
                      className="font-bold text-sm"
                      style={{ color: 'var(--accent)' }}
                    >
                      {wf.label}
                    </span>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {wf.avgLatencyMs > 0 ? `${wf.avgLatencyMs}ms` : '-'}
                    </span>
                    {wf.errors > 0 && (
                      <span style={{ color: 'var(--error)' }}>
                        错 {wf.errors}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  unit,
  accent = false,
}: {
  label: string;
  value: string;
  unit: string;
  accent?: boolean;
}) {
  return (
    <div
      className="rounded-xl p-3.5 border"
      style={{
        backgroundColor: 'var(--bg-main)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
        {label}
      </div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span
          className="font-mono-code text-2xl font-bold"
          style={{ color: accent ? 'var(--accent)' : 'var(--text-main)' }}
        >
          {value}
        </span>
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {unit}
        </span>
      </div>
    </div>
  );
}
