import React from 'react';
import { Check, Droplets, Lock } from 'lucide-react';
import { CROP_MAP } from '../game/catalog';
import { FarmPlotState, FloatingFeedback, ToolMode } from '../game/types';
import { CropStageSvg } from './CropArt';

interface FarmPlotProps {
  plot: FarmPlotState;
  selectedTool: ToolMode;
  coins: number;
  feedbacks: FloatingFeedback[];
  isRaining: boolean;
  onInteract: (plotId: number) => void;
}

export function FarmPlot({
  plot,
  selectedTool,
  coins,
  feedbacks,
  isRaining,
  onInteract,
}: FarmPlotProps) {
  if (!plot.unlocked) {
    const canAfford = coins >= plot.unlockCost;
    return (
      <button
        type="button"
        onClick={() => onInteract(plot.id)}
        className={`relative group flex flex-col items-center justify-center rounded-xl border-2 border-dashed min-h-[118px] sm:min-h-[132px] p-3 soil-locked transition-transform duration-150 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#D1911E] active:scale-[0.97] ${
          canAfford
            ? 'border-[#F7F1E1]/80 hover:border-[#FFFFFF] hover:-translate-y-0.5 cursor-pointer'
            : 'border-[#54703D]/60 opacity-85 cursor-pointer'
        }`}
        aria-label={`کردنەوەی زەوی بە ${plot.unlockCost} سکە`}
      >
        <Lock className="w-5 h-5 text-[#1E3616] mb-1.5" />
        <span className="text-xs font-semibold text-[#1E3616] bg-[#FAF7F0]/90 px-2.5 py-1 rounded-md shadow-sm tabular-nums whitespace-nowrap">
          کردنەوە · {plot.unlockCost} سکە
        </span>
      </button>
    );
  }

  const crop = plot.cropId ? CROP_MAP[plot.cropId] : null;
  const ratio =
    crop && plot.durationMs > 0
      ? Math.min(1, plot.progressMs / plot.durationMs)
      : 0;
  const isReady = Boolean(crop && ratio >= 1);
  const stage: 1 | 2 | 3 | 4 =
    ratio >= 1 ? 4 : ratio >= 0.65 ? 3 : ratio >= 0.3 ? 2 : 1;

  const remainingSec = crop
    ? Math.max(0, Math.ceil((plot.durationMs - plot.progressMs) / 1000))
    : 0;

  const needsWater = Boolean(crop && !isReady && !plot.watered && !isRaining);
  const isSeedTool = selectedTool.startsWith('seed:');

  let statusText = 'بەتاڵ';
  if (crop) {
    if (isReady) {
      statusText = `ئامادەیە · ${crop.name}`;
    } else if (needsWater) {
      statusText = `ئاوی دەوێت · ${remainingSec} چرکە`;
    } else {
      statusText = `${crop.name} · ${remainingSec} چرکە`;
    }
  } else if (isSeedTool) {
    statusText = 'کلیک بۆ چاندن';
  }

  return (
    <button
      type="button"
      onClick={() => onInteract(plot.id)}
      className={`relative flex flex-col items-center justify-between rounded-xl border-2 min-h-[118px] sm:min-h-[132px] p-2.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#E6AF3C] active:scale-[0.97] cursor-pointer ${
        plot.watered || isRaining ? 'soil-furrows-wet' : 'soil-furrows-dry'
      } ${
        isReady
          ? 'border-[#F2C14E] shadow-[0_6px_18px_rgba(230,175,60,0.38)] hover:-translate-y-0.5'
          : needsWater && selectedTool === 'water'
            ? 'border-[#6AB2D4] shadow-[0_4px_14px_rgba(74,155,194,0.35)] hover:-translate-y-0.5'
            : 'border-[#4A2F1C] shadow-[inset_0_2px_6px_rgba(0,0,0,0.28)] hover:border-[#8F6543]'
      }`}
      aria-label={statusText}
    >
      {/* Subtle wet/ready indicator text top corner */}
      <div className="w-full flex items-center justify-between text-[11px] font-medium leading-none min-h-[16px]">
        {needsWater ? (
          <span className="inline-flex items-center gap-1 text-[#C5E9FA] bg-[#1E4B63]/85 px-1.5 py-0.5 rounded whitespace-nowrap">
            <Droplets className="w-3 h-3" />
            وشک
          </span>
        ) : plot.watered || (crop && isRaining) ? (
          <span className="inline-flex items-center gap-1 text-[#D8F2FF]/90 whitespace-nowrap">
            <Droplets className="w-3 h-3" />
            تەڕ
          </span>
        ) : (
          <span />
        )}

        {isReady && (
          <span className="inline-flex items-center gap-1 text-[#2E1E04] bg-[#F2C14E] px-1.5 py-0.5 rounded font-semibold whitespace-nowrap">
            <Check className="w-3 h-3" />
            دروێنە
          </span>
        )}
      </div>

      {/* Crop illustration area */}
      <div className="flex-1 flex items-center justify-center my-1">
        {crop ? (
          <div className={isReady ? 'animate-ready' : 'animate-sway'}>
            <CropStageSvg
              cropId={crop.id}
              stage={stage}
              className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-[0_3px_4px_rgba(0,0,0,0.35)]"
            />
          </div>
        ) : (
          <div className="w-11 h-11 rounded-full border border-dashed border-[#FAF7F0]/35 flex items-center justify-center text-[#FAF7F0]/65 text-xs">
            +
          </div>
        )}
      </div>

      {/* Bottom progress & crisp label */}
      <div className="w-full space-y-1">
        {crop && !isReady && (
          <div className="w-full h-1.5 rounded-full bg-black/35 overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                plot.watered || isRaining ? 'bg-[#77C761]' : 'bg-[#D9B45A]'
              }`}
              style={{ width: `${Math.round(ratio * 100)}%` }}
            />
          </div>
        )}
        <div className="text-[11px] font-medium text-[#FAF7F0] text-center truncate tabular-nums">
          {statusText}
        </div>
      </div>

      {/* Floating popups */}
      {feedbacks.map((fb) => (
        <span
          key={fb.id}
          className={`pointer-events-none absolute top-1/3 left-1/2 z-20 whitespace-nowrap font-bold text-xs sm:text-sm drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)] animate-float-up ${
            fb.tone === 'gold'
              ? 'text-[#FFE07A]'
              : fb.tone === 'water'
                ? 'text-[#A8E6FF]'
                : fb.tone === 'green'
                  ? 'text-[#B8F59F]'
                  : 'text-white'
          }`}
        >
          {fb.text}
        </span>
      ))}
    </button>
  );
}
