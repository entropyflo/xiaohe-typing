import { useRef, useState } from 'react';
import {
  Download,
  Flame,
  Trash2,
  Upload,
} from 'lucide-react';
import { rankWeaknesses } from '@/core/adaptive';
import { exportDataToJson } from '@/core/storage';
import { VirtualKeyboard } from '@/components/VirtualKeyboard';
import type { PersistedData } from '@/types';

interface StatsDashboardProps {
  data: PersistedData;
  onImportJson: (jsonText: string) => { ok: boolean; error?: string };
  onClearHistory: () => void;
  onPracticeWeakKeys: (keys: string[]) => void;
}

export function StatsDashboard({
  data,
  onImportJson,
  onClearHistory,
  onPracticeWeakKeys,
}: StatsDashboardProps) {
  const [heatmapMetric, setHeatmapMetric] = useState<'latency' | 'errorRate'>(
    'latency'
  );
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sessions = data.sessions;
  const totalChars = sessions.reduce((sum, s) => sum + s.charsCompleted, 0);
  const bestCpm = sessions.reduce((max, s) => Math.max(max, s.cpm), 0);
  const avgCpm =
    sessions.length > 0
      ? Math.round(
          sessions.reduce((sum, s) => sum + s.cpm, 0) / sessions.length
        )
      : 0;
  const avgAcc =
    sessions.length > 0
      ? Math.round(
          (sessions.reduce((sum, s) => sum + s.accuracy, 0) / sessions.length) *
            10
        ) / 10
      : 100;

  const weakKeys = rankWeaknesses(data.keyStats, 'key', 2).slice(0, 6);
  const weakFinals = rankWeaknesses(data.finalStats, 'final', 2).slice(0, 8);

  // Recent 20 sessions trend (chronological)
  const trendSessions = [...sessions].slice(0, 20).reverse();
  const maxTrendCpm = Math.max(40, ...trendSessions.map((s) => s.cpm));
  const chartW = 600;
  const chartH = 140;
  const padX = 24;
  const padY = 18;
  const trendPoints =
    trendSessions.length > 1
      ? trendSessions
          .map((s, i) => {
            const x =
              padX + (i / (trendSessions.length - 1)) * (chartW - padX * 2);
            const y =
              chartH - padY - (s.cpm / maxTrendCpm) * (chartH - padY * 2);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ')
      : '';

  const handleExport = () => {
    const json = exportDataToJson(data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xiaohe-typing-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const res = onImportJson(text);
      setImportMessage(
        res.ok ? '数据导入成功！' : `导入失败：${res.error ?? '格式错误'}`
      );
      window.setTimeout(() => setImportMessage(null), 3500);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-6 py-4 space-y-6">
      {/* Top action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">个人打字数据与薄弱分析</h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            所有数据均保存在本地浏览器，可随时导出 JSON 备份或跨设备导入
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>导入备份</span>
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>导出 JSON</span>
          </button>
          {sessions.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs cursor-pointer"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--error)',
              }}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>清空记录</span>
            </button>
          )}
        </div>
      </div>

      {importMessage && (
        <div
          className="px-4 py-2 rounded-xl text-xs border"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent)',
            color: 'var(--accent)',
          }}
        >
          {importMessage}
        </div>
      )}

      {/* Overview stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatTile label="历史最高字速" value={`${bestCpm}`} sub="字/分 (PB)" accent />
        <StatTile label="平均字速" value={`${avgCpm}`} sub={`共 ${sessions.length} 次练习`} />
        <StatTile label="平均准确率" value={`${avgAcc}%`} sub="建议保持 ≥ 96%" />
        <StatTile label="累计练习汉字" value={`${totalChars}`} sub="字" />
      </div>

      {/* Global Keyboard Heatmap */}
      <div
        className="rounded-2xl border p-6 space-y-4"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">全局累计小鹤键位热力图</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              基于你所有英文直打练习的移动平均耗时与错率统计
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
                平均耗时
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
                错误率
              </button>
            </div>
            {weakKeys.length > 0 && (
              <button
                type="button"
                onClick={() => onPracticeWeakKeys(weakKeys.map((w) => w.label))}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)',
                }}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>强化全局薄弱键</span>
              </button>
            )}
          </div>
        </div>

        <VirtualKeyboard
          mode="heatmap"
          keyStats={data.keyStats}
          heatmapMetric={heatmapMetric}
        />

        {weakFinals.length > 0 && (
          <div className="pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>
              全局最薄弱韵母排行：
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {weakFinals.map((wf) => (
                <div
                  key={wf.label}
                  className="flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-mono-code"
                  style={{
                    backgroundColor: 'var(--bg-main)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <span className="font-bold" style={{ color: 'var(--accent)' }}>
                    {wf.label}
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    {wf.avgLatencyMs}ms · {Math.round(wf.errorRate * 100)}%错
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Speed Trend */}
      {trendSessions.length > 1 && (
        <div
          className="rounded-2xl border p-6"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold">最近 20 次字速成长曲线</h2>
            <span className="text-xs font-mono-code" style={{ color: 'var(--text-muted)' }}>
              最高 {maxTrendCpm} 字/分
            </span>
          </div>
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full h-36 overflow-visible"
          >
            <polyline
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={trendPoints}
            />
            {trendSessions.map((s, i) => {
              const x =
                padX + (i / (trendSessions.length - 1)) * (chartW - padX * 2);
              const y =
                chartH - padY - (s.cpm / maxTrendCpm) * (chartH - padY * 2);
              return (
                <circle key={s.id} cx={x} cy={y} r="3" fill="var(--accent)" />
              );
            })}
          </svg>
        </div>
      )}

      {/* Session history table */}
      <div
        className="rounded-2xl border overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div
          className="px-5 py-3.5 border-b text-sm font-semibold"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          历史练习记录 ({sessions.length})
        </div>
        {sessions.length === 0 ? (
          <div
            className="px-5 py-10 text-center text-xs"
            style={{ color: 'var(--text-muted)' }}
          >
            还没有完成的练习记录，回到「练习」页完成第一组即可看到你的速度曲线与键位热力图。
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr
                  className="border-b"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <th className="px-5 py-2.5 font-medium">时间</th>
                  <th className="px-4 py-2.5 font-medium">内容</th>
                  <th className="px-4 py-2.5 font-medium">模式</th>
                  <th className="px-4 py-2.5 font-medium">字速</th>
                  <th className="px-4 py-2.5 font-medium">击键</th>
                  <th className="px-4 py-2.5 font-medium">准确率</th>
                  <th className="px-4 py-2.5 font-medium">字数 / 用时</th>
                </tr>
              </thead>
              <tbody>
                {sessions.slice(0, 30).map((s) => (
                  <tr
                    key={s.id}
                    className="border-b last:border-b-0"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <td
                      className="px-5 py-2.5 font-mono-code"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {new Date(s.timestamp).toLocaleString('zh-CN', {
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-2.5 max-w-[200px] truncate">
                      {s.title}
                    </td>
                    <td className="px-4 py-2.5" style={{ color: 'var(--text-muted)' }}>
                      {s.inputMode === 'direct' ? '英文直打' : '系统输入法'}
                    </td>
                    <td
                      className="px-4 py-2.5 font-mono-code font-semibold"
                      style={{ color: 'var(--accent)' }}
                    >
                      {s.cpm} 字/分
                    </td>
                    <td className="px-4 py-2.5 font-mono-code">{s.kps} /s</td>
                    <td className="px-4 py-2.5 font-mono-code">{s.accuracy}%</td>
                    <td
                      className="px-4 py-2.5 font-mono-code"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {s.charsCompleted}字 · {s.durationSec}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatTile({
  label,
  value,
  sub,
  accent = false,
}: {
  label: string;
  value: string;
  sub: string;
  accent?: boolean;
}) {
  return (
    <div
      className="rounded-2xl border p-4"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
        {label}
      </div>
      <div
        className="font-mono-code text-2xl font-bold mt-1"
        style={{ color: accent ? 'var(--accent)' : 'var(--text-main)' }}
      >
        {value}
      </div>
      <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
        {sub}
      </div>
    </div>
  );
}
