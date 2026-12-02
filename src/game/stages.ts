import type { CategoryId, RoomStageConfig, RoomTheme, StageCategorySpec } from './types';

export interface ChapterMeta {
  id: number;
  title: string;
  subtitle: string;
  accent: string;
  startStage: number;
  endStage: number;
}

export const CHAPTERS: ChapterMeta[] = [
  { id: 1, title: '第1章 · 温馨小屋', subtitle: '日常居家轻松上手', accent: '#E39D45', startStage: 1, endStage: 10 },
  { id: 2, title: '第2章 · 治愈生活馆', subtitle: '特色空间趣味升级', accent: '#58A67D', startStage: 11, endStage: 20 },
  { id: 3, title: '第3章 · 都市收纳师', subtitle: '高密杂物策略归位', accent: '#4C78A8', startStage: 21, endStage: 30 },
  { id: 4, title: '第4章 · 整理大师', subtitle: '海量极限封箱挑战', accent: '#C85A32', startStage: 31, endStage: 40 },
];

interface StageBlueprint {
  title: string;
  subtitle: string;
  theme: RoomTheme;
  categoryOrder: CategoryId[];
}

const ALL_CATEGORIES: CategoryId[] = [
  'handbag',
  'thermos',
  'instrument',
  'plush',
  'drink',
  'glasses',
  'snack',
  'book',
  'clothes',
  'keys',
  'tech',
];

const STAGE_BLUEPRINTS: StageBlueprint[] = [
  // ================= 第1章 · 温馨小屋 (1-10) =================
  { title: '混乱的客厅', subtitle: '沙发与茶几堆满杂物，按箱分类清清爽爽', theme: 'living_room', categoryOrder: ['handbag', 'thermos', 'instrument', 'plush', 'drink', 'glasses', 'snack'] },
  { title: '杂乱的卧室', subtitle: '把床头与地板上的衣物玩偶统统归位', theme: 'bedroom', categoryOrder: ['clothes', 'plush', 'book', 'thermos', 'keys', 'glasses', 'handbag'] },
  { title: '凌乱的书房', subtitle: '书桌堆成小山，快把文具数码分类装箱', theme: 'study', categoryOrder: ['tech', 'book', 'instrument', 'drink', 'keys', 'thermos', 'snack'] },
  { title: '午后暖阳角', subtitle: '洒满阳光的休闲区散落着零食与水壶', theme: 'living_room', categoryOrder: ['drink', 'snack', 'thermos', 'glasses', 'book', 'plush', 'handbag'] },
  { title: '周末手作台', subtitle: '刚做完手工的小屋到处都是随手放的小物', theme: 'atelier', categoryOrder: ['handbag', 'book', 'glasses', 'keys', 'thermos', 'clothes', 'snack'] },
  { title: '赖床星期天', subtitle: '抱枕玩偶与杂志滚落一地，快整理吧', theme: 'bedroom', categoryOrder: ['plush', 'clothes', 'snack', 'drink', 'book', 'glasses', 'handbag'] },
  { title: '音乐练习角', subtitle: '排练结束后吉他与小提琴东倒西歪', theme: 'atelier', categoryOrder: ['instrument', 'drink', 'tech', 'thermos', 'book', 'keys', 'snack'] },
  { title: '阁楼初整理', subtitle: '推开阁楼木门，尘封的箱子等你归类', theme: 'loft', categoryOrder: ['book', 'handbag', 'clothes', 'plush', 'glasses', 'keys', 'thermos'] },
  { title: '深夜加班桌', subtitle: '满桌提神汽水与键鼠耳机需要好好归置', theme: 'study', categoryOrder: ['tech', 'drink', 'thermos', 'snack', 'glasses', 'book', 'keys', 'handbag'] },
  { title: '搬家第一天', subtitle: '新家刚拆完快递，把客厅收拾得井井有条', theme: 'living_room', categoryOrder: ['handbag', 'clothes', 'thermos', 'plush', 'book', 'drink', 'keys', 'snack'] },

  // ================= 第2章 · 治愈生活馆 (11-20) =================
  { title: '暖阳咖啡角', subtitle: '保温杯与汽水罐占满桌面，快逐一装箱', theme: 'atelier', categoryOrder: ['thermos', 'drink', 'snack', 'book', 'glasses', 'handbag', 'keys', 'plush'] },
  { title: '复古杂货铺', subtitle: '琳琅满目的复古好物等待分区上架', theme: 'loft', categoryOrder: ['glasses', 'handbag', 'instrument', 'book', 'keys', 'thermos', 'plush', 'clothes'] },
  { title: '毛绒玩具屋', subtitle: '小熊和小兔霸占了整张床铺和地毯', theme: 'bedroom', categoryOrder: ['plush', 'handbag', 'clothes', 'snack', 'drink', 'thermos', 'glasses', 'book'] },
  { title: '电玩休闲间', subtitle: '手柄键盘与零食袋铺满客厅茶几', theme: 'living_room', categoryOrder: ['tech', 'snack', 'drink', 'plush', 'glasses', 'clothes', 'keys', 'thermos'] },
  { title: '漫画收藏室', subtitle: '翻开的画报与精装书需要整齐入箱', theme: 'study', categoryOrder: ['book', 'glasses', 'drink', 'snack', 'tech', 'plush', 'thermos', 'handbag'] },
  { title: '换季衣帽间', subtitle: '外套手套长裤散落各处，考验你的眼力', theme: 'bedroom', categoryOrder: ['clothes', 'handbag', 'glasses', 'keys', 'thermos', 'plush', 'book', 'snack', 'drink'] },
  { title: '乐队排练房', subtitle: '吉他小提琴与电子琴混成一团啦', theme: 'atelier', categoryOrder: ['instrument', 'tech', 'drink', 'thermos', 'snack', 'clothes', 'keys', 'glasses', 'handbag'] },
  { title: '露营归来夜', subtitle: '水壶外套与零食全都堆在玄关地毯上', theme: 'loft', categoryOrder: ['thermos', 'clothes', 'snack', 'drink', 'keys', 'glasses', 'handbag', 'book', 'plush'] },
  { title: '烘焙甜品台', subtitle: '下午茶聚会后满屋都是零食和饮料罐', theme: 'atelier', categoryOrder: ['snack', 'drink', 'thermos', 'handbag', 'plush', 'book', 'glasses', 'clothes', 'keys'] },
  { title: '节后大扫除', subtitle: '第二章收官大整理，把客厅恢复原样', theme: 'living_room', categoryOrder: ['handbag', 'thermos', 'instrument', 'clothes', 'plush', 'drink', 'snack', 'book', 'tech'] },

  // ================= 第3章 · 都市收纳师 (21-30) =================
  { title: '极繁主义屋', subtitle: '满满当当的生活气息，巧用暂存格破局', theme: 'living_room', categoryOrder: ['handbag', 'plush', 'book', 'thermos', 'drink', 'glasses', 'snack', 'clothes', 'keys'] },
  { title: '设计师工坊', subtitle: '草图杂志与复古配件铺满整张长桌', theme: 'study', categoryOrder: ['book', 'tech', 'glasses', 'handbag', 'thermos', 'keys', 'drink', 'snack', 'instrument'] },
  { title: '宿舍大改造', subtitle: '四人宿舍周末联动大扫除，物品超丰富', theme: 'bedroom', categoryOrder: ['clothes', 'snack', 'drink', 'tech', 'plush', 'book', 'thermos', 'glasses', 'handbag'] },
  { title: '闺蜜下午茶', subtitle: '包包眼镜保温杯混放一起，别拿错哦', theme: 'atelier', categoryOrder: ['handbag', 'glasses', 'thermos', 'snack', 'drink', 'plush', 'clothes', 'keys', 'book'] },
  { title: '黑胶音乐屋', subtitle: '在悠扬琴声中理清层层叠叠的杂物堆', theme: 'loft', categoryOrder: ['instrument', 'book', 'tech', 'drink', 'glasses', 'thermos', 'handbag', 'keys', 'snack', 'clothes'] },
  { title: '潮玩展示角', subtitle: '玩偶与数码装备叠了三层，先清顶层', theme: 'living_room', categoryOrder: ['plush', 'tech', 'drink', 'snack', 'handbag', 'glasses', 'thermos', 'instrument', 'book', 'keys'] },
  { title: '旅行开箱记', subtitle: '满满一大箱旅行战利品需要分类归置', theme: 'bedroom', categoryOrder: ['clothes', 'handbag', 'thermos', 'glasses', 'keys', 'snack', 'plush', 'book', 'tech', 'drink'] },
  { title: '深夜剪辑室', subtitle: '高强度创作后的书房需要一次深度治愈', theme: 'study', categoryOrder: ['tech', 'drink', 'thermos', 'book', 'glasses', 'snack', 'keys', 'clothes', 'instrument', 'handbag'] },
  { title: '阁楼储物间', subtitle: '十年珍藏全在这里，沉住气一箱一箱来', theme: 'loft', categoryOrder: ['book', 'clothes', 'instrument', 'plush', 'handbag', 'thermos', 'keys', 'glasses', 'snack', 'tech'] },
  { title: '换季断舍离', subtitle: '第三章终极考核，挑战十类满箱连击', theme: 'atelier', categoryOrder: ['clothes', 'handbag', 'thermos', 'drink', 'snack', 'plush', 'book', 'glasses', 'keys', 'instrument'] },

  // ================= 第4章 · 整理大师 (31-40) =================
  { title: '杂物小城堡', subtitle: '踏入大师章！十一大品类陆续登场', theme: 'living_room', categoryOrder: ['handbag', 'thermos', 'instrument', 'plush', 'drink', 'glasses', 'snack', 'book', 'clothes', 'keys'] },
  { title: '满屋盲盒阵', subtitle: '玩偶与饰品层层叠叠，眼疾手快拿连击', theme: 'bedroom', categoryOrder: ['plush', 'handbag', 'glasses', 'keys', 'clothes', 'snack', 'drink', 'thermos', 'book', 'tech'] },
  { title: '跨年派对后', subtitle: '热闹派对落幕，把客厅恢复清爽原貌', theme: 'living_room', categoryOrder: ['drink', 'snack', 'instrument', 'clothes', 'handbag', 'plush', 'thermos', 'glasses', 'keys', 'tech', 'book'] },
  { title: '百宝杂货间', subtitle: '全品类杂物同台竞技，考验空间统筹力', theme: 'atelier', categoryOrder: ['keys', 'glasses', 'handbag', 'thermos', 'book', 'snack', 'drink', 'plush', 'clothes', 'instrument', 'tech'] },
  { title: '拆箱小山丘', subtitle: '大促快递全拆完啦，快按箱逐一归类', theme: 'loft', categoryOrder: ['clothes', 'tech', 'handbag', 'thermos', 'snack', 'plush', 'book', 'drink', 'glasses', 'keys', 'instrument'] },
  { title: '音乐节后台', subtitle: '乐器耳机和冰镇饮料混成一片欢乐海洋', theme: 'atelier', categoryOrder: ['instrument', 'tech', 'drink', 'thermos', 'glasses', 'snack', 'clothes', 'handbag', 'keys', 'plush', 'book'] },
  { title: '复古跳蚤摊', subtitle: '满地淘来的宝贝等你分门别类打包带走', theme: 'loft', categoryOrder: ['handbag', 'book', 'glasses', 'instrument', 'keys', 'clothes', 'thermos', 'plush', 'drink', 'snack', 'tech'] },
  { title: '书海迷宫屋', subtitle: '高密杂物堆叠挑战，合理留出暂存空位', theme: 'study', categoryOrder: ['book', 'tech', 'glasses', 'thermos', 'keys', 'drink', 'snack', 'handbag', 'clothes', 'plush', 'instrument'] },
  { title: '阁楼宝藏库', subtitle: '距离收纳之王仅一步之遥，稳住节奏！', theme: 'loft', categoryOrder: ['thermos', 'instrument', 'handbag', 'clothes', 'plush', 'tech', 'book', 'drink', 'snack', 'glasses', 'keys'] },
  { title: '收纳之王殿堂', subtitle: '第 40 关终极盛典，成就最强治愈收纳大师', theme: 'living_room', categoryOrder: ['handbag', 'thermos', 'instrument', 'plush', 'drink', 'glasses', 'keys', 'snack', 'book', 'clothes', 'tech'] },
];

function buildStageCategories(stageNum: number, order: CategoryId[]): StageCategorySpec[] {
  // Keep Stages 1-3 faithful to the well-tested opening curve
  if (stageNum === 1) {
    return [
      { categoryId: 'handbag', count: 4 },
      { categoryId: 'thermos', count: 5 },
      { categoryId: 'instrument', count: 4 },
      { categoryId: 'plush', count: 4 },
      { categoryId: 'drink', count: 4 },
      { categoryId: 'glasses', count: 3 },
      { categoryId: 'snack', count: 4 },
    ];
  }
  if (stageNum === 2) {
    return [
      { categoryId: 'clothes', count: 5 },
      { categoryId: 'plush', count: 4 },
      { categoryId: 'book', count: 4 },
      { categoryId: 'thermos', count: 4 },
      { categoryId: 'keys', count: 4 },
      { categoryId: 'glasses', count: 4 },
      { categoryId: 'handbag', count: 4 },
      { categoryId: 'snack', count: 4 },
    ];
  }
  if (stageNum === 3) {
    return [
      { categoryId: 'tech', count: 4 },
      { categoryId: 'book', count: 5 },
      { categoryId: 'instrument', count: 5 },
      { categoryId: 'drink', count: 4 },
      { categoryId: 'keys', count: 4 },
      { categoryId: 'thermos', count: 5 },
      { categoryId: 'handbag', count: 4 },
      { categoryId: 'clothes', count: 5 },
      { categoryId: 'snack', count: 4 },
    ];
  }

  // Smooth progressive density from Stage 4 to Stage 40 (never overwhelming, always completable)
  const uniqueOrder = Array.from(new Set([...order, ...ALL_CATEGORIES])).slice(0, order.length);
  return uniqueOrder.map((categoryId, idx) => {
    let count = 4;
    if (stageNum <= 10) {
      count = idx % 3 === 1 ? 5 : idx === uniqueOrder.length - 1 && stageNum <= 6 ? 3 : 4;
    } else if (stageNum <= 20) {
      count = idx % 2 === 0 ? 5 : 4;
    } else if (stageNum <= 30) {
      count = idx % 3 === 0 ? 5 : 4;
      if (stageNum >= 26 && idx % 4 === 1) count = 5;
    } else {
      // Chapter 4 (31-40): lush 4-5 items per category across 10-11 categories (44-54 items total)
      count = idx % 2 === 0 ? 5 : 4;
      if (stageNum === 40 && idx < 6) count = 5;
    }
    return { categoryId, count };
  });
}

export const STAGES: RoomStageConfig[] = STAGE_BLUEPRINTS.map((bp, i) => {
  const id = i + 1;
  const chapterMeta = CHAPTERS.find((c) => id >= c.startStage && id <= c.endStage) ?? CHAPTERS[0];
  const categories = buildStageCategories(id, bp.categoryOrder);
  const totalItems = categories.reduce((sum, c) => sum + c.count, 0);

  // Calibrated time budget: ~5.2s per item in Ch1, tightening smoothly to ~4.3s per item in Ch4
  const secPerItem = id <= 10 ? 5.6 : id <= 20 ? 5.1 : id <= 30 ? 4.7 : 4.4;
  const rawLimit =
    id === 1 ? 180 : id === 2 ? 210 : id === 3 ? 240 : Math.round((totalItems * secPerItem + 24) / 10) * 10;
  const timeLimitSec = Math.max(170, Math.min(280, rawLimit));
  const threeStarSec = Math.round(timeLimitSec * 0.4);
  const twoStarSec = Math.round(timeLimitSec * 0.2);

  return {
    id,
    chapter: chapterMeta.id,
    chapterTitle: chapterMeta.title,
    title: bp.title,
    subtitle: bp.subtitle,
    theme: bp.theme,
    categories,
    timeLimitSec,
    threeStarSec,
    twoStarSec,
  };
});

export function getStageById(stageId: number): RoomStageConfig {
  return STAGES.find((s) => s.id === stageId) ?? STAGES[0];
}

export function getStagesByChapter(chapterId: number): RoomStageConfig[] {
  return STAGES.filter((s) => s.chapter === chapterId);
}
