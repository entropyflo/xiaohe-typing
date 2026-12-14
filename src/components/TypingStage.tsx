import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Eye, RotateCcw } from 'lucide-react';
import { computeSummaryMetrics } from '@/core/metrics';
import type { TypingState } from '@/core/typingEngine';
import type { EndCondition, HintLevel, InputMode } from '@/types';

interface TypingStageProps {
  typingState: TypingState;
  title: string;
  inputMode: InputMode;
  hintLevel: HintLevel;
  endCondition: EndCondition;
  includePunctuation: boolean;
  onDirectKey: (key: string) => void;
  onImeChange: (value: string) => void;
  onRestart: () => void;
  onTimeUp: () => void;
  isModalOpen: boolean;
  isPeeking: boolean;
  onPeekingChange: (peeking: boolean) => void;
  onIdleHintChange: (idle: boolean) => void;
}

export function TypingStage({
  typingState,
  title,
  inputMode,
  hintLevel,
  endCondition,
  includePunctuation,
  onDirectKey,
  onImeChange,
  onRestart,
  onTimeUp,
  isModalOpen,
  isPeeking,
  onPeekingChange,
  onIdleHintChange,
}: TypingStageProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [imeWarning, setImeWarning] = useState(false);
  const [isComposing, setIsComposing] = useState(false);
  const [imeDraft, setImeDraft] = useState('');
  const [idleHint, setIdleHint] = useState(false);

  const imeInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeTokenRef = useRef<HTMLSpanElement>(null);

  // Reset IME draft when session resets
  useEffect(() => {
    if (typingState.status === 'idle') {
      setImeDraft('');
      setImeWarning(false);
      setIdleHint(false);
      onIdleHintChange(false);
    }
  }, [typingState.status, typingState.tokens, onIdleHintChange]);

  // Live ticker while running (updates live CPM & countdown)
  useEffect(() => {
    if (typingState.status !== 'running') return;
    const id = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (
        endCondition.type === 'time' &&
        typingState.startTimeMs &&
        current - typingState.startTimeMs >= endCondition.seconds * 1000
      ) {
        onTimeUp();
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [typingState.status, typingState.startTimeMs, endCondition, onTimeUp]);

  // Idle auto-hint timer for Smart mode (1.5s pause reveals current char hint)
  useEffect(() => {
    if (hintLevel !== 'smart' || typingState.status !== 'running') {
      setIdleHint(false);
      onIdleHintChange(false);
      return;
    }
    setIdleHint(false);
    onIdleHintChange(false);
    const timer = window.setTimeout(() => {
      setIdleHint(true);
      onIdleHintChange(true);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [
    hintLevel,
    typingState.status,
    typingState.cursor,
    typingState.keyStep,
    typingState.totalKeystrokes,
    onIdleHintChange,
  ]);

  // Auto-scroll active character smoothly into view
  useEffect(() => {
    if (activeTokenRef.current && containerRef.current) {
      const el = activeTokenRef.current;
      const box = containerRef.current;
      const targetTop = el.offsetTop - box.clientHeight * 0.32;
      box.scrollTo({
        top: Math.max(0, targetTop),
        behavior: 'smooth',
      });
    }
  }, [typingState.cursor]);

  // Focus IME input when switching to IME mode
  useEffect(() => {
    if (inputMode === 'ime' && !isModalOpen) {
      imeInputRef.current?.focus();
    }
  }, [inputMode, isModalOpen, typingState.tokens]);

  // Global keyboard listener for Direct Shuangpin mode + Tab peek + Esc restart
  useEffect(() => {
    if (isModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Allow restarting with Esc anytime
      if (e.key === 'Escape') {
        e.preventDefault();
        onRestart();
        return;
      }

      // Hold Tab to peek in Smart mode
      if (e.key === 'Tab') {
        e.preventDefault();
        onPeekingChange(true);
        return;
      }

      if (inputMode !== 'direct') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      // Ignore if focus is inside an input/textarea
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      // Detect accidental OS Chinese IME active in Direct mode
      if (e.isComposing || e.key === 'Process') {
        setImeWarning(true);
        return;
      }

      if (e.key === 'Backspace' || e.key.length === 1) {
        if (e.key === ' ') {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        setImeWarning(false);
        onDirectKey(e.key);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        onPeekingChange(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [inputMode, isModalOpen, onDirectKey, onRestart, onPeekingChange]);

  // Compute live metrics
  const liveMetrics = useMemo(() => {
    if (!typingState.startTimeMs || typingState.status === 'idle') {
      return { cpm: 0, kps: 0, accuracy: 100, remainingSec: endCondition.type === 'time' ? endCondition.seconds : 0 };
    }
    const elapsedMs = Math.max(
      200,
      (typingState.endTimeMs ?? nowMs) - typingState.startTimeMs
    );
    const m = computeSummaryMetrics({
      charsCompleted: typingState.charsCompleted,
      correctKeystrokes: typingState.correctKeystrokes,
      totalKeystrokes: typingState.totalKeystrokes,
      durationMs: elapsedMs,
    });
    const remainingSec =
      endCondition.type === 'time'
        ? Math.max(0, Math.ceil(endCondition.seconds - elapsedMs / 1000))
        : 0;
    return { ...m, remainingSec };
  }, [typingState, nowMs, endCondition]);

  const totalTestable = useMemo(() => {
    if (inputMode === 'ime' || includePunctuation) return typingState.tokens.length;
    return typingState.tokens.filter((t) => t.kind === 'hanzi').length;
  }, [typingState.tokens, inputMode, includePunctuation]);

  const activeToken = typingState.tokens[typingState.cursor];

  return (
    <div className="w-full max-w-4xl mx-auto px-6 flex flex-col gap-4">
      {/* Live telemetry strip */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-baseline gap-6">
          {/* Primary counter: Countdown or Progress */}
          <div
            className="font-mono-code text-2xl font-bold tracking-tight"
            style={{ color: 'var(--accent)' }}
          >
            {endCondition.type === 'time' ? (
              <span>{liveMetrics.remainingSec}s</span>
            ) : (
              <span>
                {typingState.charsCompleted}
                <span
                  className="text-base font-normal"
                  style={{ color: 'var(--text-muted)' }}
                >
                  /{totalTestable}
                </span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-5 text-xs font-mono-code">
            <div>
              <span style={{ color: 'var(--text-muted)' }}>字速 </span>
              <span className="text-sm font-semibold">{liveMetrics.cpm}</span>
              <span style={{ color: 'var(--text-muted)' }}> 字/分</span>
            </div>
            {inputMode === 'direct' && (
              <div>
                <span style={{ color: 'var(--text-muted)' }}>击键 </span>
                <span className="text-sm font-semibold">{liveMetrics.kps}</span>
                <span style={{ color: 'var(--text-muted)' }}> /s</span>
              </div>
            )}
            <div>
              <span style={{ color: 'var(--text-muted)' }}>准确 </span>
              <span className="text-sm font-semibold">
                {liveMetrics.accuracy}%
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span
            className="hidden sm:inline truncate max-w-[200px]"
            style={{ color: 'var(--text-muted)' }}
          >
            {title}
          </span>
          {hintLevel === 'smart' && (
            <span
              className="flex items-center gap-1 px-2 py-0.5 rounded-md font-mono-code"
              style={{
                backgroundColor: isPeeking
                  ? 'var(--accent-soft)'
                  : 'var(--bg-elevated)',
                color: isPeeking ? 'var(--accent)' : 'var(--text-muted)',
              }}
            >
              <Eye className="w-3 h-3" />
              <span>Tab 偷看</span>
            </span>
          )}
          <button
            type="button"
            onClick={onRestart}
            title="重新开始 (Esc)"
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg border transition-colors cursor-pointer hover:opacity-90"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="font-mono-code">Esc</span>
          </button>
        </div>
      </div>

      {/* Warning banner if OS Chinese IME is accidentally left ON during Direct mode */}
      {imeWarning && inputMode === 'direct' && (
        <div
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs border"
          style={{
            backgroundColor: 'var(--error-soft)',
            borderColor: 'var(--error)',
            color: 'var(--error)',
          }}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            检测到系统中文输入法处于开启状态。在「英文直打」模式下请切换至英文键盘，或点击上方切到「系统输入法」实战模式。
          </span>
        </div>
      )}

      {/* Main typing viewport */}
      <div
        ref={containerRef}
        onClick={() => {
          if (inputMode === 'ime') imeInputRef.current?.focus();
        }}
        className="relative w-full h-[215px] sm:h-[235px] overflow-y-auto rounded-2xl border px-6 py-6 leading-relaxed select-none"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex flex-wrap items-end gap-x-1.5 gap-y-4">
          {typingState.tokens.map((tok, idx) => {
            const res = typingState.tokenResults[idx];
            const isCurrent = idx === typingState.cursor;
            const showSmartForThis =
              hintLevel === 'smart' &&
              isCurrent &&
              (isPeeking || idleHint || typingState.currentCharHasError);
            const showCode =
              tok.kind === 'hanzi' &&
              tok.xiaohe &&
              (hintLevel === 'full' || showSmartForThis);

            let charColor = 'var(--text-muted)';
            if (res === 'correct') charColor = 'var(--text-main)';
            else if (res === 'error') charColor = 'var(--error)';
            else if (res === 'skipped') charColor = 'var(--text-dim)';
            else if (isCurrent) charColor = 'var(--text-main)';

            return (
              <span
                key={tok.id}
                ref={isCurrent ? activeTokenRef : null}
                className={`relative inline-flex flex-col items-center px-0.5 rounded-md transition-colors ${
                  isCurrent && typingState.currentCharHasError
                    ? 'animate-shake'
                    : ''
                }`}
                style={
                  isCurrent
                    ? { backgroundColor: 'var(--accent-soft)' }
                    : res === 'error'
                    ? { backgroundColor: 'var(--error-soft)' }
                    : undefined
                }
              >
                {/* Top hint slot: Pinyin + Xiaohe 2-letter code */}
                {hintLevel !== 'blind' && (
                  <span className="h-5 flex items-center gap-0.5 font-mono-code text-[11px] leading-none">
                    {showCode && tok.xiaohe ? (
                      <>
                        <span
                          className="uppercase font-semibold"
                          style={{
                            color:
                              isCurrent && typingState.keyStep === 1
                                ? 'var(--success)'
                                : isCurrent
                                ? 'var(--accent)'
                                : 'var(--text-muted)',
                          }}
                        >
                          {tok.xiaohe.key1}
                        </span>
                        <span
                          className="uppercase font-semibold"
                          style={{
                            color:
                              isCurrent && typingState.keyStep === 1
                                ? 'var(--accent-secondary)'
                                : 'var(--text-muted)',
                          }}
                        >
                          {tok.xiaohe.key2}
                        </span>
                      </>
                    ) : isCurrent &&
                      inputMode === 'direct' &&
                      typingState.typedKey1 ? (
                      <span
                        className="uppercase font-semibold"
                        style={{ color: 'var(--accent)' }}
                      >
                        {typingState.typedKey1}·
                      </span>
                    ) : (
                      <span className="opacity-0">..</span>
                    )}
                  </span>
                )}

                {/* Character */}
                <span
                  className="text-2xl sm:text-[28px] leading-snug tracking-wide"
                  style={{ color: charColor }}
                >
                  {tok.char}
                </span>

                {/* Caret underline */}
                {isCurrent && (
                  <span
                    className="absolute -bottom-1 left-1 right-1 h-[2.5px] rounded-full animate-caret"
                    style={{
                      backgroundColor: typingState.currentCharHasError
                        ? 'var(--error)'
                        : 'var(--caret)',
                    }}
                  />
                )}
              </span>
            );
          })}
        </div>
      </div>

      {/* Contextual footer below viewport: Direct status or OS IME input */}
      {inputMode === 'direct' ? (
        <div
          className="flex items-center justify-between text-xs px-2"
          style={{ color: 'var(--text-muted)' }}
        >
          <div>
            {typingState.status === 'idle' ? (
              <span>直接敲击键盘开始计时（保持英文输入法）</span>
            ) : activeToken?.xiaohe && hintLevel !== 'blind' ? (
              <span>
                当前字{' '}
                <strong style={{ color: 'var(--text-main)' }}>
                  {activeToken.char}
                </strong>{' '}
                · 拼音{' '}
                <span className="font-mono-code">{activeToken.xiaohe.pinyin}</span>
                {hintLevel === 'full' || isPeeking || idleHint || typingState.currentCharHasError ? (
                  <>
                    {' '}
                    → 双拼{' '}
                    <span
                      className="font-mono-code font-semibold uppercase"
                      style={{ color: 'var(--accent)' }}
                    >
                      {activeToken.xiaohe.code}
                    </span>
                  </>
                ) : null}
              </span>
            ) : (
              <span>保持节奏，专注前瞻下一个词组</span>
            )}
          </div>
          <div className="font-mono-code opacity-80">
            Backspace 撤回 · Esc 重开
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <input
            ref={imeInputRef}
            type="text"
            value={imeDraft}
            placeholder="请使用系统小鹤双拼输入法在此直接输入上方汉字..."
            onCompositionStart={() => setIsComposing(true)}
            onCompositionEnd={(e) => {
              setIsComposing(false);
              const val = e.currentTarget.value;
              setImeDraft(val);
              onImeChange(val);
            }}
            onChange={(e) => {
              const val = e.target.value;
              setImeDraft(val);
              if (!isComposing) {
                onImeChange(val);
              }
            }}
            className="w-full px-4 py-3 rounded-xl border text-base outline-none transition-colors"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--accent)',
              color: 'var(--text-main)',
            }}
          />
          <div className="text-xs px-1" style={{ color: 'var(--text-muted)' }}>
            系统输入法实战模式：支持真实选词与标点校验，输入完成后自动结算字速。
          </div>
        </div>
      )}
    </div>
  );
}
