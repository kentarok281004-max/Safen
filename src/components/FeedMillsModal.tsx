import React from 'react';
import { Lock } from 'lucide-react';
import { ANIMAL_MAP, CROP_MAP, FEED_MILLS } from '../game/catalog';
import {
  CropId,
  FeedId,
  FeedMillState,
  FloatingFeedback,
  ItemId,
  MillId,
} from '../game/types';
import { AnimalIllustrationSvg, FeedBagIcon, ItemIcon } from './CropArt';

interface FeedMillsModalProps {
  feedMills: FeedMillState[];
  feedInventory: Record<FeedId, number>;
  inventory: Record<ItemId, number>;
  level: number;
  focusedMillId: MillId | null;
  feedbacks: FloatingFeedback[];
  onStartCraft: (millId: MillId) => void;
  onCollectMill: (millId: MillId) => void;
  onJumpToCrop: (cropId: CropId) => void;
}

export function FeedMillsModal({
  feedMills,
  feedInventory,
  inventory,
  level,
  focusedMillId,
  feedbacks,
  onStartCraft,
  onCollectMill,
  onJumpToCrop,
}: FeedMillsModalProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#DCD3C0] pb-2.5">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1E2A1A]">
            ئامێرەکانی دروستکردنی عەلەفی ئاژەڵان
          </h2>
          <p className="text-xs text-[#52614B] mt-0.5 leading-relaxed">
            لە لای چەپی کێڵگەکەت چوار ئامێری تایبەت دانراون · بەرهەمە دروێنەکراوەکانت تێکەڵ بکە و عەلەفی خۆماڵی بێ بەرامبەر بۆ ئاژەڵەکانت دروست بکە
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {FEED_MILLS.map((def, idx) => {
          const mState = feedMills.find((m) => m.millId === def.id) ?? {
            millId: def.id,
            crafting: false,
            progressMs: 0,
            durationMs: def.craftSeconds * 1000,
            readyCount: 0,
          };
          const stock = feedInventory[def.feedId] ?? 0;
          const isCrafting = mState.crafting;
          const hasReady = mState.readyCount > 0;
          const ratio =
            isCrafting && mState.durationMs > 0
              ? Math.min(1, mState.progressMs / mState.durationMs)
              : 0;
          const remainingSec = Math.max(
            0,
            Math.ceil((mState.durationMs - mState.progressMs) / 1000)
          );

          const recipeEntries = Object.entries(def.ingredients) as [CropId, number][];
          const canAffordIngredients = recipeEntries.every(
            ([cropId, need]) => (inventory[cropId] ?? 0) >= need
          );

          const isFocused = focusedMillId === def.id;
          const millLocked = level < def.unlockLevel;
          const cardFeedbacks = feedbacks.filter((f) => f.penId === def.id);

          return (
            <div
              key={def.id}
              className={`relative flex flex-col justify-between bg-[#FFFDF7] rounded-2xl border-2 p-4 gap-4 transition-all ${
                millLocked
                  ? 'border-[#C9BFA9] opacity-80'
                  : hasReady
                    ? 'border-[#D1911E] shadow-[0_8px_0_rgba(209,145,30,0.25),0_14px_26px_rgba(209,145,30,0.2)]'
                    : isCrafting
                      ? 'border-[#4D8C32] shadow-[0_6px_0_rgba(77,140,50,0.2)] animate-mill-chug'
                      : isFocused
                        ? 'border-[#3E6B2E] shadow-[0_6px_0_rgba(62,107,46,0.2)]'
                        : 'border-[#D8CCB2] shadow-[0_4px_0_rgba(115,92,58,0.16)]'
              }`}
            >
              {/* Top row: Machine identity + Feed bag stock */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-16 h-16 rounded-xl bg-gradient-to-b from-[#FAF3E0] to-[#EAE0C8] border-2 border-[#CBB894] flex items-center justify-center shrink-0 ${hasReady ? 'animate-anime-bob' : ''}`}>
                    <FeedBagIcon feedId={def.feedId} className="w-13 h-13" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5C6952] tabular-nums">
                      <span>ئامێری {idx + 1} · {def.craftSeconds} چرکە</span>
                      {millLocked && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#EAE3D2] text-[#6B5A42] font-bold">
                          <Lock className="w-3 h-3" />
                          ئاستی {def.unlockLevel}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display font-bold text-base text-[#1E2A1A] leading-snug">
                      {def.name}
                    </h3>
                    <div className="text-xs text-[#52614B] tabular-nums">
                      لە کۆگادا:{' '}
                      <strong className="text-[#2E5221]">{stock} کیسە</strong>
                    </div>
                  </div>
                </div>

                {/* Target animals thumbnails */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {def.targetAnimals.map((aid) => {
                    const aDef = ANIMAL_MAP[aid];
                    return (
                      <div
                        key={aid}
                        title={aDef.name}
                        className="w-9 h-9 rounded-full overflow-hidden border border-[#8D7452] bg-[#E8F2DA] shrink-0"
                      >
                        {aDef.imageUrl ? (
                          <img
                            src={aDef.imageUrl}
                            alt={aDef.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <AnimalIllustrationSvg animalId={aid} />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <p className="text-xs text-[#52614B] leading-relaxed">
                {def.description}
              </p>

              {/* Ingredients recipe */}
              <div className="bg-[#F2ECE0] border border-[#DBD0BA] rounded-xl p-3 space-y-2">
                <div className="text-[11px] font-bold text-[#463622]">
                  پێکهاتەکان بۆ دروستکردنی {def.outputQty} کیسە {def.feedName}
                </div>
                <div className="space-y-1.5">
                  {recipeEntries.map(([cropId, needed]) => {
                    const crop = CROP_MAP[cropId];
                    const have = inventory[cropId] ?? 0;
                    const ok = have >= needed;
                    const locked = level < crop.unlockLevel;
                    return (
                      <div
                        key={cropId}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <ItemIcon itemId={cropId} className="w-7 h-7 shrink-0" />
                          <span className="font-semibold text-[#1E2A1A] truncate">
                            {crop.name}
                          </span>
                          {locked && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#7D7563] whitespace-nowrap">
                              <Lock className="w-3 h-3" />
                              ئاستی {crop.unlockLevel}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`font-bold tabular-nums ${
                              ok ? 'text-[#2E5E1D]' : 'text-[#8C4327]'
                            }`}
                          >
                            {have} / {needed}
                          </span>
                          {!ok && !locked && (
                            <button
                              type="button"
                              onClick={() => onJumpToCrop(cropId)}
                              className="px-2 py-0.5 rounded-md bg-[#E6DCC6] hover:bg-[#D8CCB0] text-[#352616] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                            >
                              چاندن
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Active crafting progress */}
              {isCrafting && (
                <div className="space-y-1">
                  <div className="w-full h-2.5 rounded-full bg-[#E6E0D1] border border-[#C9BFA9] overflow-hidden">
                    <div
                      className="h-full bg-[#4E8039] transition-all duration-200"
                      style={{ width: `${Math.round(ratio * 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#52614B] tabular-nums">
                    <span>لە دروستکردندایە...</span>
                    <span>ماوە: {remainingSec} چرکە</span>
                  </div>
                </div>
              )}

              {/* Primary action button */}
              {millLocked ? (
                <button
                  type="button"
                  disabled
                  className="w-full py-2.5 px-4 rounded-xl bg-[#ECE6D8] border-2 border-[#D4CBB8] text-[#7D7563] text-xs font-display font-bold cursor-not-allowed tabular-nums whitespace-nowrap inline-flex items-center justify-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5" />
                  ئاستی {def.unlockLevel} پێویستە
                </button>
              ) : hasReady ? (
                <button
                  type="button"
                  onClick={() => onCollectMill(def.id)}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-b from-[#FFBA3D] to-[#E68A1E] hover:from-[#FFC659] hover:to-[#F0972A] text-white text-xs sm:text-sm font-display font-bold border-2 border-[#8F4E04] shadow-[0_4px_0_#8F4E04] cursor-pointer tabular-nums whitespace-nowrap anime-btn-pop anime-shine"
                >
                  کۆکردنەوە (+{mState.readyCount} کیسە {def.feedName})
                </button>
              ) : isCrafting ? (
                <button
                  type="button"
                  disabled
                  className="w-full py-2.5 px-4 rounded-xl bg-[#E8F2DC] border-2 border-[#99BD7D] text-[#335C1E] text-xs font-display font-bold cursor-not-allowed tabular-nums whitespace-nowrap"
                >
                  تێکەڵکردن · {remainingSec} چرکە ماوە
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onStartCraft(def.id)}
                  disabled={!canAffordIngredients}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-display font-bold tabular-nums whitespace-nowrap ${
                    canAffordIngredients
                      ? 'bg-gradient-to-b from-[#559E3A] to-[#3B7326] hover:from-[#62B044] hover:to-[#45852D] text-white border-2 border-[#234715] shadow-[0_4px_0_#234715] cursor-pointer anime-btn-pop anime-shine'
                      : 'bg-[#ECE6D8] border-2 border-[#D4CBB8] text-[#7D7563] cursor-not-allowed'
                  }`}
                >
                  {canAffordIngredients
                    ? `دروستکردنی عەلەف (+${def.outputQty} کیسە)`
                    : 'پێکهاتەکان کەمە'}
                </button>
              )}

              {cardFeedbacks.map((fb) => (
                <span
                  key={fb.id}
                  className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap font-bold text-sm text-[#FFF6C2] drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)] animate-float-up"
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
