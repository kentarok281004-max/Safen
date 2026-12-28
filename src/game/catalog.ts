import {
  AnimalDefinition,
  AnimalId,
  CropDefinition,
  CropId,
  DecorationDefinition,
  FarmPlotState,
  FarmSaveState,
  FeedId,
  FeedMillDefinition,
  FeedMillState,
  ItemId,
  MarketOrder,
  MillId,
  PlacedDecoration,
  ProductId,
  UpgradeDefinition,
  UpgradeId,
} from './types';

export const FARM_ASSETS = {
  valleyBg: '/src/assets/images/farm_valley_bg_1798301103313.jpg',
  barnShed: '/src/assets/images/farm_barn_shed_1798301103031.jpg',
  farmerAvatar: '/src/assets/images/farm_farmer_avatar_1798303206942.jpg',
  goldDinar: '/src/assets/images/anime_gold_coin_1798303712178.jpg',
  chicken: '/src/assets/images/farm_chicken_icon_1798301103712.jpg',
  sheep: '/src/assets/images/farm_sheep_icon_1798302840331.jpg',
  goat: '/src/assets/images/farm_goat_icon_1798302841475.jpg',
  cow: '/src/assets/images/farm_cow_icon_1798301104159.jpg',
  peacock: '/src/assets/images/farm_peacock_icon_1798306433327.jpg',
  pig: '/src/assets/images/farm_pig_icon_1798306433051.jpg',
} as const;

export const CROPS: CropDefinition[] = [
  {
    id: 'wheat',
    name: 'گەنم',
    description: 'خێرا گەشە دەکات و بۆ دەستپێک زۆر گونجاوە',
    growSeconds: 8,
    seedCost: 10,
    sellPrice: 24,
    xp: 8,
    unlockLevel: 1,
    accentHex: '#D89E24',
  },
  {
    id: 'corn',
    name: 'گەنمەشامی',
    description: 'دانەوێڵەی زەرد و سەرەکی بۆ عەلەفی مریشک و ئاژەڵەکان',
    growSeconds: 10,
    seedCost: 14,
    sellPrice: 34,
    xp: 10,
    unlockLevel: 2,
    accentHex: '#E5A823',
  },
  {
    id: 'watermelon',
    name: 'شۆتی',
    description: 'بەرهەمی گەورە و قازانجێکی زۆر',
    growSeconds: 14,
    seedCost: 22,
    sellPrice: 54,
    xp: 14,
    unlockLevel: 3,
    accentHex: '#2E7043',
  },
  {
    id: 'fava_bean',
    name: 'باقڵە',
    description: 'پاقلەمەنی سەوزی تازە و بەناوبانگی بەهار',
    growSeconds: 17,
    seedCost: 28,
    sellPrice: 70,
    xp: 17,
    unlockLevel: 4,
    accentHex: '#5D9942',
  },
  {
    id: 'barley',
    name: 'جۆ',
    description: 'دانەوێڵەیەکی زێڕینی بەهێز و بەسوود بۆ کێڵگە',
    growSeconds: 20,
    seedCost: 36,
    sellPrice: 90,
    xp: 20,
    unlockLevel: 5,
    accentHex: '#C9A84C',
  },
  {
    id: 'flower',
    name: 'گوڵ',
    description: 'دەستە گوڵی ڕەنگاوڕەنگ و بۆنخۆش بۆ بازاڕ',
    growSeconds: 24,
    seedCost: 48,
    sellPrice: 122,
    xp: 25,
    unlockLevel: 6,
    accentHex: '#E85C9E',
  },
  {
    id: 'cabbage',
    name: 'کەلەرم',
    description: 'گەڵای سەوزی تەڕ و پڕ لە سوود بۆ چێشتلێنان',
    growSeconds: 28,
    seedCost: 62,
    sellPrice: 158,
    xp: 30,
    unlockLevel: 7,
    accentHex: '#4E9A57',
  },
  {
    id: 'tomato',
    name: 'تەماتە',
    description: 'بەرهەمی سووری تەڕ و بەسوود',
    growSeconds: 32,
    seedCost: 78,
    sellPrice: 200,
    xp: 36,
    unlockLevel: 8,
    accentHex: '#C9382B',
  },
  {
    id: 'potato',
    name: 'پەتاتە',
    description: 'بەرهەمێکی زەمینیی بەتام و زۆر سوودمەند',
    growSeconds: 36,
    seedCost: 95,
    sellPrice: 248,
    xp: 42,
    unlockLevel: 9,
    accentHex: '#C89B5E',
  },
  {
    id: 'cucumber',
    name: 'خەیار',
    description: 'سەوزەی فێنک و بەتام بۆ بازاڕ',
    growSeconds: 40,
    seedCost: 115,
    sellPrice: 305,
    xp: 48,
    unlockLevel: 10,
    accentHex: '#3C853C',
  },
  {
    id: 'fig',
    name: 'هەنجیر',
    description: 'میوەی شیرین و دەگمەنی باخە بەهارییەکان',
    growSeconds: 44,
    seedCost: 140,
    sellPrice: 375,
    xp: 56,
    unlockLevel: 11,
    accentHex: '#6F3B82',
  },
  {
    id: 'sarmahub',
    name: 'سەمەرخوب',
    description: 'بەرهەمێکی تایبەت و گرانبەهای گەڵاسەوز',
    growSeconds: 48,
    seedCost: 168,
    sellPrice: 455,
    xp: 65,
    unlockLevel: 12,
    accentHex: '#2D8C7C',
  },
  {
    id: 'pomegranate',
    name: 'هەنار',
    description: 'میوەی دڵڕفێن و بەنرخی کوێستانەکان',
    growSeconds: 52,
    seedCost: 195,
    sellPrice: 530,
    xp: 74,
    unlockLevel: 13,
    accentHex: '#A62135',
  },
  {
    id: 'saffron',
    name: 'زەعفەران',
    description: 'گوڵی دەگمەن و گرانبەهای شاخەکان',
    growSeconds: 56,
    seedCost: 230,
    sellPrice: 640,
    xp: 85,
    unlockLevel: 14,
    accentHex: '#8E3EA8',
  },
];

export const CROP_MAP: Record<CropId, CropDefinition> = Object.fromEntries(
  CROPS.map((crop) => [crop.id, crop])
) as Record<CropId, CropDefinition>;

export const ANIMALS: AnimalDefinition[] = [
  {
    id: 'chicken',
    name: 'مریشک',
    penName: 'قەفەزی مریشک',
    productId: 'egg',
    productName: 'هێلکە',
    cost: 5000,
    extraBaseCost: 2500,
    secondPenCost: 15000,
    feedCost: 14,
    produceSeconds: 18,
    productSellPrice: 52,
    xp: 16,
    unlockLevel: 5,
    secondPenUnlockLevel: 35,
    imageUrl: FARM_ASSETS.chicken,
  },
  {
    id: 'sheep',
    name: 'مەڕ',
    penName: 'قەفەزی مەڕ',
    productId: 'wool',
    productName: 'خوری',
    cost: 7500,
    extraBaseCost: 3750,
    secondPenCost: 18000,
    feedCost: 22,
    produceSeconds: 26,
    productSellPrice: 105,
    xp: 24,
    unlockLevel: 10,
    secondPenUnlockLevel: 40,
    imageUrl: FARM_ASSETS.sheep,
  },
  {
    id: 'cow',
    name: 'مانگا',
    penName: 'قەفەزی مانگا',
    productId: 'milk',
    productName: 'شیر',
    cost: 10000,
    extraBaseCost: 5000,
    secondPenCost: 22000,
    feedCost: 32,
    produceSeconds: 32,
    productSellPrice: 168,
    xp: 34,
    unlockLevel: 15,
    secondPenUnlockLevel: 45,
    imageUrl: FARM_ASSETS.cow,
  },
  {
    id: 'goat',
    name: 'بزن',
    penName: 'قەفەزی بزن',
    productId: 'cheese',
    productName: 'پەنیر',
    cost: 12000,
    extraBaseCost: 6000,
    secondPenCost: 25000,
    feedCost: 26,
    produceSeconds: 28,
    productSellPrice: 132,
    xp: 28,
    unlockLevel: 20,
    secondPenUnlockLevel: 50,
    imageUrl: FARM_ASSETS.goat,
  },
  {
    id: 'pig',
    name: 'بەراز',
    penName: 'قەفەزی بەراز',
    productId: 'truffle',
    productName: 'تڕۆفڵ',
    cost: 14000,
    extraBaseCost: 7000,
    secondPenCost: 28000,
    feedCost: 40,
    produceSeconds: 38,
    productSellPrice: 265,
    xp: 50,
    unlockLevel: 25,
    secondPenUnlockLevel: 55,
    imageUrl: FARM_ASSETS.pig,
  },
  {
    id: 'peacock',
    name: 'تاوس',
    penName: 'قەفەزی تاوس',
    productId: 'feather',
    productName: 'پەڕی تاوس',
    cost: 16000,
    extraBaseCost: 8000,
    secondPenCost: 32000,
    feedCost: 36,
    produceSeconds: 34,
    productSellPrice: 225,
    xp: 44,
    unlockLevel: 30,
    secondPenUnlockLevel: 60,
    imageUrl: FARM_ASSETS.peacock,
  },
];

export const ANIMAL_MAP: Record<AnimalId, AnimalDefinition> = Object.fromEntries(
  ANIMALS.map((a) => [a.id, a])
) as Record<AnimalId, AnimalDefinition>;

export const MAX_PEN_UPGRADE_LEVEL = 5;

/** Player level required for each pen upgrade tier (1→5), distributed up to level 60. */
export const PEN_UPGRADE_PLAYER_LEVELS = [10, 20, 30, 45, 60] as const;

/** Maximum animals allowed inside a single pen based on THAT pen's upgrade level.
 * Upgrade 0 (start) = 1 animal, up to Upgrade 5 = 6 animals (1 starter + 5 added). */
export function getPenMaxCapacity(penUpgradeLevel: number): number {
  const lvl = Math.max(0, Math.min(MAX_PEN_UPGRADE_LEVEL, Math.floor(penUpgradeLevel || 0)));
  return 1 + lvl;
}

export function getNextPenUpgradePlayerLevel(
  animalId: AnimalId,
  penIndex: 0 | 1,
  currentPenLevel: number
): number | null {
  const lvl = Math.max(0, Math.floor(currentPenLevel || 0));
  if (lvl >= MAX_PEN_UPGRADE_LEVEL) return null;
  const unlockLvl = getPenUnlockLevel(animalId, penIndex);
  return Math.min(60, unlockLvl + (lvl + 1) * 5);
}

const PEN_UPGRADE_TIERS = [7500, 15000, 30000, 60000, 120000] as const;

const PEN_UPGRADE_MULTIPLIER: Record<AnimalId, number> = {
  chicken: 1,
  sheep: 1.5,
  cow: 2,
  goat: 2.4,
  pig: 2.8,
  peacock: 3.2,
};

export function getPenUpgradeCost(animalId: AnimalId, currentPenLevel: number): number {
  const lvl = Math.max(0, Math.min(PEN_UPGRADE_TIERS.length - 1, Math.floor(currentPenLevel || 0)));
  const mult = PEN_UPGRADE_MULTIPLIER[animalId] ?? 1;
  return Math.round((PEN_UPGRADE_TIERS[lvl] * mult) / 500) * 500;
}

export function makePenKey(animalId: AnimalId, penIndex: 0 | 1): `${AnimalId}:${0 | 1}` {
  return `${animalId}:${penIndex}`;
}

export function getPenUnlockLevel(animalId: AnimalId, penIndex: 0 | 1): number {
  const def = ANIMAL_MAP[animalId];
  return penIndex === 0 ? def.unlockLevel : def.secondPenUnlockLevel;
}

export function getPenUnlockCost(animalId: AnimalId, penIndex: 0 | 1): number {
  const def = ANIMAL_MAP[animalId];
  return penIndex === 0 ? def.cost : def.secondPenCost;
}

export function getAnimalBuyCost(animalId: AnimalId, ownedCount: number): number {
  const def = ANIMAL_MAP[animalId];
  if (ownedCount <= 0) return def.cost;
  return Math.round(def.extraBaseCost * Math.pow(2, ownedCount - 1));
}

export function getPenFeedCost(animalId: AnimalId, ownedCount: number): number {
  const def = ANIMAL_MAP[animalId];
  const count = Math.max(1, ownedCount);
  // Higher feed cost when you have multiple animals in the pen!
  return Math.round(def.feedCost * count * (count >= 2 ? 1.15 : 1));
}

export function getPenYield(ownedCount: number): number {
  if (ownedCount <= 1) return 1;
  // 2 animals -> 3 items, 3 animals -> 5 items! Big reward for expanding the herd!
  return ownedCount + Math.floor(ownedCount / 2);
}

export function getPenDurationMs(animalId: AnimalId, ownedCount: number): number {
  const def = ANIMAL_MAP[animalId];
  const extra = Math.max(0, ownedCount - 1);
  // Each extra animal speeds up production by 18% (min 45% of base duration)
  const factor = Math.max(0.45, 1 - extra * 0.18);
  return Math.round(def.produceSeconds * 1000 * factor);
}

export const PRODUCT_META: Record<ProductId, { name: string; sellPrice: number }> = {
  egg: { name: 'هێلکە', sellPrice: 52 },
  wool: { name: 'خوری', sellPrice: 105 },
  cheese: { name: 'پەنیر', sellPrice: 132 },
  milk: { name: 'شیر', sellPrice: 168 },
  feather: { name: 'پەڕی تاوس', sellPrice: 225 },
  truffle: { name: 'تڕۆفڵ', sellPrice: 265 },
};

export const FEED_MILLS: FeedMillDefinition[] = [
  {
    id: 'chicken_mill',
    feedId: 'chicken_feed',
    name: 'ئامێری عەلەفی مریشک',
    feedName: 'عەلەفی مریشک',
    description: 'تێکەڵەی گەنمەشامی و گەنم بۆ هێلکەدانی خێراتر و تەندروستی مریشکەکان',
    targetAnimals: ['chicken'],
    ingredients: { corn: 1, wheat: 1 },
    outputQty: 2,
    craftSeconds: 6,
    xp: 14,
    unlockLevel: 5,
    accentHex: '#C9442B',
    roofColor: 0xc9442b,
    bodyColor: 0xfff3dc,
  },
  {
    id: 'sheep_goat_mill',
    feedId: 'sheep_goat_feed',
    name: 'ئامێری عەلەفی بزن و مەڕ',
    feedName: 'عەلەفی بزن و مەڕ',
    description: 'عەلەفی دەوڵەمەند بە سێ بەرهەم: گەنم، گەنمەشامی و تەماتە بۆ مەڕ و بزن',
    targetAnimals: ['sheep', 'goat'],
    ingredients: { wheat: 1, corn: 1, tomato: 1 },
    outputQty: 2,
    craftSeconds: 8,
    xp: 20,
    unlockLevel: 10,
    accentHex: '#3E7A34',
    roofColor: 0x3e7a34,
    bodyColor: 0xeef5e2,
  },
  {
    id: 'pig_peacock_mill',
    feedId: 'pig_peacock_feed',
    name: 'ئامێری عەلەفی بەراز و تاوس',
    feedName: 'عەلەفی بەراز و تاوس',
    description: 'تێکەڵەی بەتام و میوەیی لە هەنار و شۆتی بۆ بەراز و تاوسەکان',
    targetAnimals: ['pig', 'peacock'],
    ingredients: { pomegranate: 1, watermelon: 1 },
    outputQty: 2,
    craftSeconds: 10,
    xp: 32,
    unlockLevel: 25,
    accentHex: '#1E889B',
    roofColor: 0x1e889b,
    bodyColor: 0xe3f4f2,
  },
  {
    id: 'cow_mill',
    feedId: 'cow_feed',
    name: 'ئامێری عەلەفی مانگا',
    feedName: 'عەلەفی مانگا',
    description: 'تێکەڵەی بەهێزکەری گەنمەشامی و خەیار بۆ شیری زیاتری مانگاکان',
    targetAnimals: ['cow'],
    ingredients: { corn: 1, cucumber: 1 },
    outputQty: 2,
    craftSeconds: 9,
    xp: 24,
    unlockLevel: 15,
    accentHex: '#3B66A8',
    roofColor: 0x3b66a8,
    bodyColor: 0xe8eff8,
  },
];

export const FEED_MILL_MAP: Record<MillId, FeedMillDefinition> = Object.fromEntries(
  FEED_MILLS.map((m) => [m.id, m])
) as Record<MillId, FeedMillDefinition>;

export const ANIMAL_FEED_MAP: Record<AnimalId, FeedMillDefinition> = {
  chicken: FEED_MILL_MAP.chicken_mill,
  sheep: FEED_MILL_MAP.sheep_goat_mill,
  goat: FEED_MILL_MAP.sheep_goat_mill,
  pig: FEED_MILL_MAP.pig_peacock_mill,
  peacock: FEED_MILL_MAP.pig_peacock_mill,
  cow: FEED_MILL_MAP.cow_mill,
};

export const FEED_NAMES: Record<FeedId, string> = {
  chicken_feed: 'عەلەفی مریشک',
  sheep_goat_feed: 'عەلەفی بزن و مەڕ',
  pig_peacock_feed: 'عەلەفی بەراز و تاوس',
  cow_feed: 'عەلەفی مانگا',
};

export function createInitialFeedInventory(): Record<FeedId, number> {
  return {
    chicken_feed: 0,
    sheep_goat_feed: 0,
    pig_peacock_feed: 0,
    cow_feed: 0,
  };
}

export function createInitialFeedMills(): FeedMillState[] {
  return FEED_MILLS.map((m) => ({
    millId: m.id,
    crafting: false,
    progressMs: 0,
    durationMs: m.craftSeconds * 1000,
    readyCount: 0,
  }));
}

export const ITEM_NAMES: Record<ItemId, string> = {
  wheat: 'گەنم',
  corn: 'گەنمەشامی',
  watermelon: 'شۆتی',
  fava_bean: 'باقڵە',
  barley: 'جۆ',
  flower: 'گوڵ',
  cabbage: 'کەلەرم',
  tomato: 'تەماتە',
  potato: 'پەتاتە',
  cucumber: 'خەیار',
  fig: 'هەنجیر',
  sarmahub: 'سەمەرخوب',
  pomegranate: 'هەنار',
  saffron: 'زەعفەران',
  chia: 'جیا',
  egg: 'هێلکە',
  wool: 'خوری',
  cheese: 'پەنیر',
  milk: 'شیر',
  feather: 'پەڕی تاوس',
  truffle: 'تڕۆفڵ',
};

export const ALL_ITEM_IDS: ItemId[] = [
  'wheat',
  'corn',
  'watermelon',
  'fava_bean',
  'barley',
  'flower',
  'cabbage',
  'tomato',
  'potato',
  'cucumber',
  'fig',
  'sarmahub',
  'pomegranate',
  'saffron',
  'egg',
  'wool',
  'cheese',
  'milk',
  'feather',
  'truffle',
];

export const UPGRADES: UpgradeDefinition[] = [
  {
    id: 'field_size',
    name: 'گەورەکردنی کێڵگە',
    description: 'ڕووبەری کێڵگەکەت وردە وردە گەورەتر دەکات (٣×٣ ← ٤×٤ ← ٥×٥ ... تا ١٢×١٢)',
    maxLevel: 9,
    costs: [5000, 15000, 25000, 40000, 60000, 85000, 115000, 150000, 200000],
    effectLabel: (lvl) => {
      const n = BASE_FIELD_SIZE + lvl;
      return `${n}×${n} (${n * n} خانە)`;
    },
  },
  {
    id: 'soil_quality',
    name: 'پیتی زەوی',
    description: 'چانسی دروێنەی دووبارە (٢ بەرهەم پێکەوە) زیاد دەکات',
    maxLevel: 3,
    costs: [180, 380, 720],
    effectLabel: (lvl) => `${lvl * 22}% چانسی دووبارە`,
  },
  {
    id: 'harvest_basket',
    name: 'سەبەتەی بازاڕ',
    description: 'نرخی فرۆشتنی هەموو بەرهەمەکان بەرز دەکاتەوە',
    maxLevel: 4,
    costs: [150, 340, 650, 1100],
    effectLabel: (lvl) => `+${lvl * 15}% نرخی فرۆشتن`,
  },
];

export const BASE_FIELD_SIZE = 3;
export const MAX_FIELD_SIZE = 12;

export function getFieldGridSize(fieldSizeUpgradeLevel: number): number {
  const maxStep = MAX_FIELD_SIZE - BASE_FIELD_SIZE;
  const lvl = Math.max(0, Math.min(maxStep, Math.floor(fieldSizeUpgradeLevel || 0)));
  return BASE_FIELD_SIZE + lvl;
}

export function createPlotsForGrid(gridSize: number): FarmPlotState[] {
  const total = gridSize * gridSize;
  const plots: FarmPlotState[] = [];
  for (let id = 0; id < total; id++) {
    plots.push({
      id,
      unlocked: true,
      unlockCost: 0,
      cropId: null,
      progressMs: 0,
      durationMs: 0,
      watered: false,
      waterBonusMs: 0,
    });
  }
  return plots;
}

export const PLOT_UNLOCK_COSTS = Array.from(
  { length: BASE_FIELD_SIZE * BASE_FIELD_SIZE },
  () => 0
);

export const DAY_DURATION_MS = 120_000;

export function xpForNextLevel(level: number): number {
  return Math.round(70 + (level - 1) * 55 + Math.pow(level - 1, 1.45) * 20);
}

export function getSellPrice(itemId: ItemId, basketLevel: number): number {
  const base =
    itemId in CROP_MAP
      ? CROP_MAP[itemId as CropId].sellPrice
      : PRODUCT_META[itemId as ProductId].sellPrice;
  const multiplier = 1 + basketLevel * 0.15;
  return Math.round(base * multiplier);
}

export function getWaterSpeedMultiplier(wateringLevel: number): number {
  return 1.35 + wateringLevel * 0.25;
}

export function getDayPhaseLabel(dayElapsedMs: number): string {
  const ratio = (dayElapsedMs % DAY_DURATION_MS) / DAY_DURATION_MS;
  if (ratio < 0.28) return 'بەیانی';
  if (ratio < 0.62) return 'نیوەڕۆ';
  if (ratio < 0.85) return 'ئێوارە';
  return 'شەو';
}

const BUYER_NAMES = [
  'کاکە هێمن',
  'خاتوو ڕاز',
  'نانەواخانەی گوند',
  'باجی شنۆ',
  'دووکانی بەهار',
  'مامۆستا کارزان',
  'خاتوو شلێر',
  'چێشتخانەی دۆڵ',
];

function pickRandom<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

export function generateOrder(level: number, existingIds: string[] = []): MarketOrder {
  const unlockedCrops = CROPS.filter((c) => c.unlockLevel <= level).map((c) => c.id);
  const unlockedProducts = ANIMALS.filter((a) => a.unlockLevel <= level).map((a) => a.productId);
  const pool: ItemId[] = [...unlockedCrops, ...unlockedProducts];

  const itemCount = Math.random() < 0.55 && pool.length >= 2 ? 2 : 1;
  const chosen: ItemId[] = [];
  while (chosen.length < itemCount) {
    const candidate = pickRandom(pool);
    if (!chosen.includes(candidate)) chosen.push(candidate);
  }

  const items: Partial<Record<ItemId, number>> = {};
  let baseValue = 0;

  for (const id of chosen) {
    const isProduct = id in PRODUCT_META;
    const qty = isProduct
      ? Math.max(1, Math.min(3, Math.floor(Math.random() * 2) + 1))
      : Math.max(2, Math.min(5, Math.floor(Math.random() * 3) + 2));
    items[id] = qty;
    baseValue += getSellPrice(id, 0) * qty;
  }

  const bonusCoins = Math.round(baseValue * 0.35 + 20);
  const bonusXp = Math.round(16 + baseValue * 0.08);
  let id = `ord_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  while (existingIds.includes(id)) {
    id = `ord_${Date.now()}_${Math.floor(Math.random() * 99999)}`;
  }

  return {
    id,
    buyerName: pickRandom(BUYER_NAMES),
    items,
    bonusCoins,
    bonusXp,
  };
}

export function createInitialInventory(): Record<ItemId, number> {
  return {
    wheat: 0,
    corn: 0,
    watermelon: 0,
    fava_bean: 0,
    barley: 0,
    flower: 0,
    cabbage: 0,
    tomato: 0,
    potato: 0,
    cucumber: 0,
    fig: 0,
    sarmahub: 0,
    pomegranate: 0,
    saffron: 0,
    chia: 0,
    egg: 0,
    wool: 0,
    cheese: 0,
    milk: 0,
    feather: 0,
    truffle: 0,
  };
}

export const DECORATIONS: DecorationDefinition[] = [
  {
    id: 'flower_patch',
    name: 'گوڵە بەهارە',
    cost: 25,
    description: 'دەستەیەک گوڵی ڕەنگاوڕەنگی بەهار',
  },
  {
    id: 'hay_bale',
    name: 'کاڵای کا',
    cost: 30,
    description: 'کاڵای زێڕینی کا بۆ ڕازاندنەوەی کێڵگە',
  },
  {
    id: 'fence_seg',
    name: 'پەرژینی دار',
    cost: 20,
    description: 'پەرژینی دارینی جوان بۆ جیاکردنەوەی بەشەکان',
  },
  {
    id: 'lantern',
    name: 'چرای باخچە',
    cost: 55,
    description: 'شەوان بە ڕووناکیی گەرم کێڵگە دەڕازێنێتەوە',
  },
  {
    id: 'pine_tree',
    name: 'داری سنۆبەر',
    cost: 65,
    description: 'دارێکی سەوزی بەردەوام',
  },
  {
    id: 'apple_tree',
    name: 'داری سێو',
    cost: 90,
    description: 'داری سێوی جوان بە میوەی سوورەوە',
  },
  {
    id: 'well',
    name: 'بیری بەردین',
    cost: 160,
    description: 'بیری ئاوی بەردین بە سەتڵی دارینەوە',
  },
  {
    id: 'windmill',
    name: 'ئاشەبا',
    cost: 280,
    description: 'ئاشەبایەکی گەڕۆک و جوان لە ناوەڕاستی دۆڵ',
  },
];

export const DECORATION_MAP = Object.fromEntries(
  DECORATIONS.map((d) => [d.id, d])
) as Record<DecorationDefinition['id'], DecorationDefinition>;

export const INITIAL_DECORATIONS: PlacedDecoration[] = [
  { id: 'dec_hay_1', kind: 'hay_bale', x: -6.2, z: -7.6, rotationY: 0.25 },
  { id: 'dec_hay_2', kind: 'hay_bale', x: -5.1, z: -8.0, rotationY: -0.4 },
  { id: 'dec_wind_1', kind: 'windmill', x: -12.6, z: -7.2, rotationY: 0.5 },
  { id: 'dec_lantern_1', kind: 'lantern', x: 0.6, z: 4.8, rotationY: 0 },
  { id: 'dec_lantern_2', kind: 'lantern', x: 1.8, z: 1.65, rotationY: 0 },
  { id: 'dec_apple_1', kind: 'apple_tree', x: -16.8, z: 11.4, rotationY: 0.8 },
  { id: 'dec_apple_2', kind: 'apple_tree', x: 22.8, z: -4.8, rotationY: 1.9 },
  { id: 'dec_flower_1', kind: 'flower_patch', x: -2.2, z: 10.6, rotationY: 0.3 },
  { id: 'dec_flower_2', kind: 'flower_patch', x: 1.1, z: 8.2, rotationY: 1.1 },
];

export function createInitialSaveState(): FarmSaveState {
  const plots = createPlotsForGrid(BASE_FIELD_SIZE);
  // Seed a lively starter wheat patch on the 3×3 grid (indices 0..8)
  plots[0] = {
    ...plots[0],
    cropId: 'wheat',
    progressMs: 8000,
    durationMs: 8000,
    watered: true,
  };
  plots[1] = {
    ...plots[1],
    cropId: 'wheat',
    progressMs: 8000,
    durationMs: 8000,
    watered: true,
  };
  plots[2] = {
    ...plots[2],
    cropId: 'wheat',
    progressMs: 5500,
    durationMs: 8000,
    watered: true,
  };
  plots[3] = {
    ...plots[3],
    cropId: 'wheat',
    progressMs: 3200,
    durationMs: 8000,
    watered: true,
  };

  const o1 = generateOrder(1);
  const o2 = generateOrder(1, [o1.id]);
  const o3 = generateOrder(1, [o1.id, o2.id]);

  return {
    version: 1,
    coins: 220,
    xp: 0,
    level: 1,
    day: 1,
    dayElapsedMs: 18_000,
    weather: 'sunny',
    weatherRemainingMs: 65_000,
    totalHarvested: 0,
    totalEarned: 0,
    inventory: createInitialInventory(),
    feedInventory: createInitialFeedInventory(),
    feedMills: createInitialFeedMills(),
    plots,
    animals: [],
    unlockedPens: [],
    penLevels: {},
    decorations: INITIAL_DECORATIONS.map((d) => ({ ...d })),
    upgrades: {
      field_size: 0,
      watering_can: 0,
      soil_quality: 0,
      auto_rain: 0,
      harvest_basket: 0,
    },
    orders: [
      { ...o1, items: { wheat: 3 }, bonusCoins: 35, bonusXp: 18 },
      { ...o2, items: { wheat: 4 }, bonusCoins: 45, bonusXp: 22 },
      o3,
    ],
    muted: false,
    lastSavedAt: Date.now(),
  };
}
