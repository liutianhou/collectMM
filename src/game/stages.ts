import type { RoomStageConfig } from './types';

export const STAGES: RoomStageConfig[] = [
  {
    id: 1,
    title: '混乱的客厅',
    subtitle: '沙发与茶几堆满杂物，按箱分类清清爽爽',
    theme: 'living_room',
    categories: [
      { categoryId: 'handbag', count: 4 },
      { categoryId: 'thermos', count: 5 },
      { categoryId: 'instrument', count: 4 },
      { categoryId: 'plush', count: 4 },
      { categoryId: 'drink', count: 4 },
      { categoryId: 'glasses', count: 3 },
      { categoryId: 'snack', count: 4 },
    ],
    timeLimitSec: 180,
    threeStarSec: 75,
    twoStarSec: 35,
  },
  {
    id: 2,
    title: '杂乱的卧室',
    subtitle: '把床头与地板上的衣物玩偶统统归位',
    theme: 'bedroom',
    categories: [
      { categoryId: 'clothes', count: 5 },
      { categoryId: 'plush', count: 4 },
      { categoryId: 'book', count: 4 },
      { categoryId: 'thermos', count: 4 },
      { categoryId: 'keys', count: 4 },
      { categoryId: 'glasses', count: 4 },
      { categoryId: 'handbag', count: 4 },
      { categoryId: 'snack', count: 4 },
    ],
    timeLimitSec: 210,
    threeStarSec: 85,
    twoStarSec: 40,
  },
  {
    id: 3,
    title: '凌乱的书房',
    subtitle: '海量杂物终极收纳大挑战',
    theme: 'study',
    categories: [
      { categoryId: 'tech', count: 4 },
      { categoryId: 'book', count: 5 },
      { categoryId: 'instrument', count: 5 },
      { categoryId: 'drink', count: 4 },
      { categoryId: 'keys', count: 4 },
      { categoryId: 'thermos', count: 5 },
      { categoryId: 'handbag', count: 4 },
      { categoryId: 'clothes', count: 5 },
      { categoryId: 'snack', count: 4 },
    ],
    timeLimitSec: 240,
    threeStarSec: 95,
    twoStarSec: 45,
  },
];

export function getStageById(stageId: number): RoomStageConfig {
  return STAGES.find((s) => s.id === stageId) ?? STAGES[0];
}
