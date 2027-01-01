import type { CSSProperties } from 'react';
import { CAT_ICONS, DEFAULT_CATEGORY_ICON } from '../data/icons';

interface Props {
  name: string;
  className?: string;
  style?: CSSProperties;
}

/** path 全部来自本地图标常量，不拼接用户输入 */
export default function CategoryIcon({ name, className, style }: Props) {
  const icon = CAT_ICONS[name] ?? CAT_ICONS[DEFAULT_CATEGORY_ICON];
  return (
    <svg
      className={`cat-icon-svg${className ? ` ${className}` : ''}`}
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={style}
      dangerouslySetInnerHTML={{ __html: icon.paths }}
    />
  );
}
