import React from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { FARM_ASSETS } from '../game/catalog';
import { AnimatedCoinIcon } from './AnimatedCoinBadge';

interface TitleScreenProps {
  hasSave: boolean;
  savedDay: number;
  savedLevel: number;
  savedCoins: number;
  onStart: () => void;
  onResetAndStart: () => void;
}

export function TitleScreen({
  hasSave,
  savedDay,
  savedLevel,
  savedCoins,
  onStart,
  onResetAndStart,
}: TitleScreenProps) {
  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center bg-[#324926]">
      <img
        src={FARM_ASSETS.valleyBg}
        alt="دیمەنی دۆڵێکی سەوزی بەهار لە کوردستان"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#162411]/85 via-[#1C2E15]/45 to-[#1C2E15]/30" />

      <main className="relative z-10 w-full max-w-2xl mx-auto px-6 py-12 text-center space-y-8">
        <div className="space-y-4">
          <img
            src="/favicon.png"
            alt="ئایکۆنی یاریی کێڵگەی بەهار"
            className="w-24 h-24 sm:w-28 sm:h-28 mx-auto rounded-3xl object-cover border-2 border-[#FFF6DF]/85 shadow-[0_8px_22px_rgba(16,24,10,0.45)]"
          />
          <p className="text-sm font-semibold text-[#EFE7CE]">
            یاریی کێڵگەیی و کشتوکاڵ
          </p>
          <h1 className="font-display text-5xl sm:text-7xl font-bold text-[#FFF9EC] drop-shadow-[0_5px_0_#3A2614] leading-tight">
            کێڵگەی بەهار
          </h1>
          <p className="text-base sm:text-lg text-[#F7F1E1] font-medium leading-relaxed max-w-xl mx-auto drop-shadow-[0_2px_8px_rgba(22,16,8,0.65)]">
            لە دۆڵێکی سەوزی بەهاردا زەوی بکێڵە، گەنم و هەنار و زەعفەران بچێنە، ئاژەڵەکان بەخێو بکە و بەرهەمەکانت لە بازاڕی گونددا بفرۆشە.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center justify-center gap-2.5 min-w-[216px] px-8 py-3.5 rounded-2xl bg-[#FFBE3D] hover:bg-[#FFC95C] border-2 border-[#6B4006] text-[#2E1B02] font-display text-xl font-bold shadow-[0_5px_0_#6B4006] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current" />
            {hasSave ? 'بەردەوامبوون' : 'دەستپێکردن'}
          </button>

          {hasSave && (
            <button
              type="button"
              onClick={onResetAndStart}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#FFF8EA]/92 hover:bg-[#FFFFFF] border-2 border-[#5A3D22] text-[#2E1E10] text-sm font-bold shadow-[0_4px_0_#5A3D22] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              کێڵگەیەکی نوێ
            </button>
          )}
        </div>

        {hasSave && (
          <div className="inline-flex items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-[#1C2C16]/75 border border-[#D4B05D]/60 text-xs sm:text-sm text-[#FFF6DE] tabular-nums shadow">
            <span>ڕۆژی {savedDay}</span>
            <span aria-hidden="true" className="opacity-50">·</span>
            <span>ئاستی {savedLevel}</span>
            <span aria-hidden="true" className="opacity-50">·</span>
            <span className="inline-flex items-center gap-1.5 font-display font-bold text-[#FFE184]">
              <AnimatedCoinIcon size="sm" />
              {savedCoins.toLocaleString('en-US')} دینار
            </span>
          </div>
        )}
      </main>
    </div>
  );
}
