import { useCallback, useEffect, useRef, useState } from 'react';
import CategoryIcon from './CategoryIcon';

export interface RailItem {
  key: string;
  label: string;
  active: boolean;
  dot?: boolean;
  color?: string;
  icon?: string;
}

interface Props {
  id?: string;
  variant?: 'month' | 'chip';
  plain?: boolean;
  items: RailItem[];
  onSelect: (key: string) => void;
  manage?: { label: string; onClick: () => void };
  ariaLabel?: string;
}

export default function Rail({
  id,
  variant = 'chip',
  plain = false,
  items,
  onSelect,
  manage,
  ariaLabel,
}: Props) {
  const railRef = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);
  const [nav, setNav] = useState({ prev: true, next: false });

  const updateNav = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    setNav({
      prev: rail.scrollLeft <= 1,
      next: rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1,
    });
  }, []);

  const align = useCallback((smooth: boolean) => {
    const rail = railRef.current;
    if (!rail || rail.clientWidth === 0) return;
    const active = rail.querySelector<HTMLElement>('.rail-item.active');
    if (!active) return;
    const navEl = rail.closest<HTMLElement>('.rail-wrap')?.querySelector<HTMLElement>('.rail-nav');
    const desktop = !!navEl && getComputedStyle(navEl).display !== 'none';
    const rr = rail.getBoundingClientRect();
    const ar = active.getBoundingClientRect();
    let left = rail.scrollLeft;
    if (desktop) {
      left += ar.left - rr.left - rail.clientWidth / 2 + ar.width / 2;
    } else if (ar.left < rr.left + 4) {
      left += ar.left - rr.left - 8;
    } else if (ar.right > rr.right - 4) {
      left += ar.right - rr.right + 8;
    } else {
      return;
    }
    rail.scrollTo({ left: Math.max(0, left), behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  const dep = items.map((i) => `${i.key}:${i.active ? 1 : 0}`).join('|');
  useEffect(() => {
    align(mounted.current);
    updateNav();
    mounted.current = true;
  }, [dep, align, updateNav]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const onScroll = () => updateNav();
    rail.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      rail.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [updateNav]);

  const page = (dir: number) => {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({ left: dir * Math.max(180, Math.round(rail.clientWidth * 0.6)), behavior: 'smooth' });
  };

  return (
    <div className={`rail-wrap${plain ? ' plain' : ''}`}>
      <button type="button" className="rail-nav prev" disabled={nav.prev} onClick={() => page(-1)} aria-label="向左翻页">‹</button>
      <div className="rail-clip">
        <div className="rail" id={id} ref={railRef} aria-label={ariaLabel}>
          {items.map((it) => (
            <button
              type="button"
              key={it.key}
              className={`rail-item rail-${variant}${it.active ? ' active' : ''}`}
              onClick={() => onSelect(it.key)}
            >
              {it.icon ? (
                <span className="rail-ico" style={{ color: it.color }}>
                  <CategoryIcon name={it.icon} />
                </span>
              ) : (
                it.color && <span className="cdot" style={{ background: it.color }} />
              )}
              {it.label}
              {it.dot && <span className="today-dot" />}
            </button>
          ))}
          {manage && (
            <button type="button" className="rail-item rail-chip manage" onClick={manage.onClick}>
              {manage.label}
            </button>
          )}
        </div>
      </div>
      <button type="button" className="rail-nav next" disabled={nav.next} onClick={() => page(1)} aria-label="向右翻页">›</button>
    </div>
  );
}
