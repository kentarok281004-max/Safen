import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import {
  ALL_ITEM_IDS,
  ANIMALS,
  CROPS,
  FARM_ASSETS,
  getAnimalBuyCost,
  getNextPenUpgradePlayerLevel,
  getPenDurationMs,
  getPenMaxCapacity,
  getPenUnlockLevel,
  getPenYield,
  getSellPrice,
  ITEM_NAMES,
  makePenKey,
  MAX_PEN_UPGRADE_LEVEL,
  UPGRADES,
} from '../game/catalog';
import {
  AnimalId,
  AnimalPenState,
  CropId,
  ItemId,
  MarketOrder,
  PenKey,
  UpgradeId,
} from '../game/types';
import { ItemIcon } from './CropArt';

interface MarketViewProps {
  coins: number;
  level: number;
  inventory: Record<ItemId, number>;
  animals: AnimalPenState[];
  unlockedPens: PenKey[];
  penLevels: Partial<Record<PenKey, number>>;
  orders: MarketOrder[];
  upgrades: Record<UpgradeId, number>;
  onSellOne: (itemId: ItemId) => void;
  onSellAllItem: (itemId: ItemId) => void;
  onSellEverything: () => void;
  onFulfillOrder: (orderId: string) => void;
  onBuyUpgrade: (upgradeId: UpgradeId) => void;
  onBuyAnimal: (animalId: AnimalId) => void;
  onSelectSeed: (cropId: CropId) => void;
}

type MarketSubTab = 'shop' | 'inventory' | 'orders' | 'upgrades';

export function MarketView({
  coins,
  level,
  inventory,
  animals,
  unlockedPens,
  penLevels,
  orders,
  upgrades,
  onSellOne,
  onSellAllItem,
  onSellEverything,
  onFulfillOrder,
  onBuyUpgrade,
  onBuyAnimal,
  onSelectSeed,
}: MarketViewProps) {
  const [subTab, setSubTab] = useState<MarketSubTab>('shop');
  const basketLevel = upgrades.harvest_basket;

  const ownedItems = ALL_ITEM_IDS.filter((id) => inventory[id] > 0);
  const totalBagValue = ownedItems.reduce(
    (sum, id) => sum + getSellPrice(id, basketLevel) * inventory[id],
    0
  );

  const canFulfill = (order: MarketOrder) =>
    Object.entries(order.items).every(
      ([id, needed]) => inventory[id as ItemId] >= (needed ?? 0)
    );

  const readyOrdersCount = orders.filter(canFulfill).length;

  return (
    <div className="space-y-6">
      {/* Barn banner */}
      <div className="relative rounded-2xl overflow-hidden border border-[#C9BFA9] bg-[#3E522F]">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-4 h-44 md:h-auto min-h-[168px] overflow-hidden bg-gradient-to-br from-[#6B8749] to-[#425B2D]">
            <img
              src={FARM_ASSETS.barnShed}
              alt="بازاڕ و کۆگای کێڵگە"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-8 p-5 sm:p-6 bg-[#FAF7F0] flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-bold text-[#1E2A1A]">
                بازاڕی گوند و کڕین و فرۆشتن
              </h2>
              <p className="text-sm text-[#52614B] leading-relaxed max-w-2xl">
                لێرە تۆوی بەرهەمەکان و ئاژەڵی زیادە بکڕە، بەرهەمەکانت بفرۆشە، داواکارییەکانی گوند بنێرە، و ئامرازەکانت پێش بخە.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Sub tabs */}
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EAE3D2] rounded-lg">
                <button
                  type="button"
                  onClick={() => setSubTab('shop')}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    subTab === 'shop'
                      ? 'bg-[#FAF7F0] text-[#1E2A1A] shadow-sm'
                      : 'text-[#52614B] hover:text-[#1E2A1A]'
                  }`}
                >
                  کڕینی تۆو و ئاژەڵ
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('inventory')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    subTab === 'inventory'
                      ? 'bg-[#FAF7F0] text-[#1E2A1A] shadow-sm'
                      : 'text-[#52614B] hover:text-[#1E2A1A]'
                  }`}
                >
                  فرۆشتن ({ownedItems.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('orders')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    subTab === 'orders'
                      ? 'bg-[#FAF7F0] text-[#1E2A1A] shadow-sm'
                      : 'text-[#52614B] hover:text-[#1E2A1A]'
                  }`}
                >
                  داواکاری
                  {readyOrdersCount > 0 ? ` · ${readyOrdersCount}` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('upgrades')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    subTab === 'upgrades'
                      ? 'bg-[#FAF7F0] text-[#1E2A1A] shadow-sm'
                      : 'text-[#52614B] hover:text-[#1E2A1A]'
                  }`}
                >
                  پێشخستن
                </button>
              </div>

              {subTab === 'inventory' && totalBagValue > 0 && (
                <button
                  type="button"
                  onClick={onSellEverything}
                  className="px-4 py-2 rounded-lg bg-[#D1911E] hover:bg-[#B87C14] text-white text-xs font-semibold transition-colors tabular-nums whitespace-nowrap cursor-pointer"
                >
                  فرۆشتنی هەموو · +{totalBagValue} سکە
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Shop Tab: Buy Extra Animals & Seeds directly inside Market */}
      {subTab === 'shop' && (
        <div className="space-y-6">
          {/* Buy Extra Animals */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#DCD3C0] pb-2">
              <h3 className="font-display text-lg font-bold text-[#1E2A1A]">
                کڕینی ئاژەڵی زیادە
              </h3>
              <span className="text-xs text-[#52614B]">
                بۆ نموونە مریشک یان مەڕی زیادە بکڕە بۆ بەرهەمی زیاتر و خێراتر
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {ANIMALS.map((def) => {
                const p0Key = makePenKey(def.id, 0);
                const p1Key = makePenKey(def.id, 1);
                const p0Lvl = penLevels[p0Key] ?? 0;
                const p1Lvl = penLevels[p1Key] ?? 0;
                const pen0Cap = getPenMaxCapacity(p0Lvl);
                const pen1Cap = getPenMaxCapacity(p1Lvl);
                const pen0Count = animals.filter((a) => a.animalId === def.id && a.penIndex === 0).length;
                const pen1Count = animals.filter((a) => a.animalId === def.id && a.penIndex === 1).length;
                const count = pen0Count + pen1Count;
                const pen0Unlocked = unlockedPens.includes(p0Key) || pen0Count > 0;
                const pen1Unlocked = unlockedPens.includes(p1Key) || pen1Count > 0;
                const pen1UnlockLevel = getPenUnlockLevel(def.id, 1);
                const pen1LevelOk = level >= pen1UnlockLevel;
                const p0NextPlayerLvl = getNextPenUpgradePlayerLevel(def.id, 0, p0Lvl);
                const totalSlots = (pen0Unlocked ? pen0Cap : 0) + (pen1Unlocked ? pen1Cap : 0);
                const canFit = !pen0Unlocked || pen0Count < pen0Cap || (pen1Unlocked && pen1Count < pen1Cap);
                const targetCount = pen0Unlocked && pen0Count < pen0Cap ? pen0Count : pen1Count;
                const locked = level < def.unlockLevel;
                const buyCost = getAnimalBuyCost(def.id, targetCount);
                const canBuy = !locked && canFit && coins >= buyCost;
                const nextCount = targetCount + 1;
                const nextYield = getPenYield(nextCount);
                const nextSec = Math.round(getPenDurationMs(def.id, nextCount) / 1000);

                return (
                  <div
                    key={def.id}
                    className="flex items-center gap-3 bg-[#FAF7F0] border-2 border-[#DCD3C0] rounded-xl p-3"
                  >
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden border-2 border-[#7D5632] bg-[#E5F0D8] shrink-0">
                      {def.imageUrl && (
                        <img
                          src={def.imageUrl}
                          alt={def.name}
                          className={`w-full h-full object-cover ${locked ? 'grayscale opacity-70' : ''}`}
                        />
                      )}
                      {locked && (
                        <span className="absolute inset-0 bg-[#1E2A1A]/45 flex items-center justify-center text-white">
                          <Lock className="w-4 h-4" />
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-display font-bold text-sm text-[#1E2A1A] truncate">
                          {def.name}
                        </h4>
                        <span className="text-[11px] font-bold text-[#3E6B2E] tabular-nums whitespace-nowrap">
                          {count}/{Math.max(pen0Cap, totalSlots)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#52614B] tabular-nums truncate">
                        {locked
                          ? `ئاستی ${def.unlockLevel} پێویستە`
                          : !canFit
                            ? p0Lvl < MAX_PEN_UPGRADE_LEVEL && p0NextPlayerLvl !== null && level >= p0NextPlayerLvl
                              ? 'پڕە · قەفەزەکە بەرزبکەرەوە'
                              : !pen1LevelOk
                                ? `پڕە · بەرزکردنەوە یان قەفەزی ٢ (${pen1UnlockLevel})`
                                : 'پڕە · بەرزکردنەوە یان قەفەزی ٢'
                            : count === 0
                              ? `${def.productName} · ${def.produceSeconds} چرکە`
                              : `دوای کڕین: +${nextYield} ${def.productName} · ${nextSec}چ`}
                      </p>
                      <button
                        type="button"
                        onClick={() => onBuyAnimal(def.id)}
                        disabled={!canBuy}
                        className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-display font-bold tabular-nums whitespace-nowrap transition-colors ${
                          canBuy
                            ? 'bg-[#3E6B2E] hover:bg-[#2E5221] text-white border-b-2 border-[#234018] cursor-pointer'
                            : 'bg-[#E5DEC9] text-[#736A58] cursor-not-allowed'
                        }`}
                      >
                        {locked
                          ? `ئاستی ${def.unlockLevel}`
                          : !canFit
                            ? `پڕە (${count}/${totalSlots})`
                            : count === 0
                              ? `کڕین · ${buyCost.toLocaleString('en-US')} سکە`
                              : `کڕینی زیادە · ${buyCost.toLocaleString('en-US')} سکە`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Buy / Pick Crop Seeds */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#DCD3C0] pb-2">
              <h3 className="font-display text-lg font-bold text-[#1E2A1A]">
                کڕینی تۆوی بەرهەمەکان
              </h3>
              <span className="text-xs text-[#52614B]">
                تۆوێک هەڵبژێرە بۆ چاندنی ڕاستەوخۆ لەسەر زەوییەکەت
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {CROPS.map((crop) => {
                const locked = level < crop.unlockLevel;
                const canAfford = !locked && coins >= crop.seedCost;
                const sellVal = getSellPrice(crop.id, basketLevel);
                return (
                  <div
                    key={crop.id}
                    className="flex items-center gap-3 bg-[#FAF7F0] border-2 border-[#DCD3C0] rounded-xl p-3"
                  >
                    <div className="w-14 h-14 rounded-xl bg-[#F1ECE0] border border-[#D4C7AC] flex items-center justify-center shrink-0">
                      {locked ? (
                        <Lock className="w-5 h-5 text-[#7D7563]" />
                      ) : (
                        <ItemIcon itemId={crop.id} className="w-11 h-11" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-display font-bold text-sm text-[#1E2A1A] truncate">
                          تۆوی {crop.name}
                        </h4>
                        <span className="text-[11px] font-semibold text-[#52614B] tabular-nums whitespace-nowrap">
                          {crop.growSeconds}چ
                        </span>
                      </div>
                      <p className="text-[11px] text-[#52614B] tabular-nums truncate">
                        فرۆشتن: {sellVal} سکە · نرخی تۆو: {crop.seedCost}
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectSeed(crop.id)}
                        disabled={locked}
                        className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-display font-bold tabular-nums whitespace-nowrap transition-colors ${
                          locked
                            ? 'bg-[#E5DEC9] text-[#736A58] cursor-not-allowed'
                            : canAfford
                              ? 'bg-[#D1911E] hover:bg-[#B87C14] text-white border-b-2 border-[#8A5A08] cursor-pointer'
                              : 'bg-[#F0E2C6] hover:bg-[#E6D4AE] text-[#5C3A1E] cursor-pointer'
                        }`}
                      >
                        {locked
                          ? `ئاستی ${crop.unlockLevel}`
                          : `کڕین و چاندن · ${crop.seedCost} سکە`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Inventory Tab */}
      {subTab === 'inventory' && (
        <div className="space-y-4">
          {ownedItems.length === 0 ? (
            <div className="bg-[#FAF7F0] border border-[#DCD3C0] rounded-xl p-10 text-center space-y-2">
              <p className="font-display text-lg font-semibold text-[#1E2A1A]">
                عەمبارەکەت بەتاڵە
              </p>
              <p className="text-sm text-[#52614B]">
                بگەڕێوە بۆ زەوییەکانت یان بەشی ئاژەڵەکان بۆ کۆکردنەوەی بەرهەم.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {ownedItems.map((id) => {
                const count = inventory[id];
                const unitPrice = getSellPrice(id, basketLevel);
                return (
                  <div
                    key={id}
                    className="flex items-center gap-3.5 bg-[#FAF7F0] border border-[#DCD3C0] rounded-xl p-4"
                  >
                    <div className="w-14 h-14 rounded-lg bg-[#F1ECE0] flex items-center justify-center shrink-0">
                      <ItemIcon itemId={id} className="w-11 h-11" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display font-bold text-base text-[#1E2A1A]">
                          {ITEM_NAMES[id]}
                        </h3>
                        <span className="text-xs font-semibold text-[#3E6B2E] tabular-nums">
                          {count} دانە
                        </span>
                      </div>
                      <p className="text-xs text-[#52614B] tabular-nums">
                        نرخی هەر دانە: {unitPrice} سکە
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSellOne(id)}
                          className="flex-1 py-1.5 px-2.5 rounded-md bg-[#EAE3D2] hover:bg-[#DDD3BC] text-[#1E2A1A] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          فرۆشتنی ١
                        </button>
                        <button
                          type="button"
                          onClick={() => onSellAllItem(id)}
                          className="flex-1 py-1.5 px-2.5 rounded-md bg-[#3E6B2E] hover:bg-[#2E5221] text-white text-xs font-semibold transition-colors tabular-nums whitespace-nowrap cursor-pointer"
                        >
                          هەموو (+{count * unitPrice})
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Orders Tab */}
      {subTab === 'orders' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {orders.map((order) => {
            const ready = canFulfill(order);
            return (
              <div
                key={order.id}
                className={`flex flex-col justify-between bg-[#FAF7F0] rounded-xl border p-5 gap-4 ${
                  ready ? 'border-[#D1911E]' : 'border-[#DCD3C0]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2 border-b border-[#E8E1D3] pb-2">
                    <h3 className="font-display font-bold text-base text-[#1E2A1A]">
                      {order.buyerName}
                    </h3>
                    <span className="text-xs font-medium text-[#52614B] tabular-nums">
                      +{order.bonusXp} ئەزموون
                    </span>
                  </div>

                  <div className="space-y-2">
                    {Object.entries(order.items).map(([rawId, needed]) => {
                      const itemId = rawId as ItemId;
                      const have = inventory[itemId];
                      const ok = have >= (needed ?? 0);
                      return (
                        <div
                          key={itemId}
                          className="flex items-center justify-between text-sm"
                        >
                          <span className="inline-flex items-center gap-2 text-[#1E2A1A]">
                            <ItemIcon itemId={itemId} className="w-7 h-7" />
                            {ITEM_NAMES[itemId]}
                          </span>
                          <span
                            className={`text-xs font-semibold tabular-nums ${
                              ok ? 'text-[#2E5E1D]' : 'text-[#8C4327]'
                            }`}
                          >
                            {have} / {needed}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs text-[#52614B] tabular-nums">
                    خەڵاتی داواکاری: <strong className="text-[#A86F10]">{order.bonusCoins} سکە</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => onFulfillOrder(order.id)}
                    disabled={!ready}
                    className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      ready
                        ? 'bg-[#D1911E] hover:bg-[#B87C14] text-white cursor-pointer'
                        : 'bg-[#ECE6D8] text-[#7D7563] cursor-not-allowed'
                    }`}
                  >
                    {ready ? 'ناردن و وەرگرتنی خەڵات' : 'بەرهەمەکانت تەواو نین'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upgrades Tab */}
      {subTab === 'upgrades' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {UPGRADES.filter((u) => u.id !== 'field_size').map((u) => {
            const currentLvl = upgrades[u.id];
            const isMax = currentLvl >= u.maxLevel;
            const nextCost = isMax ? 0 : u.costs[currentLvl];
            const canAfford = coins >= nextCost;

            return (
              <div
                key={u.id}
                className="flex flex-col justify-between bg-[#FAF7F0] border border-[#DCD3C0] rounded-xl p-5 gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display font-bold text-lg text-[#1E2A1A]">
                      {u.name}
                    </h3>
                    <span className="text-xs font-semibold text-[#3E6B2E] tabular-nums">
                      ئاستی {currentLvl} / {u.maxLevel}
                    </span>
                  </div>
                  <p className="text-sm text-[#52614B] leading-relaxed">
                    {u.description}
                  </p>
                  {currentLvl > 0 && (
                    <p className="text-xs font-medium text-[#2E5221] tabular-nums">
                      سوودی ئێستا: {u.effectLabel(currentLvl)}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onBuyUpgrade(u.id)}
                  disabled={isMax || !canAfford}
                  className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors tabular-nums whitespace-nowrap ${
                    isMax
                      ? 'bg-[#E1EAD6] text-[#2E5221] cursor-default'
                      : canAfford
                        ? 'bg-[#3E6B2E] hover:bg-[#2E5221] text-white cursor-pointer'
                        : 'bg-[#ECE6D8] text-[#7D7563] cursor-not-allowed'
                  }`}
                >
                  {isMax ? 'بەرزترین ئاست' : `پێشخستن · ${nextCost.toLocaleString('en-US')} دینار`}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
