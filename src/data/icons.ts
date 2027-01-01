import type { CustomCategory } from '../types';

/** 统一线性图标（24×24 stroke），path 均为本工程静态常量 */
export const CAT_ICONS: Record<string, { label: string; paths: string }> = {
  bowl: { label: '餐饮', paths: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M7 20h10"/><path d="m8 7.5 8-3.5"/><path d="m9 4.5 8 3"/>' },
  coffee: { label: '咖啡', paths: '<path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8z"/><path d="M16 9h2a2.5 2.5 0 0 1 0 5h-2"/><path d="M7 3v2M11 3v2"/>' },
  car: { label: '交通', paths: '<path d="M5 16 6.5 10a2 2 0 0 1 1.9-1.4h7.2A2 2 0 0 1 17.5 10L19 16"/><rect x="3" y="15" width="18" height="4" rx="1.5"/><circle cx="7" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>' },
  bag: { label: '购物', paths: '<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>' },
  home: { label: '居住', paths: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>' },
  box: { label: '日用', paths: '<path d="M4 8 12 4l8 4v9l-8 4-8-4V8z"/><path d="m4 8 8 4 8-4M12 12v9"/>' },
  game: { label: '娱乐', paths: '<path d="M7 9h10a5 5 0 0 1 4.8 6.4l-.7 2.4a2.2 2.2 0 0 1-3.9.6L16 16H8l-1.2 2.4a2.2 2.2 0 0 1-3.9-.6l-.7-2.4A5 5 0 0 1 7 9z"/><path d="M8 12v3M6.5 13.5h3M15.5 12.5h.01M18 14.5h.01"/>' },
  health: { label: '医疗', paths: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>' },
  book: { label: '学习', paths: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/>' },
  gift: { label: '人情', paths: '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M3 13h18M12 9v11"/><path d="M12 9S9.5 4 7 5.5 9.5 9 12 9zM12 9s2.5-5 5-3.5S14.5 9 12 9z"/>' },
  dots: { label: '其他', paths: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>' },
  wallet: { label: '工资', paths: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18"/><path d="M16 14h2"/>' },
  trophy: { label: '奖金', paths: '<path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/><path d="M12 14v4M9 20h6"/>' },
  laptop: { label: '兼职', paths: '<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M2 19h20"/>' },
  trend: { label: '理财', paths: '<path d="M3 17 9 11l4 4 8-8"/><path d="M15 7h6v6"/>' },
  receipt: { label: '报销', paths: '<path d="M5 3h14v18l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21V3z"/><path d="M9 8h6M9 12h6"/>' },
  envelope: { label: '红包', paths: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>' },
  pet: { label: '宠物', paths: '<ellipse cx="12" cy="15.5" rx="4.5" ry="3.5"/><circle cx="5.5" cy="10" r="1.7"/><circle cx="9.5" cy="6.5" r="1.7"/><circle cx="14.5" cy="6.5" r="1.7"/><circle cx="18.5" cy="10" r="1.7"/>' },
  travel: { label: '旅行', paths: '<path d="M4 14 20 5l-3 7 3 2-9 3-1 4-2-4-4 1z"/>' },
  movie: { label: '电影', paths: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>' },
  music: { label: '音乐', paths: '<path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>' },
  fitness: { label: '健身', paths: '<path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10"/>' },
  phone: { label: '数码', paths: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>' },
  clothes: { label: '服饰', paths: '<path d="M8 4 4 7l2 4 2-1v10h8V10l2 1 2-4-4-3-2 2h-4L8 4z"/>' },
  beauty: { label: '美妆', paths: '<path d="M9 3h6v4H9z"/><rect x="8" y="7" width="8" height="13" rx="2"/><path d="M8 12h8"/>' },
  heart: { label: '爱心', paths: '<path d="M12 20s-7-4.4-8.5-8.8A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 8.5 4.2C19 15.6 12 20 12 20z"/>' },
  star: { label: '星标', paths: '<path d="m12 3 2.4 5.6L20.4 9l-4.7 4.1 1.4 6.1L12 16.3 6.9 19.2l1.4-6.1L3.6 9l6-.4L12 3z"/>' },
  camera: { label: '摄影', paths: '<path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="14" r="3.5"/>' },
  case: { label: '办公', paths: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18"/>' },
  drink: { label: '饮品', paths: '<path d="M6 8h12l-1.5 12h-9L6 8z"/><path d="M5 8h14"/><path d="m14 3-1 5"/>' },
  burger: { label: '快餐', paths: '<path d="M4 11a8 8 0 0 1 16 0H4z"/><path d="M3 14h18"/><path d="M4 17h16v1a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-1z"/><path d="M8 8.5h.01M12 7.5h.01M16 8.5h.01"/>' },
  pizza: { label: '披萨', paths: '<path d="M12 3 3 19a1.5 1.5 0 0 0 1.3 2.2h15.4A1.5 1.5 0 0 0 21 19L12 3z"/><path d="M6.5 16.5c2-1 3.5 1 5.5 0s3.5-1 5.5 0"/><circle cx="10" cy="12" r="1"/><circle cx="14" cy="14" r="1"/>' },
  bread: { label: '烘焙', paths: '<path d="M5 11a4 4 0 0 1 1-7.8A4.5 4.5 0 0 1 14 4a4 4 0 0 1 5 7v5a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-3z"/><path d="M9 4.5v3M13 4v3"/>' },
  fruit: { label: '水果', paths: '<path d="M12 7c-2.5-2-6-1-7 2-1.2 3.5.8 9 3.5 10 1.2.5 2.2 0 3.5 0s2.3.5 3.5 0C18.2 18 20.2 12.5 19 9c-1-3-4.5-4-7-2z"/><path d="M12 7c0-2.5 1.5-4 3.5-4M12 7c-.5-2-2-3-3.5-3"/>' },
  basket: { label: '买菜', paths: '<path d="M4 10h16l-1.5 9h-13L4 10z"/><path d="M8 10 11 4M16 10l-3-6"/><path d="M9 14v2M15 14v2"/>' },
  bus: { label: '公交', paths: '<rect x="4" y="4" width="16" height="14" rx="3"/><path d="M4 11h16M8 18v2M16 18v2"/><circle cx="8" cy="14.5" r="1"/><circle cx="16" cy="14.5" r="1"/>' },
  train: { label: '高铁', paths: '<rect x="5" y="3" width="14" height="15" rx="4"/><path d="M5 11h14M9 18l-2 3M15 18l2 3"/><circle cx="9" cy="14.5" r="1"/><circle cx="15" cy="14.5" r="1"/>' },
  taxi: { label: '打车', paths: '<path d="M4 16 6 10a2 2 0 0 1 1.9-1.4h8.2A2 2 0 0 1 18 10l2 6"/><rect x="3" y="15" width="18" height="4" rx="1.5"/><path d="M9 6h6M12 4v2"/><circle cx="7" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>' },
  fuel: { label: '加油', paths: '<path d="M4 20V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v15"/><path d="M3 20h12M6 8h6"/><path d="M14 10h3a2 2 0 0 1 2 2v5a2 2 0 0 0 4 0v-5l-2-3"/>' },
  bike: { label: '骑行', paths: '<circle cx="6" cy="17" r="3.5"/><circle cx="18" cy="17" r="3.5"/><path d="m6 17 4-7h5l3 7M10 10l-2-3H6M14 10l2-3h2"/>' },
  map: { label: '导航', paths: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2V6z"/><path d="M9 4v14M15 6v14"/>' },
  ticket: { label: '门票', paths: '<path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7z"/><path d="M13 5v14"/>' },
  cart: { label: '购物车', paths: '<path d="M3 4h2l2 11h11l2-8H6"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>' },
  shoe: { label: '鞋履', paths: '<path d="M4 15v-5l4-2 3 3 6 1 3 3v3H4v-3z"/><path d="M4 16h16"/>' },
  purse: { label: '箱包', paths: '<path d="M4 9h16l-1 11H5L4 9z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>' },
  supermarket: { label: '超市', paths: '<path d="M4 9h16v11H4V9z"/><path d="M3 5h18l-1 4H4L3 5z"/><path d="M9 20v-6h6v6"/>' },
  key: { label: '钥匙', paths: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M17 12v3M20 12v2"/>' },
  drop: { label: '水电', paths: '<path d="M12 3s-6 6.5-6 11a6 6 0 0 0 12 0c0-4.5-6-11-6-11z"/>' },
  flame: { label: '燃气', paths: '<path d="M12 3c2 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-4 2.5-5.5C10 8 11 9 11 10c1-2 1-5 1-7z"/>' },
  wifi: { label: '宽带', paths: '<path d="M3 9a14 14 0 0 1 18 0M6.5 12.5a9 9 0 0 1 11 0M10 16a4 4 0 0 1 4 0"/><circle cx="12" cy="19" r="1"/>' },
  sofa: { label: '家具', paths: '<path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><path d="M3 12a2 2 0 0 1 4 0v3h10v-3a2 2 0 0 1 4 0v6H3v-6z"/><path d="M5 18v2M19 18v2"/>' },
  plug: { label: '电费', paths: '<path d="M9 3v5M15 3v5"/><path d="M6 8h12v3a6 6 0 0 1-6 6 6 6 0 0 1-6-6V8z"/><path d="M12 17v4"/>' },
  mic: { label: 'K歌', paths: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/>' },
  play: { label: '视频', paths: '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8z"/>' },
  crown: { label: '会员', paths: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5L3 8z"/><path d="M6 20h12"/>' },
  ball: { label: '运动', paths: '<circle cx="12" cy="12" r="9"/><path d="M12 3c3 3 3 15 0 18M3 12h18"/>' },
  pill: { label: '药品', paths: '<rect x="3" y="8" width="18" height="8" rx="4" transform="rotate(-40 12 12)"/><path d="m9 9 6 6"/>' },
  pulse: { label: '体检', paths: '<path d="M3 12h4l2-5 3 10 2-5h7"/>' },
  glasses: { label: '眼镜', paths: '<circle cx="6.5" cy="14" r="3"/><circle cx="17.5" cy="14" r="3"/><path d="M9.5 14c1-2 4-2 5 0M3.5 13 2 8M20.5 13 22 8"/>' },
  cake: { label: '生日', paths: '<path d="M4 13h16v7H4v-7z"/><path d="M4 16h16"/><path d="M8 13V9M12 13V9M16 13V9"/><path d="M8 6v2M12 5v3M16 6v2"/>' },
  flower: { label: '鲜花', paths: '<circle cx="12" cy="9" r="2.5"/><circle cx="8" cy="7" r="2"/><circle cx="16" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="12" r="2"/><path d="M12 14v7M12 17l3-2M12 18l-3-2"/>' },
  card: { label: '信用卡', paths: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h4"/>' },
  shield: { label: '保险', paths: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3z"/><path d="m9 12 2 2 4-4"/>' },
  baby: { label: '母婴', paths: '<path d="M9 4h6v4a4 4 0 0 1-4 4H9a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2z"/><path d="M12 12v7M9 20h6M9 8h3"/>' },
};

export const BASE_CATEGORY_ICONS: Record<string, string> = {
  餐饮: 'bowl', 交通: 'car', 购物: 'bag', 居住: 'home', 日用: 'box', 娱乐: 'game',
  医疗: 'health', 学习: 'book', 人情: 'gift', 其他: 'dots',
  工资: 'wallet', 奖金: 'trophy', 兼职: 'laptop', 理财: 'trend', 报销: 'receipt', 红包: 'envelope',
};

/** 8×8 按语义分组排列，选择器只显示图标 */
export const ICON_CHOICES: string[] = [
  'bowl', 'coffee', 'drink', 'burger', 'pizza', 'bread', 'fruit', 'basket',
  'car', 'bus', 'train', 'taxi', 'fuel', 'bike', 'map', 'travel',
  'bag', 'cart', 'supermarket', 'clothes', 'shoe', 'purse', 'beauty', 'phone',
  'home', 'key', 'drop', 'flame', 'wifi', 'sofa', 'plug', 'box',
  'game', 'movie', 'music', 'mic', 'play', 'crown', 'ball', 'fitness',
  'health', 'pill', 'pulse', 'glasses', 'gift', 'cake', 'flower', 'heart',
  'wallet', 'card', 'case', 'trophy', 'trend', 'receipt', 'envelope', 'book',
  'pet', 'camera', 'laptop', 'ticket', 'shield', 'baby', 'star', 'dots',
];

export const DEFAULT_CATEGORY_ICON = 'star';

export function categoryIcon(name: string, custom: CustomCategory[] = []): string {
  return (
    custom.find((c) => c.name === name && c.deleted === 0)?.icon ||
    BASE_CATEGORY_ICONS[name] ||
    'dots'
  );
}

export function iconLabel(key: string): string {
  return CAT_ICONS[key]?.label ?? '图标';
}
