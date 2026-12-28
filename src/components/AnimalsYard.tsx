import React from 'react';
import { Lock } from 'lucide-react';
import {
  ANIMAL_FEED_MAP,
  ANIMALS,
  getAnimalBuyCost,
  getNextPenUpgradePlayerLevel,
  getPenDurationMs,
  getPenMaxCapacity,
  getPenUnlockCost,
  getPenUnlockLevel,
  getPenUpgradeCost,
  getPenYield,
  getSellPrice,
  makePenKey,
  MAX_PEN_UPGRADE_LEVEL,
} from '../game/catalog';
import {
  AnimalId,
  AnimalPenState,
  FeedId,
  FloatingFeedback,
  MillId,
  PenIndex,
  PenKey,
} from '../game/types';
import { AnimalIllustrationSvg, FeedBagIcon, ItemIcon } from './CropArt';

interface AnimalsYardProps {
  animals: AnimalPenState[];
  unlockedPens: PenKey[];
  penLevels: Partial<Record<PenKey, number>>;
  feedInventory: Record<FeedId, number>;
  coins: number;
  level: number;
  basketLevel: number;
  feedbacks: FloatingFeedback[];
  onFeedPen: (animalId: AnimalId, penIndex: PenIndex) => void;
  onCollectPen: (animalId: AnimalId, penIndex: PenIndex) => void;
  onBuyAnimal: (animalId: AnimalId, penIndex?: PenIndex) => void;
  onUnlockPen: (animalId: AnimalId, penIndex: PenIndex) => void;
  onUpgradePen: (animalId: AnimalId, penIndex: PenIndex) => void;
  onOpenMill: (millId: MillId) => void;
}

export function AnimalsYard({
  animals,
  unlockedPens,
  penLevels,
  feedInventory,
  coins,
  level,
  basketLevel,
  feedbacks,
  onFeedPen,
  onCollectPen,
  onBuyAnimal,
  onUnlockPen,
  onUpgradePen,
  onOpenMill,
}: AnimalsYardProps) {
  const unlockedSet = new Set<PenKey>(unlockedPens);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#DCD3C0] pb-2.5">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1E2A1A]">
            کێڵگەی ئاژەڵەکان (٦ جۆر · ٢ قەفەز بۆ هەر جۆرێک)
          </h2>
          <p className="text-xs text-[#52614B] mt-0.5 tabular-nums">
            هەر قەفەزێک بە <strong className="text-[#2E5221]">١ ئاژەڵ</strong> دەست پێ دەکات و هەر <strong className="text-[#2E5221]">٥ ئاست جارێک</strong> بەرزدەکرێتەوە (٥ جار · تا ٦ ئاژەڵ)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {ANIMALS.map((def) => {
          const locked = level < def.unlockLevel;
          const sellValue = getSellPrice(def.productId, basketLevel);
          const totalOwned = animals.filter((a) => a.animalId === def.id).length;
          const millDef = ANIMAL_FEED_MAP[def.id];
          const feedStock = feedInventory[millDef.feedId] ?? 0;

          const pen0Cap = getPenMaxCapacity(penLevels[makePenKey(def.id, 0)] ?? 0);
          const pen1Cap = getPenMaxCapacity(penLevels[makePenKey(def.id, 1)] ?? 0);
          const penIndices: PenIndex[] = [0, 1];
          const anyReady = penIndices.some((pi) => {
            const grp = animals.filter((a) => a.animalId === def.id && a.penIndex === pi);
            const lead = grp[0];
            if (!lead || !lead.fed) return false;
            const dur = getPenDurationMs(def.id, grp.length);
            return lead.progressMs >= dur;
          });

          const cardFeedbacks = feedbacks.filter((f) => f.penId === def.id);

          return (
            <div
              key={def.id}
              className={`relative flex flex-col justify-between bg-[#FAF7F0] rounded-2xl border-2 overflow-hidden transition-shadow ${
                anyReady
                  ? 'border-[#D1911E] shadow-[0_8px_22px_rgba(209,145,30,0.22)]'
                  : 'border-[#DCD3C0]'
              }`}
            >
              {/* Visual header */}
              <div className="relative h-40 bg-gradient-to-br from-[#E6F2D8] to-[#BFD9A0] overflow-hidden border-b-2 border-[#DCD3C0]">
                {def.imageUrl ? (
                  <img
                    src={def.imageUrl}
                    alt={def.name}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover object-center transition-transform duration-300 hover:scale-105 ${
                      locked ? 'grayscale-[45%] opacity-75' : ''
                    }`}
                  />
                ) : (
                  <div className={locked ? 'opacity-70 w-full h-full' : 'w-full h-full'}>
                    <AnimalIllustrationSvg animalId={def.id} />
                  </div>
                )}

                {locked && (
                  <div className="absolute inset-0 bg-[#1E2A1A]/50 flex items-center justify-center">
                    <span className="inline-flex items-center gap-1.5 bg-[#FAF7F0] text-[#1E2A1A] text-xs font-bold px-3 py-1 rounded-md border border-[#7D5632]">
                      <Lock className="w-3.5 h-3.5" />
                      ئاستی {def.unlockLevel}
                    </span>
                  </div>
                )}

                {!locked && (
                  <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-lg bg-[#2B591E] border border-[#FFF8EA]/70 text-[#FFF8EA] text-[11px] font-display font-bold tabular-nums shadow">
                    کۆی گشتی: {totalOwned} / {pen0Cap + pen1Cap}
                  </span>
                )}
              </div>

              {/* Card body */}
              <div className="flex-1 flex flex-col p-3.5 gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {def.imageUrl && (
                      <img
                        src={def.imageUrl}
                        alt=""
                        aria-hidden="true"
                        className="w-8 h-8 rounded-full object-cover border-2 border-[#7D5632] shrink-0 shadow-sm"
                      />
                    )}
                    <h3 className="font-display font-bold text-base text-[#1E2A1A] truncate">
                      {def.name}
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#52614B] whitespace-nowrap shrink-0 tabular-nums">
                    <ItemIcon itemId={def.productId} className="w-5 h-5" />
                    {def.productName} ({sellValue})
                  </span>
                </div>

                {/* Matching crafted feed status */}
                <div className="flex items-center justify-between gap-2 text-[11px] bg-[#F2ECE0] border border-[#DBD0BA] rounded-lg px-2 py-1">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#3C2F1E] min-w-0 truncate">
                    <FeedBagIcon feedId={millDef.feedId} className="w-5 h-5 shrink-0" />
                    <span className="truncate">{millDef.feedName}: {feedStock}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenMill(millDef.id)}
                    className="text-[11px] font-bold text-[#3E6B2E] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                  >
                    ئامێر
                  </button>
                </div>

                {/* Two independent pen slots per species */}
                <div className="space-y-2.5">
                  {penIndices.map((penIndex) => {
                    const key = makePenKey(def.id, penIndex);
                    const penUnlockLevel = getPenUnlockLevel(def.id, penIndex);
                    const penLocked = level < penUnlockLevel;
                    const penLvl = Math.max(
                      0,
                      Math.min(MAX_PEN_UPGRADE_LEVEL, penLevels[key] ?? 0)
                    );
                    const penCap = getPenMaxCapacity(penLvl);
                    const isMaxPenLvl = penLvl >= MAX_PEN_UPGRADE_LEVEL;
                    const nextUpgradePlayerLvl = getNextPenUpgradePlayerLevel(def.id, penIndex, penLvl);
                    const upgradeCost = getPenUpgradeCost(def.id, penLvl);
                    const group = animals.filter(
                      (a) => a.animalId === def.id && a.penIndex === penIndex
                    );
                    const count = group.length;
                    const isUnlocked = unlockedSet.has(key) || count > 0;
                    const unlockCost = getPenUnlockCost(def.id, penIndex);
                    const buyCost = getAnimalBuyCost(def.id, count);
                    const isFull = count >= penCap;
                    const canAddAnimal = !penLocked && isUnlocked && !isFull && coins >= buyCost;
                    const canUnlock = !penLocked && !isUnlocked && coins >= unlockCost;
                    const canUpgradePen =
                      isUnlocked &&
                      !isMaxPenLvl &&
                      nextUpgradePlayerLvl !== null &&
                      level >= nextUpgradePlayerLvl &&
                      coins >= upgradeCost;

                    const lead = group[0];
                    const isFed = Boolean(lead?.fed);
                    const durationMs = getPenDurationMs(def.id, Math.max(1, count));
                    const ratio =
                      count > 0 && isFed && durationMs > 0
                        ? Math.min(1, (lead?.progressMs ?? 0) / durationMs)
                        : 0;
                    const isReady = count > 0 && isFed && ratio >= 1;
                    const remainingSec = Math.max(
                      0,
                      Math.ceil((durationMs - (lead?.progressMs ?? 0)) / 1000)
                    );
                    const yieldQty = getPenYield(Math.max(1, count));
                    const millUnlocked = level >= millDef.unlockLevel;

                    const penLabel = penIndex === 0 ? 'قەفەزی ١' : 'قەفەزی ٢';

                    return (
                      <div
                        key={key}
                        className={`rounded-xl border p-2.5 space-y-2 ${
                          isReady
                            ? 'bg-[#FFF6DA] border-[#D1911E]'
                            : isUnlocked
                              ? 'bg-[#F3EDE0] border-[#D6CCB6]'
                              : 'bg-[#ECE6D8]/75 border-dashed border-[#BFAEA0]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-display font-bold text-[#2E3A24] tabular-nums">
                            <span>{isUnlocked ? `${penLabel} · ئاستی ${penLvl}/${MAX_PEN_UPGRADE_LEVEL}` : penLabel}</span>
                            {isUnlocked && (
                              <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                                {Array.from({ length: MAX_PEN_UPGRADE_LEVEL }).map((_, i) => (
                                  <span
                                    key={i}
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      i < penLvl ? 'bg-[#D1911E]' : 'bg-[#CFC6B2]'
                                    }`}
                                  />
                                ))}
                              </span>
                            )}
                          </span>
                          <span className="font-bold text-[#4E5E46] tabular-nums">
                            {isUnlocked
                              ? `${count}/${penCap} ${def.name}`
                              : penLocked
                                ? `ئاستی ${penUnlockLevel}`
                                : 'نەکراوەتەوە'}
                          </span>
                        </div>

                        {!isUnlocked ? (
                          <button
                            type="button"
                            onClick={() => onUnlockPen(def.id, penIndex)}
                            disabled={!canUnlock}
                            className={`w-full py-1.5 px-2.5 rounded-lg text-[11px] font-display font-bold tabular-nums whitespace-nowrap transition-colors ${
                              penLocked
                                ? 'bg-[#E3DDD0] text-[#7D7563] cursor-not-allowed'
                                : canUnlock
                                  ? 'bg-[#3E6B2E] hover:bg-[#2E5221] text-white border-b-2 border-[#234018] cursor-pointer'
                                  : 'bg-[#E5DEC9] text-[#736A58] cursor-not-allowed'
                            }`}
                          >
                            {penLocked
                              ? `ئاستی ${penUnlockLevel} پێویستە`
                              : `کردنەوەی ${penLabel} (+١ ${def.name}) · ${unlockCost.toLocaleString('en-US')} سکە`}
                          </button>
                        ) : (
                          <>
                            {count > 0 && (
                              <div className="space-y-1">
                                <div className="w-full h-2 rounded-full bg-[#E6E0D1] border border-[#C9BFA9] overflow-hidden">
                                  <div
                                    className={`h-full transition-all duration-200 ${
                                      isReady
                                        ? 'bg-[#D1911E]'
                                        : isFed
                                          ? 'bg-[#4E8039]'
                                          : 'bg-[#C4A882]'
                                    }`}
                                    style={{ width: `${Math.round(ratio * 100)}%` }}
                                  />
                                </div>
                                <div className="flex items-center justify-between text-[11px] text-[#52614B] tabular-nums">
                                  <span>
                                    {isReady
                                      ? `ئامادەیە (+${yieldQty} ${def.productName})`
                                      : isFed
                                        ? `ماوە: ${remainingSec} چرکە`
                                        : 'برسییە'}
                                  </span>
                                  <span>+{yieldQty}</span>
                                </div>
                              </div>
                            )}

                            <div className="grid grid-cols-2 gap-1.5">
                              {count > 0 && !isFed ? (
                                feedStock >= 1 ? (
                                  <button
                                    type="button"
                                    onClick={() => onFeedPen(def.id, penIndex)}
                                    className="py-1.5 px-2 rounded-lg text-[11px] font-display font-bold tabular-nums whitespace-nowrap bg-[#3E7A34] hover:bg-[#2F6127] text-white border-b-2 border-[#20451A] cursor-pointer"
                                  >
                                    عەلەف (١ کیسە)
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onOpenMill(millDef.id)}
                                    disabled={!millUnlocked}
                                    className={`py-1.5 px-2 rounded-lg text-[11px] font-display font-bold tabular-nums whitespace-nowrap ${
                                      millUnlocked
                                        ? 'bg-[#D1911E] hover:bg-[#B87C14] text-white border-b-2 border-[#8A5A08] cursor-pointer'
                                        : 'bg-[#E5DEC9] text-[#736A58] cursor-not-allowed'
                                    }`}
                                  >
                                    {millUnlocked ? 'عەلەف دروستبکە' : `ئامێر · ئاستی ${millDef.unlockLevel}`}
                                  </button>
                                )
                              ) : isReady ? (
                                <button
                                  type="button"
                                  onClick={() => onCollectPen(def.id, penIndex)}
                                  className="py-1.5 px-2 rounded-lg bg-[#E68A1E] hover:bg-[#CC7612] text-white text-[11px] font-display font-bold border-b-2 border-[#8F4E04] cursor-pointer whitespace-nowrap"
                                >
                                  کۆکردنەوە
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled
                                  className="py-1.5 px-2 rounded-lg bg-[#E5DFD0] text-[#7D7563] text-[11px] font-semibold cursor-not-allowed whitespace-nowrap"
                                >
                                  {count === 0 ? 'بەتاڵە' : `${remainingSec}چ`}
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => onBuyAnimal(def.id, penIndex)}
                                disabled={!canAddAnimal}
                                className={`py-1.5 px-2 rounded-lg text-[11px] font-display font-bold tabular-nums whitespace-nowrap ${
                                  isFull
                                    ? 'bg-[#E3DDD0] text-[#6E6757] cursor-not-allowed'
                                    : canAddAnimal
                                      ? 'bg-[#3E6B2E] hover:bg-[#2E5221] text-white border-b-2 border-[#234018] cursor-pointer'
                                      : 'bg-[#E5DEC9] text-[#736A58] cursor-not-allowed'
                                }`}
                              >
                                {isFull
                                  ? isMaxPenLvl
                                    ? `پڕە (${penCap}/${penCap})`
                                    : nextUpgradePlayerLvl !== null && level < nextUpgradePlayerLvl
                                      ? `ئاستی ${nextUpgradePlayerLvl}`
                                      : 'بەرزبکەرەوە'
                                  : `+١ ${def.name} · ${buyCost.toLocaleString('en-US')}`}
                              </button>
                            </div>

                            {isMaxPenLvl ? (
                              <div className="w-full py-1 px-2 rounded-lg bg-[#E1EAD6] text-[#2E5221] text-[10px] font-display font-bold text-center tabular-nums">
                                بەرزترین ئاست ({penCap} ئاژەڵ)
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onUpgradePen(def.id, penIndex)}
                                disabled={!canUpgradePen}
                                className={`w-full py-1.5 px-2 rounded-lg text-[11px] font-display font-bold tabular-nums whitespace-nowrap transition-colors ${
                                  canUpgradePen
                                    ? 'bg-[#D1911E] hover:bg-[#B87C14] text-white border-b-2 border-[#8A5A08] cursor-pointer'
                                    : 'bg-[#E5DFD0] text-[#736A58] cursor-not-allowed'
                                }`}
                              >
                                {nextUpgradePlayerLvl !== null && level < nextUpgradePlayerLvl
                                  ? `بەرزکردنەوە (+١ جێگە) · ئاستی ${nextUpgradePlayerLvl}`
                                  : `بەرزکردنەوەی قەفەز (+١ جێگە) · ${upgradeCost.toLocaleString('en-US')} سکە`}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {cardFeedbacks.map((fb) => (
                <span
                  key={fb.id}
                  className="pointer-events-none absolute top-3 left-1/2 z-20 whitespace-nowrap font-bold text-sm text-[#FFF6C2] drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)] animate-float-up"
                >
                  {fb.text}
                </span>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
