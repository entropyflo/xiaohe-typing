import { X } from 'lucide-react';
import {
  XIAOHE_MNEMONIC_POEM,
  XIAOHE_ZERO_INITIAL_MAP,
} from '@/core/xiaohe';
import { VirtualKeyboard } from '@/components/VirtualKeyboard';

interface KeymapReferenceModalProps {
  open: boolean;
  onClose: () => void;
}

export function KeymapReferenceModal({
  open,
  onClose,
}: KeymapReferenceModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl border p-6 space-y-5"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">小鹤双拼官方键位与口诀速查</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              声母键（翘舌 zh=V、ch=I、sh=U，其余不变）+ 韵母键 = 两键打一字
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg cursor-pointer hover:opacity-80"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <VirtualKeyboard mode="practice" showNextKey={false} compact />

        {/* Zero-initial rules */}
        <div
          className="rounded-xl p-4 border space-y-2"
          style={{
            backgroundColor: 'var(--bg-main)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="text-xs font-semibold">零声母规则（官方小鹤标准）</div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            单字母双写（a→aa、e→ee、o→oo）；双字母保持原样；三字母取「首字母 + 对应韵母键」（ang→ah、eng→eg）。
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {Object.entries(XIAOHE_ZERO_INITIAL_MAP).map(([syl, { key1, key2 }]) => (
              <span
                key={syl}
                className="px-2 py-1 rounded-lg border text-xs font-mono-code"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {syl} →{' '}
                <strong style={{ color: 'var(--accent)' }}>
                  {key1}
                  {key2}
                </strong>
              </span>
            ))}
          </div>
        </div>

        {/* Mnemonic poem */}
        <div
          className="rounded-xl p-4 border space-y-2"
          style={{
            backgroundColor: 'var(--bg-main)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="text-xs font-semibold">经典记忆口诀（按键盘三排顺序）</div>
          <div className="grid sm:grid-cols-2 gap-2 text-xs">
            {XIAOHE_MNEMONIC_POEM.map((item) => (
              <div
                key={item.line}
                className="px-3 py-2 rounded-lg border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="font-medium">{item.line}</div>
                <div
                  className="text-[11px] mt-0.5"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {item.note}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
