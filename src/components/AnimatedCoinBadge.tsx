import React, { useEffect, useRef, useState } from 'react';
import { FARM_ASSETS } from '../game/catalog';

interface SparkleProps {
  className: string;
  delay: string;
}

function AnimeSparkle({ className, delay }: SparkleProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ animationDelay: delay }}
      className={`pointer-events-none absolute animate-sparkle-twinkle ${className}`}
    >
      <path
        d="M12 1.5C12.9 7.8 16.2 11.1 22.5 12C16.2 12.9 12.9 16.2 12 22.5C11.1 16.2 7.8 12.9 1.5 12C7.8 11.1 11.1 7.8 12 1.5Z"
        fill="#FFFCE0"
        stroke="#C47800"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface AnimatedCoinIconProps {
  size?: 'sm' | 'md' | 'lg';
  popKey?: number;
}

/**
 * Glossy, animated anime golden coin medallion with breathing halo and twinkling sparkles.
 */
export function AnimatedCoinIcon({ size = 'md', popKey = 0 }: AnimatedCoinIconProps) {
  const sizeClass =
    size === 'sm'
      ? 'w-5 h-5'
      : size === 'lg'
        ? 'w-11 h-11'
        : 'w-9 h-9 sm:w-10 sm:h-10';

  return (
    <span className={`relative inline-flex items-center justify-center shrink-0 ${sizeClass}`}>
      {/* Breathing warm golden aura halo */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-4px] rounded-full bg-[radial-gradient(circle,rgba(255,232,110,0.78)_0%,rgba(255,187,36,0.34)_52%,rgba(255,187,36,0)_76%)] animate-coin-aura"
      />

      {/* Floating + popping coin medallion */}
      <span
        key={popKey}
        className={`relative z-10 w-full h-full inline-flex items-center justify-center ${
          popKey > 0 ? 'animate-coin-pop' : ''
        }`}
      >
        <span className="relative w-full h-full rounded-full overflow-hidden shadow-[0_3px_8px_rgba(68,36,0,0.45)] animate-coin-float bg-[#FFD952]">
          <img
            src={FARM_ASSETS.goldDinar}
            alt="دیناری ئاڵتوونی"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-[1.24]"
          />
          {/* Continuous crisp glossy light sweep */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-[-2px] w-3.5 bg-gradient-to-r from-transparent via-white/75 to-transparent animate-coin-sheen"
          />
        </span>
      </span>

      {/* Twinkling anime 4-point sparkles */}
      {size !== 'sm' && (
        <>
          <AnimeSparkle
            className="w-3.5 h-3.5 -top-1.5 -right-1.5 z-20"
            delay="0s"
          />
          <AnimeSparkle
            className="w-3 h-3 -bottom-1 -left-1.5 z-20"
            delay="0.95s"
          />
          {size === 'lg' && (
            <AnimeSparkle
              className="w-2.5 h-2.5 top-0 -left-2 z-20"
              delay="1.55s"
            />
          )}
        </>
      )}
    </span>
  );
}

interface AnimatedCoinCounterProps {
  coins: number;
  onClick?: () => void;
  showLabel?: boolean;
}

/**
 * Integrated, animated anime golden dinar counter with rolling numbers,
 * bounce pop, and rising +/- delta feedback on earn/spend.
 */
export function AnimatedCoinCounter({
  coins,
  onClick,
  showLabel = true,
}: AnimatedCoinCounterProps) {
  const [displayCoins, setDisplayCoins] = useState(coins);
  const [popKey, setPopKey] = useState(0);
  const [deltaInfo, setDeltaInfo] = useState<{ id: number; amount: number } | null>(null);
  const prevCoinsRef = useRef(coins);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const startVal = prevCoinsRef.current;
    const diff = coins - startVal;
    if (diff === 0) return;

    prevCoinsRef.current = coins;
    setPopKey((k) => k + 1);
    const deltaId = Date.now() + Math.random();
    setDeltaInfo({ id: deltaId, amount: diff });

    const durationMs = Math.min(560, Math.max(220, Math.abs(diff) * 14));
    const startTime = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayCoins(Math.round(startVal + diff * eased));
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setDisplayCoins(coins);
      }
    };

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(step);

    const timer = window.setTimeout(() => {
      setDeltaInfo((curr) => (curr && curr.id === deltaId ? null : curr));
    }, 1180);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      window.clearTimeout(timer);
    };
  }, [coins]);

  const content = (
    <>
      {/* Subtle diagonal shimmer across the coin pill */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full overflow-hidden"
      >
        <span className="absolute inset-y-0 w-7 bg-gradient-to-r from-transparent via-white/35 to-transparent animate-coin-sheen" />
      </span>

      {/* Animated glossy anime golden coin medallion */}
      <AnimatedCoinIcon size="md" popKey={popKey} />

      {/* Rolling bold amount */}
      <span className="relative z-10 flex flex-col items-start leading-none pl-1">
        <span
          key={`num-${popKey}`}
          className={`font-display text-base sm:text-lg font-extrabold text-[#FFF9D6] tabular-nums whitespace-nowrap drop-shadow-[0_2px_0_rgba(110,58,0,0.85)] ${
            popKey > 0 ? 'animate-coin-pop' : ''
          }`}
        >
          {displayCoins.toLocaleString('en-US')}
        </span>
        {showLabel && (
          <span className="hidden sm:inline text-[10px] font-bold text-[#FFE899] whitespace-nowrap mt-0.5 drop-shadow-[0_1px_1px_rgba(70,36,0,0.8)]">
            دینار
          </span>
        )}
      </span>

      {/* Floating +/- delta pop when coins change */}
      {deltaInfo && (
        <span
          key={deltaInfo.id}
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-3 left-3 z-30 font-display text-xs sm:text-sm font-extrabold tabular-nums whitespace-nowrap animate-coin-delta ${
            deltaInfo.amount > 0
              ? 'text-[#B9FF6B] drop-shadow-[0_2px_0_#1E4D08]'
              : 'text-[#FFD1B0] drop-shadow-[0_2px_0_#6B1E08]'
          }`}
        >
          {deltaInfo.amount > 0
            ? `+${deltaInfo.amount.toLocaleString('en-US')}`
            : deltaInfo.amount.toLocaleString('en-US')}
        </span>
      )}
    </>
  );

  const sharedClass =
    'group relative inline-flex items-center gap-1.5 sm:gap-2 pl-2.5 sm:pl-3.5 pr-1 py-0.5 rounded-full bg-gradient-to-b from-[#FFDE6A]/38 to-[#E69B12]/48 hover:from-[#FFDE6A]/55 hover:to-[#E69B12]/62 border border-[#FFF0A8]/70 shadow-[0_2px_10px_rgba(120,66,0,0.28)] transition-colors shrink-0';

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`پارەکەت: ${coins.toLocaleString('en-US')} دیناری ئاڵتوونی`}
        className={`${sharedClass} cursor-pointer active:translate-y-[1px]`}
      >
        {content}
      </button>
    );
  }

  return <div className={sharedClass}>{content}</div>;
}
