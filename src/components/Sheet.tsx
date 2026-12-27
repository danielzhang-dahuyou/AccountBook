import { type ReactNode } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  action?: ReactNode;
  children: ReactNode;
}

export default function Sheet({ open, onClose, title, action, children }: Props) {
  return (
    <>
      <div
        className={`backdrop${open ? ' on' : ''}`}
        onClick={onClose}
        aria-hidden={!open}
      />
      <div className={`sheet${open ? ' on' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="grab" />
        <div className="card-h" style={{ marginBottom: 8 }}>
          <h2>{title}</h2>
          {action ?? (
            <button type="button" className="link" onClick={onClose}>
              取消
            </button>
          )}
        </div>
        {children}
      </div>
    </>
  );
}
