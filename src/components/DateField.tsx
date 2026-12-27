import { useRef, useState } from 'react';

interface Props {
  id: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}

/**
 * 自绘外壳 + 透明原生 date input 覆盖层。
 * iOS Safari 的原生 date input 有不可压缩的内部最小宽度/高度，
 * 与 select 并排时会溢出重叠；用透明原生输入接管点击与取值，
 * 外观尺寸则与 select 完全一致，点击仍唤起系统日期选择器。
 */
export default function DateField({ id, value, onChange, required }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);

  function handleClick() {
    // 触屏设备靠原生点击行为唤起选择器；桌面端用 showPicker 保证点整块都能打开
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const el = ref.current;
    if (el && typeof el.showPicker === 'function') {
      try {
        el.showPicker();
      } catch {
        // 某些浏览器在非用户手势下会抛错，忽略即可
      }
    }
  }

  return (
    <div className={`date-control${focused ? ' focused' : ''}`}>
      <span className="date-value num">{value || '选择日期'}</span>
      <svg className="date-ico" viewBox="0 0 20 20" aria-hidden="true">
        <rect x="2.5" y="4.5" width="15" height="13" rx="2.5" />
        <path d="M6.5 2.5v4M13.5 2.5v4M2.5 8.5h15" />
      </svg>
      <input
        ref={ref}
        id={id}
        className="date-native"
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onClick={handleClick}
        required={required}
        aria-label="日期"
      />
    </div>
  );
}
