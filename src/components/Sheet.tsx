import { type FocusEvent, type ReactNode } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  action?: ReactNode;
  children: ReactNode;
}

export default function Sheet({ open, onClose, title, action, children }: Props) {
  function handleFocusCapture(e: FocusEvent<HTMLDivElement>) {
    const el = e.target;
    if (!(el instanceof HTMLElement) || !/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return;
    // iOS 键盘弹出后把当前输入项滚到可视区域中央，避免底部按钮/输入被键盘遮住
    window.setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 120);
  }

  return (
    <>
      <div
        className={`backdrop${open ? ' on' : ''}`}
        onClick={onClose}
        aria-hidden={!open}
      />
      <div className={`sheet${open ? ' on' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="grab" />
        <div className="card-h sheet-head">
          <h2>{title}</h2>
          {action ?? (
            <button type="button" className="link" onClick={onClose}>
              取消
            </button>
          )}
        </div>
        <div className="sheet-body" onFocusCapture={handleFocusCapture}>
          {children}
        </div>
      </div>
    </>
  );
}
