import React from 'react';
import { Lock, X } from 'lucide-react';
import {
  ANIMAL_MAP,
  getAnimalBuyCost,
  getNextPenUpgradePlayerLevel,
  getPenMaxCapacity,
  getPenUnlockCost,
  getPenUnlockLevel,
  getPenUpgradeCost,
  makePenKey,
  MAX_PEN_UPGRADE_LEVEL,
} from '../game/catalog';
import {
  AnimalId,
  AnimalPenState,
  FloatingFeedback,
  PenIndex,
  PenKey,
} from '../game/types';
import { AnimalIllustrationSvg } from './CropArt';

interface PenManageModalProps {
  animalId: AnimalId;
  penIndex: PenIndex;
  animals: AnimalPenState[];
  unlockedPens: PenKey[];
  penLevels: Partial<Record<PenKey, number>>;
  coins: number;
  level: number;
  feedbacks: FloatingFeedback[];
  onClose: () => void;
  onUnlockPen: (animalId: AnimalId, penIndex: PenIndex) => void;
  onUpgradePen: (animalId: AnimalId, penIndex: PenIndex) => void;
  onBuyAnimal: (animalId: AnimalId, penIndex: PenIndex) => void;
  onOpenAllAnimals: () => void;
}

export function PenManageModal({
  animalId,
  penIndex,
  animals,
  unlockedPens,
  penLevels,
  coins,
  level,
  feedbacks,
  onClose,
  onUnlockPen,
  onUpgradePen,
  onBuyAnimal,
  onOpenAllAnimals,
}: PenManageModalProps) {
  const def = ANIMAL_MAP[animalId];
  const penKey = makePenKey(animalId, penIndex);
  const penLabel = penIndex === 0 ? 'قەفەزی ١' : 'قەفەزی ٢';
  const group = animals.filter((a) => a.animalId === animalId && a.penIndex === penIndex);
  const count = group.length;
  const isUnlocked = unlockedPens.includes(penKey) || count > 0;
  const penUnlockLevel = getPenUnlockLevel(animalId, penIndex);
  const penLocked = level < penUnlockLevel;
  const unlockCost = getPenUnlockCost(animalId, penIndex);

  const penLvl = Math.max(0, Math.min(MAX_PEN_UPGRADE_LEVEL, penLevels[penKey] ?? 0));
  const penCap = getPenMaxCapacity(penLvl);
  const isMaxPenLvl = penLvl >= MAX_PEN_UPGRADE_LEVEL;
  const nextUpgradePlayerLvl = getNextPenUpgradePlayerLevel(animalId, penIndex, penLvl);
  const upgradeCost = getPenUpgradeCost(animalId, penLvl);
  const buyCost = getAnimalBuyCost(animalId, count);
  const isFull = count >= penCap;

  const canUnlock = !penLocked && !isUnlocked && coins >= unlockCost;
  const canBuy = !penLocked && isUnlocked && !isFull && coins >= buyCost;
  const canUpgrade =
    isUnlocked &&
    !isMaxPenLvl &&
    nextUpgradePlayerLvl !== null &&
    level >= nextUpgradePlayerLvl &&
    coins >= upgradeCost;

  const cardFeedbacks = feedbacks.filter((f) => f.penId === animalId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172113]/60"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm rounded-3xl bg-[#FAF4E6] border-[3px] border-[#7D5632] shadow-[0_10px_0_rgba(92,62,32,0.45),0_22px_50px_rgba(20,30,15,0.48)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with animal portrait */}
        <div className="relative flex items-center justify-between gap-3 px-4 py-3.5 bg-gradient-to-b from-[#EDE1C5] to-[#DFCFA8] border-b-2 border-[#BFA678]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#7D5632] bg-[#E6F2D8] shrink-0 shadow">
              {def.imageUrl ? (
                <img
                  src={def.imageUrl}
                  alt={def.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <AnimalIllustrationSvg animalId={def.id} />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-lg text-[#2E2112] truncate">
                {def.penName} {penIndex === 0 ? '١' : '٢'}
              </h2>
              <p className="text-xs font-semibold text-[#5C4930] tabular-nums">
                {isUnlocked
                  ? `${count}/${penCap} ${def.name} · ئاستی ${penLvl}/${MAX_PEN_UPGRADE_LEVEL}`
                  : penLocked
                    ? `لە ئاستی ${penUnlockLevel} دەکرێتەوە`
                    : `کردنەوە: ${unlockCost.toLocaleString('en-US')} سکە`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-[#FAF4E6] border-2 border-[#9B784E] text-[#4E381E] hover:bg-[#FFFDF8] cursor-pointer shrink-0"
            aria-label="داخستن"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="relative p-4 space-y-3.5">
          {!isUnlocked ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-[#F0E6D0] border border-[#D4C29E] p-3 text-center text-xs text-[#4F3E28] leading-relaxed">
                {penLocked
                  ? `${penLabel}ی ${def.name} لە ئاستی ${penUnlockLevel} دەکرێتەوە. لە سەرەتادا ١ ${def.name}ی تێدا دەبێت.`
                  : `بە کردنەوەی ${penLabel}، ڕاستەوخۆ ١ ${def.name}ی تێدا دادەنرێت و دواتر هەر ٥ ئاست جارێک دەتوانیت بەرزی بکەیتەوە.`}
              </div>
              <button
                type="button"
                onClick={() => onUnlockPen(animalId, penIndex)}
                disabled={!canUnlock}
                className={`w-full py-2.5 px-4 rounded-xl text-sm font-display font-bold tabular-nums inline-flex items-center justify-center gap-2 ${
                  canUnlock
                    ? 'bg-gradient-to-b from-[#559E3A] to-[#3B7326] hover:from-[#62B044] hover:to-[#45852D] text-white border-2 border-[#234715] shadow-[0_4px_0_#234715] cursor-pointer anime-btn-pop'
                    : 'bg-[#E5DEC9] border-2 border-[#CBBFA6] text-[#736A58] cursor-not-allowed'
                }`}
              >
                {penLocked && <Lock className="w-4 h-4" />}
                {penLocked
                  ? `ئاستی ${penUnlockLevel} پێویستە`
                  : `کردنەوەی ${penLabel} · ${unlockCost.toLocaleString('en-US')} سکە`}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {/* 5-step pen level bar */}
              <div className="rounded-xl bg-[#F0E6D0] border border-[#D4C29E] p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#3D2E1B] tabular-nums">
                  <span>ئاستی بەرزکردنەوەی قەفەز</span>
                  <span>
                    {penLvl} / {MAX_PEN_UPGRADE_LEVEL}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {Array.from({ length: MAX_PEN_UPGRADE_LEVEL }).map((_, i) => (
                    <div
                      key={i}
                      className={`h-2.5 rounded-full border ${
                        i < penLvl
                          ? 'bg-[#D1911E] border-[#8F5A08]'
                          : 'bg-[#DED5C0] border-[#BFAEA0]'
                      }`}
                    />
                  ))}
                </div>
                <div className="text-[11px] text-[#5C4930] tabular-nums">
                  جێگەی ئێستا: <strong>{count} / {penCap}</strong> {def.name} · بەرزترین ئاست: ٦ {def.name}
                </div>
              </div>

              {/* Buy Extra Animal */}
              <button
                type="button"
                onClick={() => onBuyAnimal(animalId, penIndex)}
                disabled={!canBuy}
                className={`w-full py-2.5 px-4 rounded-xl text-sm font-display font-bold tabular-nums ${
                  canBuy
                    ? 'bg-gradient-to-b from-[#559E3A] to-[#3B7326] hover:from-[#62B044] hover:to-[#45852D] text-white border-2 border-[#234715] shadow-[0_4px_0_#234715] cursor-pointer anime-btn-pop'
                    : 'bg-[#E5DEC9] border-2 border-[#CBBFA6] text-[#736A58] cursor-not-allowed'
                }`}
              >
                {isFull
                  ? isMaxPenLvl
                    ? `قەفەز پڕە (${penCap}/${penCap})`
                    : nextUpgradePlayerLvl !== null && level < nextUpgradePlayerLvl
                      ? `پڕە · بەرزکردنەوە لە ئاستی ${nextUpgradePlayerLvl}`
                      : 'قەفەز پڕە · سەرەتا بەرزبکەرەوە'
                  : `کڕینی +١ ${def.name} · ${buyCost.toLocaleString('en-US')} سکە`}
              </button>

              {/* Upgrade Pen */}
              {isMaxPenLvl ? (
                <div className="w-full py-2 px-3 rounded-xl bg-[#E1EAD6] border border-[#96B87A] text-[#2E5221] text-xs font-display font-bold text-center tabular-nums">
                  گەیشتووەتە بەرزترین ئاست (٦ {def.name})
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onUpgradePen(animalId, penIndex)}
                  disabled={!canUpgrade}
                  className={`w-full py-2.5 px-4 rounded-xl text-sm font-display font-bold tabular-nums inline-flex items-center justify-center gap-2 ${
                    canUpgrade
                      ? 'bg-gradient-to-b from-[#F2A62E] to-[#D18215] hover:from-[#FFBA49] hover:to-[#E0901D] text-white border-2 border-[#8A5005] shadow-[0_4px_0_#8A5005] cursor-pointer anime-btn-pop'
                      : 'bg-[#E5DEC9] border-2 border-[#CBBFA6] text-[#736A58] cursor-not-allowed'
                  }`}
                >
                  {nextUpgradePlayerLvl !== null && level < nextUpgradePlayerLvl && (
                    <Lock className="w-3.5 h-3.5" />
                  )}
                  {nextUpgradePlayerLvl !== null && level < nextUpgradePlayerLvl
                    ? `بەرزکردنەوەی قەفەز · ئاستی ${nextUpgradePlayerLvl}`
                    : `بەرزکردنەوە (+١ جێگە) · ${upgradeCost.toLocaleString('en-US')} سکە`}
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onOpenAllAnimals}
            className="w-full py-2 px-3 rounded-xl bg-[#EDE4CE] hover:bg-[#E2D5B8] border border-[#C6B28B] text-[#42321D] text-xs font-display font-bold cursor-pointer"
          >
            بینینی هەموو قەفەزەکان
          </button>

          {cardFeedbacks.map((fb) => (
            <span
              key={fb.id}
              className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap font-bold text-sm text-[#FFF6C2] drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)] animate-float-up"
            >
              {fb.text}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
