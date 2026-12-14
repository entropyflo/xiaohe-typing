import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { textToTokens } from '@/core/xiaohe';

interface CustomTextModalProps {
  open: boolean;
  onClose: () => void;
  onSaveAndPractice: (title: string, content: string) => void;
}

export function CustomTextModal({
  open,
  onClose,
  onSaveAndPractice,
}: CustomTextModalProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const previewTokens = useMemo(() => {
    return textToTokens(content).slice(0, 36);
  }, [content]);

  const hanziCount = useMemo(
    () => textToTokens(content).filter((t) => t.kind === 'hanzi').length,
    [content]
  );

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hanziCount < 2) return;
    onSaveAndPractice(title.trim() || `自定义文章 (${hanziCount}字)`, content.trim());
    setTitle('');
    setContent('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl rounded-2xl border p-6 space-y-4"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">粘贴导入自定义中文文本</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              自动离线识别多音字并生成小鹤双拼编码，保存到本地文库随时练习
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="文章标题（可选，例如：读书笔记节选）"
          className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
          style={{
            backgroundColor: 'var(--bg-main)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-main)',
          }}
        />

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={5}
          placeholder="在此粘贴任意中文文章、笔记或对话，例如：银行门口的行人络绎不绝，大家都很享受音乐带来的快乐..."
          className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none resize-none"
          style={{
            backgroundColor: 'var(--bg-main)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-main)',
          }}
        />

        {/* Real-time Xiaohe preview */}
        {previewTokens.length > 0 && (
          <div
            className="rounded-xl p-3 border space-y-1.5"
            style={{
              backgroundColor: 'var(--bg-main)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center justify-between text-xs">
              <span style={{ color: 'var(--text-muted)' }}>
                小鹤双拼自动注音预览（前 36 字）
              </span>
              <span className="font-mono-code" style={{ color: 'var(--accent)' }}>
                共识别 {hanziCount} 个汉字
              </span>
            </div>
            <div className="flex flex-wrap gap-x-2 gap-y-2 pt-1">
              {previewTokens.map((t) => (
                <div key={t.id} className="inline-flex flex-col items-center">
                  <span
                    className="font-mono-code text-[10px] uppercase"
                    style={{ color: 'var(--accent)' }}
                  >
                    {t.xiaohe ? t.xiaohe.code : '·'}
                  </span>
                  <span className="text-sm">{t.char}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border text-xs cursor-pointer"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            取消
          </button>
          <button
            type="submit"
            disabled={hanziCount < 2}
            className="px-4 py-2 rounded-xl text-xs font-medium transition-opacity cursor-pointer disabled:opacity-40"
            style={{
              backgroundColor: 'var(--accent)',
              color: '#111318',
            }}
          >
            保存并开始练习
          </button>
        </div>
      </form>
    </div>
  );
}
