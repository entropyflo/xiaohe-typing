import {
  BarChart3,
  BookOpen,
  Feather,
  Keyboard,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { SoundPreset, ThemeId } from '@/types';

export type ActiveView = 'practice' | 'stats';

interface HeaderProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  onOpenKeymap: () => void;
  theme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  soundPreset: SoundPreset;
  onCycleSound: () => void;
  isTypingActive: boolean;
}

const THEMES: { id: ThemeId; label: string; swatch: string; ring: string }[] = [
  { id: 'dark', label: '暗夜石墨', swatch: '#18191d', ring: '#e2b714' },
  { id: 'paper', label: '护眼暖纸', swatch: '#f4efe6', ring: '#2d6a4f' },
  { id: 'light', label: '极简浅白', swatch: '#f8f9fb', ring: '#3b5bdb' },
  { id: 'nord', label: '北欧青灰', swatch: '#2e3440', ring: '#88c0d0' },
];

const SOUND_LABELS: Record<SoundPreset, string> = {
  thock: '麻将音',
  clicky: '清脆青轴',
  typewriter: '老式打字机',
  off: '静音',
};

export function Header({
  activeView,
  onChangeView,
  onOpenKeymap,
  theme,
  onChangeTheme,
  soundPreset,
  onCycleSound,
  isTypingActive,
}: HeaderProps) {
  return (
    <header
      className={`w-full max-w-5xl mx-auto px-6 pt-6 pb-4 flex items-center justify-between transition-opacity duration-300 ${
        isTypingActive ? 'opacity-25 hover:opacity-100' : 'opacity-100'
      }`}
    >
      {/* Brand */}
      <button
        type="button"
        onClick={() => onChangeView('practice')}
        className="flex items-center gap-2.5 group cursor-pointer"
      >
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center transition-transform group-hover:scale-105"
          style={{
            backgroundColor: 'var(--accent-soft)',
            color: 'var(--accent)',
          }}
        >
          <Feather className="w-4 h-4" />
        </div>
        <div className="text-left">
          <div className="text-base font-semibold tracking-tight leading-none">
            鹤羽双拼
          </div>
          <div
            className="text-[11px] font-mono-code mt-0.5 tracking-wider uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            xiaohe.type
          </div>
        </div>
      </button>

      {/* Center Nav */}
      <nav
        className="flex items-center gap-1 p-1 rounded-xl border"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <button
          type="button"
          onClick={() => onChangeView('practice')}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
          style={
            activeView === 'practice'
              ? {
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)',
                }
              : { color: 'var(--text-muted)' }
          }
        >
          <Keyboard className="w-3.5 h-3.5" />
          <span>练习</span>
        </button>
        <button
          type="button"
          onClick={() => onChangeView('stats')}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
          style={
            activeView === 'stats'
              ? {
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)',
                }
              : { color: 'var(--text-muted)' }
          }
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>数据复盘</span>
        </button>
        <button
          type="button"
          onClick={onOpenKeymap}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer hover:opacity-90"
          style={{ color: 'var(--text-muted)' }}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>键位口诀</span>
        </button>
      </nav>

      {/* Right controls: Sound & Theme swatches */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onCycleSound}
          title={`按键音效：${SOUND_LABELS[soundPreset]}（点击切换）`}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
            color: soundPreset === 'off' ? 'var(--text-muted)' : 'var(--text-main)',
          }}
        >
          {soundPreset === 'off' ? (
            <VolumeX className="w-3.5 h-3.5" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
          )}
          <span className="hidden sm:inline">{SOUND_LABELS[soundPreset]}</span>
        </button>

        <div
          className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {THEMES.map((t) => {
            const active = theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                title={t.label}
                aria-label={t.label}
                onClick={() => onChangeTheme(t.id)}
                className="w-4 h-4 rounded-full transition-transform cursor-pointer"
                style={{
                  backgroundColor: t.swatch,
                  boxShadow: active
                    ? `0 0 0 2px var(--bg-elevated), 0 0 0 3.5px ${t.ring}`
                    : 'inset 0 0 0 1px rgba(128,128,128,0.35)',
                  transform: active ? 'scale(1.12)' : 'scale(1)',
                }}
              />
            );
          })}
        </div>
      </div>
    </header>
  );
}
