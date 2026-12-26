export type CropId =
  | 'wheat'
  | 'tomato'
  | 'cucumber'
  | 'pomegranate'
  | 'watermelon'
  | 'saffron';

export type AnimalId = 'chicken' | 'sheep' | 'goat' | 'cow' | 'peacock' | 'pig';

export type PenIndex = 0 | 1;

export type PenKey = `${AnimalId}:${PenIndex}`;

export type ProductId = 'egg' | 'wool' | 'cheese' | 'milk' | 'feather' | 'truffle';

export type ItemId = CropId | ProductId;

export type UpgradeId =
  | 'field_size'
  | 'watering_can'
  | 'soil_quality'
  | 'auto_rain'
  | 'harvest_basket';

export type DecorationKind =
  | 'apple_tree'
  | 'pine_tree'
  | 'flower_patch'
  | 'hay_bale'
  | 'well'
  | 'lantern'
  | 'fence_seg'
  | 'windmill';

export interface DecorationDefinition {
  id: DecorationKind;
  name: string;
  cost: number;
  description: string;
}

export interface PlacedDecoration {
  id: string;
  kind: DecorationKind;
  x: number;
  z: number;
  rotationY: number;
}

export type ToolMode = 'water' | 'harvest' | `seed:${CropId}` | 'decorate_remove';

export type CameraPreset = 'overview' | 'fields' | 'pasture' | 'market';

export type WeatherKind = 'sunny' | 'rainy';

export type GameScreen = 'TITLE_MENU' | 'PLAYING';

export type OpenModal = null | 'market' | 'animals' | 'decorate';

export interface CropDefinition {
  id: CropId;
  name: string;
  description: string;
  growSeconds: number;
  seedCost: number;
  sellPrice: number;
  xp: number;
  unlockLevel: number;
  accentHex: string;
}

export interface AnimalDefinition {
  id: AnimalId;
  name: string;
  penName: string;
  productId: ProductId;
  productName: string;
  cost: number;
  extraBaseCost: number;
  secondPenCost: number;
  feedCost: number;
  produceSeconds: number;
  productSellPrice: number;
  xp: number;
  unlockLevel: number;
  imageUrl?: string;
}

export interface UpgradeDefinition {
  id: UpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  costs: number[];
  effectLabel: (level: number) => string;
}

export interface FarmPlotState {
  id: number;
  unlocked: boolean;
  unlockCost: number;
  cropId: CropId | null;
  progressMs: number;
  durationMs: number;
  watered: boolean;
  waterBonusMs: number;
}

export interface AnimalPenState {
  instanceId: string;
  animalId: AnimalId;
  penIndex: PenIndex;
  progressMs: number;
  durationMs: number;
  fed: boolean;
}

export interface MarketOrder {
  id: string;
  buyerName: string;
  items: Partial<Record<ItemId, number>>;
  bonusCoins: number;
  bonusXp: number;
}

export interface FloatingFeedback {
  id: string;
  plotId?: number;
  penId?: string;
  penIndex?: PenIndex;
  text: string;
  tone: 'gold' | 'green' | 'water' | 'neutral';
  createdAt: number;
}

export interface WorldPopup {
  id: string;
  worldX: number;
  worldY: number;
  worldZ: number;
  text: string;
  tone: 'gold' | 'green' | 'water' | 'neutral';
  createdAt: number;
}

export interface FarmSaveState {
  version: 1;
  coins: number;
  xp: number;
  level: number;
  day: number;
  dayElapsedMs: number;
  weather: WeatherKind;
  weatherRemainingMs: number;
  totalHarvested: number;
  totalEarned: number;
  inventory: Record<ItemId, number>;
  plots: FarmPlotState[];
  animals: AnimalPenState[];
  unlockedPens: PenKey[];
  decorations: PlacedDecoration[];
  upgrades: Record<UpgradeId, number>;
  orders: MarketOrder[];
  muted: boolean;
  lastSavedAt: number;
}
