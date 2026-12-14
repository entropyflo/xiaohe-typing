import {
  FileText,
  Flame,
  Layers,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { BUILTIN_ARTICLES, DRILL_GROUPS } from '@/data/builtinCorpus';
import type {
  CustomTextItem,
  EndCondition,
  ErrorMode,
  HintLevel,
  InputMode,
  PracticeStage,
} from '@/types';

interface PracticeToolbarProps {
  stage: PracticeStage;
  onChangeStage: (stage: PracticeStage) => void;
  drillGroupId: string;
  onChangeDrillGroup: (id: string) => void;
  articleId: string;
  onChangeArticle: (id: string) => void;
  customTexts: CustomTextItem[];
  selectedCustomId: string | null;
  onSelectCustomText: (id: string) => void;
  onDeleteCustomText: (id: string) => void;
  onOpenCustomModal: () => void;
  inputMode: InputMode;
  onChangeInputMode: (mode: InputMode) => void;
  endCondition: EndCondition;
  onChangeEndCondition: (cond: EndCondition) => void;
  hintLevel: HintLevel;
  onChangeHintLevel: (level: HintLevel) => void;
  errorMode: ErrorMode;
  onChangeErrorMode: (mode: ErrorMode) => void;
  includePunctuation: boolean;
  onChangeIncludePunctuation: (v: boolean) => void;
  isTypingActive: boolean;
}

const STAGES: { id: PracticeStage; label: string; icon: typeof Target }[] = [
  { id: 'drill', label: '键位专项', icon: Target },
  { id: 'words', label: '高频词组', icon: Layers },
  { id: 'articles', label: '精选短文', icon: FileText },
  { id: 'weakness', label: '薄弱强化', icon: Flame },
  { id: 'custom', label: '自定义', icon: Sparkles },
];

const END_OPTIONS: { label: string; value: EndCondition }[] = [
  { label: '30s', value: { type: 'time', seconds: 30 } },
  { label: '60s', value: { type: 'time', seconds: 60 } },
  { label: '120s', value: { type: 'time', seconds: 120 } },
  { label: '30字', value: { type: 'length', count: 30 } },
  { label: '60字', value: { type: 'length', count: 60 } },
  { label: '全文', value: { type: 'length', count: 0 } },
];

function isSameEndCondition(a: EndCondition, b: EndCondition): boolean {
  if (a.type !== b.type) return false;
  if (a.type === 'time' && b.type === 'time') return a.seconds === b.seconds;
  if (a.type === 'length' && b.type === 'length') return a.count === b.count;
  return false;
}

export function PracticeToolbar({
  stage,
  onChangeStage,
  drillGroupId,
  onChangeDrillGroup,
  articleId,
  onChangeArticle,
  customTexts,
  selectedCustomId,
  onSelectCustomText,
  onDeleteCustomText,
  onOpenCustomModal,
  inputMode,
  onChangeInputMode,
  endCondition,
  onChangeEndCondition,
  hintLevel,
  onChangeHintLevel,
  errorMode,
  onChangeErrorMode,
  includePunctuation,
  onChangeIncludePunctuation,
  isTypingActive,
}: PracticeToolbarProps) {
  return (
    <section
      className={`w-full max-w-5xl mx-auto px-6 space-y-2.5 transition-opacity duration-300 ${
        isTypingActive ? 'opacity-15 hover:opacity-100' : 'opacity-100'
      }`}
    >
      {/* Row 1: Main stage & core mode bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl border"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {/* Stage tabs */}
        <div className="flex flex-wrap items-center gap-1">
          {STAGES.map((s) => {
            const Icon = s.icon;
            const active = stage === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onChangeStage(s.id)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent)',
                      }
                    : { color: 'var(--text-muted)' }
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>

        <div
          className="hidden lg:block w-px h-5"
          style={{ backgroundColor: 'var(--border-subtle)' }}
        />

        {/* Input mode & End condition */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Input Mode */}
          <div
            className="flex items-center p-0.5 rounded-lg"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            {(
              [
                { id: 'direct', label: '英文直打' },
                { id: 'ime', label: '系统输入法' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeInputMode(m.id)}
                className="px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer"
                style={
                  inputMode === m.id
                    ? {
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--accent)',
                      }
                    : { color: 'var(--text-muted)' }
                }
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* End Condition */}
          <div
            className="flex items-center gap-0.5 p-0.5 rounded-lg"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            {END_OPTIONS.map((opt) => {
              const active = isSameEndCondition(endCondition, opt.value);
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => onChangeEndCondition(opt.value)}
                  className="px-2 py-1 rounded-md text-xs font-mono-code transition-colors cursor-pointer"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--bg-elevated)',
                          color: 'var(--accent)',
                        }
                      : { color: 'var(--text-muted)' }
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 2: Contextual content selector + Assist/Flow switches */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
        {/* Left: Sub-selector depending on stage */}
        <div className="flex flex-wrap items-center gap-1.5">
          {stage === 'drill' &&
            DRILL_GROUPS.map((g) => {
              const active = drillGroupId === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onChangeDrillGroup(g.id)}
                  title={g.description}
                  className="px-2.5 py-1 rounded-lg border transition-colors cursor-pointer"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent)',
                          color: 'var(--accent)',
                        }
                      : {
                          backgroundColor: 'transparent',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-muted)',
                        }
                  }
                >
                  {g.name}
                </button>
              );
            })}

          {stage === 'articles' &&
            BUILTIN_ARTICLES.map((a) => {
              const active = articleId === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => onChangeArticle(a.id)}
                  className="px-2.5 py-1 rounded-lg border transition-colors cursor-pointer"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent)',
                          color: 'var(--accent)',
                        }
                      : {
                          backgroundColor: 'transparent',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-muted)',
                        }
                  }
                >
                  {a.title}
                </button>
              );
            })}

          {stage === 'custom' && (
            <>
              <button
                type="button"
                onClick={onOpenCustomModal}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg border font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent)',
                  color: 'var(--accent)',
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>粘贴导入新文章</span>
              </button>
              {customTexts.map((item) => {
                const active = selectedCustomId === item.id;
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg border"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--bg-elevated)',
                            borderColor: 'var(--accent)',
                            color: 'var(--text-main)',
                          }
                        : {
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-muted)',
                          }
                    }
                  >
                    <button
                      type="button"
                      onClick={() => onSelectCustomText(item.id)}
                      className="cursor-pointer"
                    >
                      {item.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomText(item.id)}
                      title="删除"
                      className="opacity-60 hover:opacity-100 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </>
          )}

          {stage === 'words' && (
            <span style={{ color: 'var(--text-muted)' }}>
              覆盖 300+ 现代汉语高频词组与成语，强化双拼连打肌肉记忆
            </span>
          )}

          {stage === 'weakness' && (
            <span style={{ color: 'var(--text-muted)' }}>
              根据你的历史耗时与错误率热力图，动态高密度抽取薄弱韵母与慢键词组
            </span>
          )}
        </div>

        {/* Right: Hint level + Direct mode behavior toggles */}
        <div className="flex flex-wrap items-center gap-2 ml-auto">
          {/* Hint level */}
          <div
            className="flex items-center gap-0.5 p-0.5 rounded-lg border"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {(
              [
                { id: 'full', label: '全提示' },
                { id: 'smart', label: '半提示' },
                { id: 'blind', label: '盲打' },
              ] as const
            ).map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => onChangeHintLevel(h.id)}
                className="px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                style={
                  hintLevel === h.id
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent)',
                      }
                    : { color: 'var(--text-muted)' }
                }
              >
                {h.label}
              </button>
            ))}
          </div>

          {inputMode === 'direct' && (
            <>
              <button
                type="button"
                onClick={() =>
                  onChangeErrorMode(errorMode === 'strict' ? 'flow' : 'strict')
                }
                title="严格纠错：打错停在当前字直到敲对；流畅连打：不阻塞节奏继续前进"
                className="px-2.5 py-1 rounded-lg border transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-main)',
                }}
              >
                {errorMode === 'strict' ? '严格纠错' : '流畅连打'}
              </button>

              <button
                type="button"
                onClick={() => onChangeIncludePunctuation(!includePunctuation)}
                title="默认跳过中文标点保持双拼节奏；开启后按对应英文标点键校验"
                className="px-2.5 py-1 rounded-lg border transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: includePunctuation
                    ? 'var(--accent)'
                    : 'var(--border-subtle)',
                  color: includePunctuation
                    ? 'var(--accent)'
                    : 'var(--text-muted)',
                }}
              >
                {includePunctuation ? '校验标点' : '跳过标点'}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
