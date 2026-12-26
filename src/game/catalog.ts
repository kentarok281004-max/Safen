import {
  AnimalDefinition,
  AnimalId,
  CropDefinition,
  CropId,
  DecorationDefinition,
  FarmSaveState,
  ItemId,
  MarketOrder,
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
  bee: '/src/assets/images/farm_bee_icon_1798302840392.jpg',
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
    id: 'tomato',
    name: 'تەماتە',
    description: 'بەرهەمی سووری تەڕ و بەسوود',
    growSeconds: 14,
    seedCost: 22,
    sellPrice: 52,
    xp: 14,
    unlockLevel: 1,
    accentHex: '#C9382B',
  },
  {
    id: 'cucumber',
    name: 'خەیار',
    description: 'سەوزەی فێنک و بەتام بۆ بازاڕ',
    growSeconds: 19,
    seedCost: 34,
    sellPrice: 82,
    xp: 19,
    unlockLevel: 2,
    accentHex: '#3C853C',
  },
  {
    id: 'pomegranate',
    name: 'هەنار',
    description: 'میوەی دڵڕفێن و بەنرخی کوێستانەکان',
    growSeconds: 26,
    seedCost: 58,
    sellPrice: 145,
    xp: 28,
    unlockLevel: 2,
    accentHex: '#A62135',
  },
  {
    id: 'watermelon',
    name: 'شوتی',
    description: 'بەرهەمی گەورە و قازانجێکی زۆر',
    growSeconds: 34,
    seedCost: 85,
    sellPrice: 215,
    xp: 38,
    unlockLevel: 3,
    accentHex: '#2E7043',
  },
  {
    id: 'saffron',
    name: 'زەعفەران',
    description: 'گوڵی دەگمەن و گرانبەهای شاخەکان',
    growSeconds: 42,
    seedCost: 135,
    sellPrice: 360,
    xp: 56,
    unlockLevel: 4,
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
    cost: 120,
    extraBaseCost: 500,
    feedCost: 14,
    produceSeconds: 18,
    productSellPrice: 52,
    xp: 16,
    unlockLevel: 1,
    imageUrl: FARM_ASSETS.chicken,
  },
  {
    id: 'sheep',
    name: 'مەڕ',
    penName: 'قەفەزی مەڕ',
    productId: 'wool',
    productName: 'خوری',
    cost: 260,
    extraBaseCost: 500,
    feedCost: 22,
    produceSeconds: 26,
    productSellPrice: 105,
    xp: 24,
    unlockLevel: 1,
    imageUrl: FARM_ASSETS.sheep,
  },
  {
    id: 'goat',
    name: 'بزن',
    penName: 'قەفەزی بزن',
    productId: 'cheese',
    productName: 'پەنیر',
    cost: 340,
    extraBaseCost: 600,
    feedCost: 26,
    produceSeconds: 28,
    productSellPrice: 132,
    xp: 28,
    unlockLevel: 2,
    imageUrl: FARM_ASSETS.goat,
  },
  {
    id: 'cow',
    name: 'مانگا',
    penName: 'قەفەزی مانگا',
    productId: 'milk',
    productName: 'شیر',
    cost: 440,
    extraBaseCost: 750,
    feedCost: 32,
    produceSeconds: 32,
    productSellPrice: 168,
    xp: 34,
    unlockLevel: 2,
    imageUrl: FARM_ASSETS.cow,
  },
  {
    id: 'bee',
    name: 'هەنگ',
    penName: 'شانەی هەنگ',
    productId: 'honey',
    productName: 'هەنگوین',
    cost: 640,
    extraBaseCost: 900,
    feedCost: 36,
    produceSeconds: 38,
    productSellPrice: 255,
    xp: 48,
    unlockLevel: 3,
    imageUrl: FARM_ASSETS.bee,
  },
];

export const ANIMAL_MAP: Record<AnimalId, AnimalDefinition> = Object.fromEntries(
  ANIMALS.map((a) => [a.id, a])
) as Record<AnimalId, AnimalDefinition>;

export function getAnimalBuyCost(animalId: AnimalId, ownedCount: number): number {
  const def = ANIMAL_MAP[animalId];
  if (ownedCount === 0) return def.cost;
  return def.extraBaseCost + (ownedCount - 1) * 350;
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
  honey: { name: 'هەنگوین', sellPrice: 255 },
};

export const ITEM_NAMES: Record<ItemId, string> = {
  wheat: 'گەنم',
  tomato: 'تەماتە',
  cucumber: 'خەیار',
  pomegranate: 'هەنار',
  watermelon: 'شوتی',
  saffron: 'زەعفەران',
  egg: 'هێلکە',
  wool: 'خوری',
  cheese: 'پەنیر',
  milk: 'شیر',
  honey: 'هەنگوین',
};

export const ALL_ITEM_IDS: ItemId[] = [
  'wheat',
  'tomato',
  'cucumber',
  'pomegranate',
  'watermelon',
  'saffron',
  'egg',
  'wool',
  'cheese',
  'milk',
  'honey',
];

export const UPGRADES: UpgradeDefinition[] = [
  {
    id: 'watering_can',
    name: 'ئاودانی خێرا',
    description: 'خێرایی گەشەی بەرهەمە ئاودراوەکان زیاتر دەکات',
    maxLevel: 3,
    costs: [120, 280, 560],
    effectLabel: (lvl) => `+${lvl * 25}% خێرایی`,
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
  {
    id: 'auto_rain',
    name: 'ئاودانی خۆکار',
    description: 'زەوییە وشکەکان بە شێوەی خۆکار ئاو دەدات',
    maxLevel: 2,
    costs: [420, 920],
    effectLabel: (lvl) => (lvl === 1 ? 'هەر ١٢ چرکە' : 'هەر ٦ چرکە'),
  },
];

export const PLOT_UNLOCK_COSTS = [
  0, 0, 0, 0,
  0, 0, 0, 0,
  60, 95, 140, 200,
  280, 380, 520, 700,
];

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
    tomato: 0,
    cucumber: 0,
    pomegranate: 0,
    watermelon: 0,
    saffron: 0,
    egg: 0,
    wool: 0,
    cheese: 0,
    milk: 0,
    honey: 0,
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
  { id: 'dec_well_1', kind: 'well', x: -0.6, z: 6.4, rotationY: 0.4 },
  { id: 'dec_hay_1', kind: 'hay_bale', x: -8.6, z: -2.6, rotationY: 0.25 },
  { id: 'dec_hay_2', kind: 'hay_bale', x: -7.5, z: -3.2, rotationY: -0.4 },
  { id: 'dec_wind_1', kind: 'windmill', x: -12.2, z: -7.2, rotationY: 0.5 },
  { id: 'dec_lantern_1', kind: 'lantern', x: -2.6, z: 5.4, rotationY: 0 },
  { id: 'dec_lantern_2', kind: 'lantern', x: 5.5, z: -2.2, rotationY: 0 },
  { id: 'dec_apple_1', kind: 'apple_tree', x: -11.5, z: 4.5, rotationY: 0.8 },
  { id: 'dec_apple_2', kind: 'apple_tree', x: 14.8, z: -7.0, rotationY: 1.9 },
  { id: 'dec_flower_1', kind: 'flower_patch', x: -5.4, z: 7.2, rotationY: 0.3 },
  { id: 'dec_flower_2', kind: 'flower_patch', x: 1.1, z: 8.2, rotationY: 1.1 },
];

export function createInitialSaveState(): FarmSaveState {
  const plots = PLOT_UNLOCK_COSTS.map((unlockCost, id) => {
    const unlocked = id < 8;
    if (id === 0 || id === 1) {
      return {
        id,
        unlocked,
        unlockCost,
        cropId: 'wheat' as CropId,
        progressMs: 8000,
        durationMs: 8000,
        watered: true,
        waterBonusMs: 0,
      };
    }
    if (id === 2) {
      return {
        id,
        unlocked,
        unlockCost,
        cropId: 'tomato' as CropId,
        progressMs: 9000,
        durationMs: 14000,
        watered: false,
        waterBonusMs: 0,
      };
    }
    return {
      id,
      unlocked,
      unlockCost,
      cropId: null,
      progressMs: 0,
      durationMs: 0,
      watered: false,
      waterBonusMs: 0,
    };
  });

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
    plots,
    animals: [
      {
        instanceId: 'starter_hen',
        animalId: 'chicken',
        progressMs: 0,
        durationMs: ANIMAL_MAP.chicken.produceSeconds * 1000,
        fed: false,
      },
      {
        instanceId: 'starter_sheep',
        animalId: 'sheep',
        progressMs: 0,
        durationMs: ANIMAL_MAP.sheep.produceSeconds * 1000,
        fed: false,
      },
    ],
    decorations: INITIAL_DECORATIONS.map((d) => ({ ...d })),
    upgrades: {
      watering_can: 0,
      soil_quality: 0,
      auto_rain: 0,
      harvest_basket: 0,
    },
    orders: [
      { ...o1, items: { wheat: 3 }, bonusCoins: 35, bonusXp: 18 },
      { ...o2, items: { tomato: 2 }, bonusCoins: 45, bonusXp: 22 },
      o3,
    ],
    muted: false,
    lastSavedAt: Date.now(),
  };
}
