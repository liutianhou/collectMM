import type { CategoryDef, CategoryId } from './types';

export const CATEGORIES: Record<CategoryId, CategoryDef> = {
  handbag: {
    id: 'handbag',
    label: '手提包',
    material: 'fabric',
    accentColor: '#A85C3A',
    variants: [
      { variantId: 'bag_blue_flap', categoryId: 'handbag', name: '拼色斜挎包', width: 76, height: 64 },
      { variantId: 'bag_black_chain', categoryId: 'handbag', name: '黑金链条包', width: 78, height: 62 },
      { variantId: 'bag_red_pouch', categoryId: 'handbag', name: '复古红手包', width: 70, height: 58 },
      { variantId: 'bag_cream_tote', categoryId: 'handbag', name: '帆布托特包', width: 72, height: 66 },
    ],
  },
  thermos: {
    id: 'thermos',
    label: '热水瓶',
    material: 'metal',
    accentColor: '#5B9A7D',
    variants: [
      { variantId: 'thermos_sakura', categoryId: 'thermos', name: '樱花粉保温杯', width: 68, height: 74 },
      { variantId: 'thermos_sage', categoryId: 'thermos', name: '抹茶保温壶', width: 66, height: 74 },
      { variantId: 'thermos_silver', categoryId: 'thermos', name: '不锈钢保温瓶', width: 70, height: 74 },
      { variantId: 'thermos_tulip', categoryId: 'thermos', name: '复古郁金香暖壶', width: 70, height: 76 },
      { variantId: 'thermos_plaid', categoryId: 'thermos', name: '格纹旅行水壶', width: 68, height: 70 },
    ],
  },
  instrument: {
    id: 'instrument',
    label: '乐器',
    material: 'instrument',
    accentColor: '#C97B2E',
    variants: [
      { variantId: 'guitar_green', categoryId: 'instrument', name: '牛油果绿吉他', width: 76, height: 92 },
      { variantId: 'guitar_yellow', categoryId: 'instrument', name: '暖阳黄吉他', width: 76, height: 92 },
      { variantId: 'guitar_red', categoryId: 'instrument', name: '复古红吉他', width: 74, height: 90 },
      { variantId: 'violin_brown', categoryId: 'instrument', name: '木质小提琴', width: 70, height: 84 },
      { variantId: 'mini_keyboard', categoryId: 'instrument', name: '便携电子琴', width: 88, height: 60 },
    ],
  },
  plush: {
    id: 'plush',
    label: '毛绒玩偶',
    material: 'plush',
    accentColor: '#D68952',
    variants: [
      { variantId: 'plush_bear', categoryId: 'plush', name: '泰迪小熊', width: 66, height: 74 },
      { variantId: 'plush_bunny', categoryId: 'plush', name: '趴趴小白兔', width: 74, height: 64 },
      { variantId: 'plush_peach_bear', categoryId: 'plush', name: '奶黄小熊', width: 66, height: 72 },
      { variantId: 'plush_sleep_bear', categoryId: 'plush', name: '瞌睡小棕熊', width: 72, height: 64 },
    ],
  },
  drink: {
    id: 'drink',
    label: '饮料罐',
    material: 'metal',
    accentColor: '#D94B43',
    variants: [
      { variantId: 'can_cola', categoryId: 'drink', name: '经典红可乐', width: 52, height: 64 },
      { variantId: 'can_grape', categoryId: 'drink', name: '葡萄气泡水', width: 54, height: 62 },
      { variantId: 'can_ginger', categoryId: 'drink', name: '青柠姜汁汽水', width: 52, height: 64 },
      { variantId: 'can_citrus', categoryId: 'drink', name: '海盐橘子汽水', width: 54, height: 62 },
    ],
  },
  glasses: {
    id: 'glasses',
    label: '眼镜',
    material: 'glass',
    accentColor: '#487AA8',
    variants: [
      { variantId: 'glasses_blue', categoryId: 'glasses', name: '蓝框平光镜', width: 68, height: 48 },
      { variantId: 'glasses_round', categoryId: 'glasses', name: '复古金丝圆镜', width: 66, height: 48 },
      { variantId: 'glasses_sun', categoryId: 'glasses', name: '琥珀墨镜', width: 68, height: 48 },
      { variantId: 'glasses_pink', categoryId: 'glasses', name: '樱桃猫眼镜', width: 68, height: 48 },
    ],
  },
  keys: {
    id: 'keys',
    label: '钥匙串',
    material: 'keys',
    accentColor: '#C99624',
    variants: [
      { variantId: 'keys_green', categoryId: 'keys', name: '薄荷绿钥匙串', width: 58, height: 54 },
      { variantId: 'keys_brass', categoryId: 'keys', name: '黄铜门钥匙', width: 58, height: 54 },
      { variantId: 'keys_blue', categoryId: 'keys', name: '海蓝挂饰钥匙', width: 58, height: 54 },
      { variantId: 'keys_red', categoryId: 'keys', name: '红绳车钥匙', width: 58, height: 54 },
    ],
  },
  snack: {
    id: 'snack',
    label: '零食袋',
    material: 'plastic',
    accentColor: '#E3A42B',
    variants: [
      { variantId: 'snack_popcorn', categoryId: 'snack', name: '黄油爆米花', width: 60, height: 68 },
      { variantId: 'snack_corn', categoryId: 'snack', name: '玉米脆脆', width: 60, height: 68 },
      { variantId: 'snack_nuts', categoryId: 'snack', name: '香辣坚果袋', width: 62, height: 64 },
      { variantId: 'snack_cookie', categoryId: 'snack', name: '草莓曲奇袋', width: 60, height: 66 },
    ],
  },
  book: {
    id: 'book',
    label: '书本杂志',
    material: 'paper',
    accentColor: '#5B8C5A',
    variants: [
      { variantId: 'book_botany', categoryId: 'book', name: '植物图鉴杂志', width: 76, height: 68 },
      { variantId: 'book_open', categoryId: 'book', name: '翻开的画报', width: 84, height: 62 },
      { variantId: 'book_green', categoryId: 'book', name: '森林硬壳笔记', width: 68, height: 66 },
      { variantId: 'book_brown', categoryId: 'book', name: '牛皮精装书', width: 68, height: 64 },
    ],
  },
  clothes: {
    id: 'clothes',
    label: '衣物鞋袜',
    material: 'fabric',
    accentColor: '#7C62A6',
    variants: [
      { variantId: 'clothes_jeans', categoryId: 'clothes', name: '牛仔长裤', width: 74, height: 76 },
      { variantId: 'clothes_jacket', categoryId: 'clothes', name: '焦糖工装外套', width: 76, height: 74 },
      { variantId: 'clothes_gloves', categoryId: 'clothes', name: '明黄针织手套', width: 62, height: 58 },
      { variantId: 'clothes_slippers', categoryId: 'clothes', name: '薄荷人字拖', width: 68, height: 62 },
      { variantId: 'clothes_socks', categoryId: 'clothes', name: '条纹长筒袜', width: 62, height: 62 },
    ],
  },
  tech: {
    id: 'tech',
    label: '数码配件',
    material: 'plastic',
    accentColor: '#5B7699',
    variants: [
      { variantId: 'tech_keyboard', categoryId: 'tech', name: '复古机械键盘', width: 82, height: 56 },
      { variantId: 'tech_mouse', categoryId: 'tech', name: '无线鼠标', width: 56, height: 60 },
      { variantId: 'tech_gamepad', categoryId: 'tech', name: '怀旧游戏手柄', width: 70, height: 54 },
      { variantId: 'tech_headphone', categoryId: 'tech', name: '头戴式耳机', width: 68, height: 66 },
    ],
  },
};

export const CATEGORY_LIST: CategoryDef[] = Object.values(CATEGORIES);
