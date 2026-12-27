import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { IconPlus } from './Icons';

interface Props {
  stageRef: RefObject<HTMLDivElement | null>;
  pos: { x: number; y: number } | null;
  onMove: (pos: { x: number; y: number }) => void;
  onReset: () => void;
  onClick: () => void;
}

const SIZE = 52;
const MARGIN = 8;
const TAB_RESERVE = 72;

export default function DraggableFab({ stageRef, pos, onMove, onReset, onClick }: Props) {
  const fabRef = useRef<HTMLButtonElement>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const gesture = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
    lastX: number;
    lastY: number;
  } | null>(null);
  const clickTimer = useRef<number | undefined>(undefined);
  const awaitingDouble = useRef(false);

  function clamp(x: number, y: number): { x: number; y: number } {
    const stage = stageRef.current;
    if (!stage) return { x, y };
    const maxX = Math.max(MARGIN, stage.clientWidth - SIZE - MARGIN);
    const maxY = Math.max(MARGIN, stage.clientHeight - SIZE - TAB_RESERVE);
    return {
      x: Math.min(Math.max(MARGIN, x), maxX),
      y: Math.min(Math.max(MARGIN, y), maxY),
    };
  }

  function currentOrigin(): { x: number; y: number } {
    if (dragPos) return dragPos;
    if (pos) return pos;
    const fab = fabRef.current;
    const stage = stageRef.current;
    if (fab && stage) {
      const fr = fab.getBoundingClientRect();
      const sr = stage.getBoundingClientRect();
      return { x: fr.left - sr.left, y: fr.top - sr.top };
    }
    return { x: 0, y: 0 };
  }

  useEffect(() => {
    const onResize = () => {
      if (!pos) return;
      const next = clamp(pos.x, pos.y);
      if (next.x !== pos.x || next.y !== pos.y) onMove(next);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  });

  function handleDown(e: PointerEvent<HTMLButtonElement>) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const origin = currentOrigin();
    gesture.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: origin.x,
      originY: origin.y,
      moved: false,
      lastX: origin.x,
      lastY: origin.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handleMove(e: PointerEvent<HTMLButtonElement>) {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (!g.moved && Math.hypot(dx, dy) < 6) return;
    if (!g.moved) {
      g.moved = true;
      setDragging(true);
    }
    const next = clamp(g.originX + dx, g.originY + dy);
    g.lastX = next.x;
    g.lastY = next.y;
    setDragPos(next);
  }

  function handleUp(e: PointerEvent<HTMLButtonElement>) {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    gesture.current = null;
    setDragging(false);
    if (g.moved) {
      const final = clamp(g.lastX, g.lastY);
      setDragPos(final);
      onMove(final);
      return;
    }
    if (awaitingDouble.current) {
      awaitingDouble.current = false;
      window.clearTimeout(clickTimer.current);
      onReset();
      return;
    }
    awaitingDouble.current = true;
    clickTimer.current = window.setTimeout(() => {
      awaitingDouble.current = false;
      onClick();
    }, 230);
  }

  function handleCancel() {
    gesture.current = null;
    setDragging(false);
    setDragPos(null);
  }

  const effective = dragPos ?? pos;
  const style = effective
    ? { left: effective.x, top: effective.y, right: 'auto' as const, bottom: 'auto' as const }
    : undefined;

  return (
    <button
      ref={fabRef}
      type="button"
      className={`fab${dragging ? ' dragging' : ''}`}
      style={style}
      aria-label="记一笔，可拖动调整位置，双击复位"
      title="拖动换位置 · 双击复位"
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleCancel}
    >
      <IconPlus />
    </button>
  );
}
