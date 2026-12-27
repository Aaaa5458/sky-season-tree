import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import type { WishItem } from './WishStars';

interface WishEditorProps {
  open: boolean;
  wishes: WishItem[];
  maxWishes: number;
  onClose: () => void;
  onChange: (id: string, text: string) => void;
  onAdd: () => boolean;
  onDelete: (id: string) => void;
  onReset: () => void;
  onCopy: () => Promise<boolean>;
}

const goldOutline = 'rgba(255, 216, 117, 0.42)';

function editorBtn(primary = false): CSSProperties {
  return {
    padding: '9px 14px',
    minHeight: 40,
    borderRadius: 10,
    border: primary ? '1px solid rgba(255, 216, 117, 0.95)' : `1px solid ${goldOutline}`,
    background: primary
      ? 'linear-gradient(135deg, #ffe6a6 0%, #ffcf6c 100%)'
      : 'rgba(53, 11, 18, 0.62)',
    color: primary ? '#221405' : '#ffe9b0',
    fontSize: 13,
    fontWeight: 700,
    letterSpacing: 0.4,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  };
}

/** 写祝福 / 编辑祝福 弹窗：所见即所得，改动立刻反映到许愿星与破屏开场，自动存入 localStorage */
export function WishEditor({
  open,
  wishes,
  maxWishes,
  onClose,
  onChange,
  onAdd,
  onDelete,
  onReset,
  onCopy,
}: WishEditorProps) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const pendingFocus = useRef(false);
  const [notice, setNotice] = useState('');
  const [copied, setCopied] = useState(false);

  const filled = wishes.filter((w) => w.text.trim().length > 0).length;
  const rowsFull = wishes.length >= maxWishes;

  useEffect(() => {
    if (!open) {
      setNotice('');
      setCopied(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !pendingFocus.current) return;
    pendingFocus.current = false;
    const inputs = listRef.current?.querySelectorAll('input');
    const last = inputs && inputs[inputs.length - 1];
    if (last) {
      requestAnimationFrame(() => {
        last.focus();
        last.select?.();
      });
    }
  }, [open, wishes]);

  const handleAdd = useCallback(() => {
    if (rowsFull) {
      setNotice(`最多 ${maxWishes} 条祝福，先删掉一条再写新的`);
      return;
    }
    pendingFocus.current = true;
    if (!onAdd()) {
      pendingFocus.current = false;
      setNotice(`最多 ${maxWishes} 条祝福，先删掉一条再写新的`);
    }
  }, [maxWishes, onAdd, rowsFull]);

  const handleCopy = useCallback(async () => {
    const ok = await onCopy();
    setCopied(ok);
    setNotice(ok ? '已复制全部祝福语，可以粘贴发给朋友' : '复制失败，请长按文字手动复制');
    if (ok) window.setTimeout(() => setCopied(false), 2400);
  }, [onCopy]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="写祝福 / 编辑祝福"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        background: 'rgba(18, 4, 7, 0.66)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        pointerEvents: 'auto',
      }}
    >
      <div
        style={{
          width: 'min(480px, 100%)',
          maxHeight: 'calc(100dvh - 32px)',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 18,
          padding: 18,
          background: 'linear-gradient(165deg, rgba(53, 11, 18, 0.97) 0%, rgba(28, 7, 11, 0.97) 100%)',
          border: '1px solid rgba(255, 216, 117, 0.52)',
          boxShadow: '0 24px 70px rgba(0, 0, 0, 0.62), 0 0 44px rgba(255, 190, 90, 0.16)',
          color: '#f7ebd2',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
          <div>
            <div style={{ fontSize: 19, fontWeight: 800, color: '#ffe39c', letterSpacing: 1 }}>
              ✍ 写祝福
            </div>
            <div style={{ fontSize: 12, color: 'rgba(245, 239, 224, 0.72)', lineHeight: 1.55, marginTop: 4 }}>
              祝福会挂在季节星河树上，也会在开场时破屏而出；改完立刻生效，自动保存在本机浏览器。
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="关闭"
            style={{
              width: 36,
              height: 36,
              flex: '0 0 auto',
              borderRadius: 999,
              border: `1px solid ${goldOutline}`,
              background: 'rgba(53, 11, 18, 0.7)',
              color: '#ffe9b0',
              fontSize: 18,
              lineHeight: 1,
              cursor: 'pointer',
            }}
          >
            ×
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 12,
            marginBottom: 8,
            fontSize: 12,
            color: '#ffd875',
            fontWeight: 700,
            letterSpacing: 0.4,
          }}
        >
          <span>✦ 我的祝福</span>
          <span style={{ fontWeight: 500, color: 'rgba(255, 216, 117, 0.78)' }}>
            {filled} / {maxWishes} 条
          </span>
        </div>

        <div
          ref={listRef}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            overflowY: 'auto',
            paddingRight: 2,
            flex: '1 1 auto',
            minHeight: 80,
          }}
        >
          {wishes.map((w, i) => {
            const len = Array.from(w.text).length;
            return (
              <div key={w.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 18, textAlign: 'center', fontSize: 12, color: 'rgba(255, 216, 117, 0.85)', flex: '0 0 auto' }}>
                  {i + 1}
                </span>
                <input
                  value={w.text}
                  onChange={(e) => onChange(w.id, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAdd();
                    }
                  }}
                  maxLength={24}
                  placeholder="写下一句光遇祝福（最多 24 字）"
                  aria-label={`第 ${i + 1} 条祝福语`}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: `1px solid ${goldOutline}`,
                    background: 'rgba(40, 9, 14, 0.82)',
                    color: '#fff1c8',
                    fontSize: 14,
                     fontWeight: 600,
                    outline: 'none',
                  }}
                />
                <span style={{ fontSize: 11, color: 'rgba(245, 239, 224, 0.42)', width: 34, textAlign: 'right', flex: '0 0 auto' }}>
                  {len}/24
                </span>
                <button
                  onClick={() => onDelete(w.id)}
                  aria-label={`删除第 ${i + 1} 条祝福语`}
                  title="删除这条祝福"
                  style={{
                    width: 36,
                    height: 36,
                    flex: '0 0 auto',
                    borderRadius: 10,
                    border: '1px solid rgba(255, 120, 120, 0.36)',
                    background: 'rgba(60, 14, 20, 0.5)',
                    color: '#ffb3b3',
                    fontSize: 16,
                    lineHeight: 1,
                    cursor: 'pointer',
                  }}
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>

        <button
          onClick={handleAdd}
          disabled={rowsFull}
          style={{
            marginTop: 10,
            padding: '10px 12px',
            minHeight: 42,
            borderRadius: 10,
            border: `1px dashed ${rowsFull ? 'rgba(255,216,117,0.22)' : 'rgba(255, 216, 117, 0.62)'}`,
            background: 'rgba(255, 216, 117, 0.07)',
            color: rowsFull ? 'rgba(255, 233, 176, 0.45)' : '#ffe39c',
            fontSize: 13,
            fontWeight: 700,
            cursor: rowsFull ? 'not-allowed' : 'pointer',
            letterSpacing: 0.6,
          }}
        >
          {rowsFull ? `已达上限（最多 ${maxWishes} 条）` : '＋ 再写一条星愿'}
        </button>

        {notice && (
          <div
            role="status"
            style={{ marginTop: 8, fontSize: 12, textAlign: 'center', color: copied ? '#b8f5c0' : '#ffe39c', lineHeight: 1.4 }}
          >
            {notice}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            marginTop: 12,
            paddingTop: 12,
            borderTop: '1px solid rgba(255, 216, 117, 0.18)',
          }}
        >
          <button onClick={handleCopy} style={editorBtn(false)}>
            ⧉ 复制全部
          </button>
          <button
            onClick={() => {
              onReset();
              setNotice('已恢复默认星愿祝福');
            }}
            style={editorBtn(false)}
          >
            恢复默认
          </button>
          <button onClick={onClose} style={{ ...editorBtn(true), flex: '1 1 auto', minWidth: 110 }}>
            保存并关闭
          </button>
        </div>
      </div>
    </div>
  );
}
