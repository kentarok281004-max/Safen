import React from 'react';
import { AnimalId, CropId, ItemId } from '../game/types';

export function CropStageSvg({
  cropId,
  stage,
  className = 'w-14 h-14',
}: {
  cropId: CropId;
  stage: 1 | 2 | 3 | 4;
  className?: string;
}) {
  if (stage === 1) {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="52" rx="14" ry="5" fill="#3B2312" opacity="0.35" />
        <path
          d="M32 52 C32 42 30 37 22 33 C28 32 32 36 32 42 C32 35 37 30 43 32 C37 37 34 42 34 52 Z"
          fill="#6FA844"
          stroke="#2E541A"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (stage === 2) {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="54" rx="17" ry="5" fill="#3B2312" opacity="0.35" />
        <path
          d="M32 54 L32 24"
          stroke="#3D6B22"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M31 44 C21 43 16 36 18 28 C25 29 30 35 31 44 Z"
          fill="#70AD47"
          stroke="#2E541A"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M33 41 C43 40 48 33 46 25 C39 26 34 32 33 41 Z"
          fill="#5C9935"
          stroke="#2E541A"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M32 26 C27 20 28 14 32 11 C36 14 37 20 32 26 Z"
          fill="#8AC454"
          stroke="#2E541A"
          strokeWidth="2"
        />
      </svg>
    );
  }

  if (stage === 3) {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="55" rx="20" ry="5" fill="#3B2312" opacity="0.35" />
        <path d="M32 54 L32 18" stroke="#365F1E" strokeWidth="4" strokeLinecap="round" />
        <path
          d="M31 46 C18 46 12 37 15 27 C23 28 29 35 31 46 Z"
          fill="#5C9B34"
          stroke="#264715"
          strokeWidth="2"
        />
        <path
          d="M33 45 C46 45 52 36 49 26 C41 27 35 34 33 45 Z"
          fill="#4F8A2A"
          stroke="#264715"
          strokeWidth="2"
        />
        <circle cx="24" cy="24" r="5" fill="#F2E28B" stroke="#9B7E1C" strokeWidth="1.5" />
        <circle cx="40" cy="22" r="4.5" fill="#F5E79E" stroke="#9B7E1C" strokeWidth="1.5" />
        <circle cx="32" cy="15" r="5" fill="#FFF0A8" stroke="#9B7E1C" strokeWidth="1.5" />
      </svg>
    );
  }

  return <ItemIcon itemId={cropId} className={className} />;
}

export function ItemIcon({
  itemId,
  className = 'w-10 h-10',
}: {
  itemId: ItemId;
  className?: string;
}) {
  switch (itemId) {
    case 'wheat':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="55" rx="18" ry="4.5" fill="#3B2312" opacity="0.28" />
          <path d="M22 54 C24 38 22 24 19 12" stroke="#9C6F17" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M32 54 L32 8" stroke="#B3801A" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M42 54 C40 38 42 24 45 12" stroke="#9C6F17" strokeWidth="3" strokeLinecap="round" fill="none" />
          {[14, 22, 30, 38].map((y, i) => (
            <g key={y}>
              <ellipse cx="28" cy={y} rx="4.5" ry="3" transform={`rotate(-30 28 ${y})`} fill={i % 2 === 0 ? '#F2C14E' : '#E3AA2C'} stroke="#8C6010" strokeWidth="1.4" />
              <ellipse cx="36" cy={y + 2} rx="4.5" ry="3" transform={`rotate(30 36 ${y + 2})`} fill={i % 2 === 0 ? '#E3AA2C' : '#F2C14E'} stroke="#8C6010" strokeWidth="1.4" />
            </g>
          ))}
          {[18, 28].map((y) => (
            <g key={`l${y}`}>
              <ellipse cx="18" cy={y} rx="4" ry="2.6" transform={`rotate(-35 18 ${y})`} fill="#EDBA42" stroke="#8C6010" strokeWidth="1.2" />
              <ellipse cx="46" cy={y} rx="4" ry="2.6" transform={`rotate(35 46 ${y})`} fill="#EDBA42" stroke="#8C6010" strokeWidth="1.2" />
            </g>
          ))}
        </svg>
      );
    case 'tomato':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="54" rx="18" ry="4.5" fill="#3B2312" opacity="0.28" />
          <circle cx="32" cy="36" r="19" fill="#D93B2B" stroke="#7E1C13" strokeWidth="2.5" />
          <path d="M18 33 C19 24 25 20 31 20" stroke="#FF9B85" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.7" />
          <path d="M32 20 L27 12 L32 16 L37 11 L35 18 L43 17 L35 22 L39 27 L32 23 L25 27 L29 22 L21 17 Z" fill="#3E7A28" stroke="#224715" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M32 15 L32 8" stroke="#2E5E1D" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'cucumber':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="54" rx="18" ry="4.5" fill="#3B2312" opacity="0.28" />
          <path
            d="M17 45 C13 38 19 24 31 15 C41 8 50 11 51 18 C52 26 44 37 33 45 C25 50 19 49 17 45 Z"
            fill="#4B9138"
            stroke="#244C19"
            strokeWidth="2.5"
          />
          <path d="M23 41 C28 32 37 23 44 18" stroke="#7FC463" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.75" />
          <circle cx="29" cy="39" r="1.8" fill="#2A581D" />
          <circle cx="36" cy="31" r="1.8" fill="#2A581D" />
          <circle cx="42" cy="24" r="1.8" fill="#2A581D" />
          <path d="M49 12 L54 8" stroke="#366B22" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'pomegranate':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="55" rx="18" ry="4.5" fill="#3B2312" opacity="0.28" />
          <path d="M27 17 L24 8 L30 12 L32 6 L34 12 L40 8 L37 17 Z" fill="#A62135" stroke="#5E0E1A" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="32" cy="35" r="19" fill="#B5243A" stroke="#5E0E1A" strokeWidth="2.5" />
          <path d="M20 31 C21 24 26 20 31 20" stroke="#F07B8C" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.65" />
          <path d="M35 39 C38 35 44 35 45 41 C45 46 39 49 34 46 Z" fill="#700D1D" stroke="#F5C3C9" strokeWidth="1.2" />
          <circle cx="39" cy="40" r="1.8" fill="#E3324D" />
          <circle cx="42" cy="43" r="1.8" fill="#FF5C75" />
          <circle cx="37" cy="44" r="1.7" fill="#D4223E" />
        </svg>
      );
    case 'watermelon':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="54" rx="21" ry="4.5" fill="#3B2312" opacity="0.28" />
          <ellipse cx="32" cy="35" rx="22" ry="18" fill="#2E7A3D" stroke="#184722" strokeWidth="2.5" />
          <path d="M18 22 C24 30 24 41 18 48" stroke="#1B5226" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <path d="M32 17 C36 27 36 43 32 53" stroke="#1B5226" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <path d="M46 22 C41 30 41 41 46 48" stroke="#1B5226" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <path d="M20 27 C24 23 29 22 33 22" stroke="#76C47B" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.65" />
          <path d="M32 17 C32 11 36 8 41 11" stroke="#4D6E22" strokeWidth="3" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'saffron':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="55" rx="16" ry="4.5" fill="#3B2312" opacity="0.28" />
          <path d="M32 54 L32 34" stroke="#3D6B22" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M31 48 C22 44 17 37 16 28" stroke="#538F30" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <path d="M33 48 C42 44 47 37 48 28" stroke="#538F30" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <path d="M32 37 C20 35 15 24 19 15 C26 16 31 23 32 37 Z" fill="#9E56C7" stroke="#532370" strokeWidth="2" />
          <path d="M32 37 C44 35 49 24 45 15 C38 16 33 23 32 37 Z" fill="#8B42B5" stroke="#532370" strokeWidth="2" />
          <path d="M32 37 C24 28 25 14 32 9 C39 14 40 28 32 37 Z" fill="#B674DC" stroke="#532370" strokeWidth="2" />
          <path d="M32 30 C29 22 26 17 24 13" stroke="#E83823" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M32 30 L32 11" stroke="#F04A2B" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d="M32 30 C35 22 38 17 40 13" stroke="#E83823" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <circle cx="32" cy="11" r="2.2" fill="#F2B830" />
        </svg>
      );
    case 'egg':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="54" rx="18" ry="4.5" fill="#3B2312" opacity="0.22" />
          <path d="M32 10 C42 10 50 26 50 38 C50 48 42 54 32 54 C22 54 14 48 14 38 C14 26 22 10 32 10 Z" fill="#FAF0DE" stroke="#B58E63" strokeWidth="2.5" />
          <path d="M23 31 C24 22 27 17 31 16" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.85" />
        </svg>
      );
    case 'wool':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="54" rx="18" ry="4.5" fill="#3B2312" opacity="0.2" />
          <path
            d="M18 42 C10 42 9 30 17 26 C16 17 26 12 33 17 C40 12 50 18 48 27 C55 31 53 43 44 43 C41 49 23 50 18 42 Z"
            fill="#F7F4EE"
            stroke="#9E9483"
            strokeWidth="2.5"
          />
          <path d="M22 30 C28 24 37 26 42 32" stroke="#DCD5C7" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <path d="M25 39 C30 35 37 36 40 40" stroke="#DCD5C7" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'cheese':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="54" rx="20" ry="4.5" fill="#3B2312" opacity="0.22" />
          <path
            d="M10 34 L42 14 L54 28 L54 48 C54 50 52 52 50 52 L14 52 C11 52 10 50 10 47 Z"
            fill="#F5C33B"
            stroke="#9C6A08"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M10 34 L42 14 L54 28 L10 34 Z"
            fill="#FFE070"
            stroke="#9C6A08"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="43" r="4.5" fill="#D99814" />
          <circle cx="42" cy="39" r="5" fill="#D99814" />
          <circle cx="34" cy="47" r="2.6" fill="#D99814" />
          <circle cx="36" cy="24" r="2.4" fill="#F0B528" />
        </svg>
      );
    case 'milk':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="55" rx="16" ry="4.5" fill="#3B2312" opacity="0.22" />
          <path d="M24 14 L40 14 L40 22 L46 31 L46 50 C46 53 43 55 40 55 L24 55 C21 55 18 53 18 50 L18 31 L24 22 Z" fill="#FFFFFF" stroke="#6E8296" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="22" y="9" width="20" height="7" rx="3" fill="#4B79A8" stroke="#2D4D6E" strokeWidth="2" />
          <rect x="19" y="34" width="26" height="10" fill="#DDE9F5" opacity="0.7" />
          <path d="M25 31 L25 49" stroke="#E8F1FA" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'feather':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="55" rx="16" ry="4" fill="#1C3328" opacity="0.22" />
          <path d="M18 54 C24 38 34 24 44 10" stroke="#1E7B6E" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M44 10 C54 16 54 32 42 40 C32 46 24 42 26 30 C28 18 36 10 44 10 Z" fill="#1FA386" stroke="#0E5247" strokeWidth="2.4" />
          <ellipse cx="40" cy="24" rx="9" ry="11" transform="rotate(24 40 24)" fill="#F7C948" stroke="#9C6A08" strokeWidth="1.6" />
          <ellipse cx="40" cy="23" rx="5.5" ry="7" transform="rotate(24 40 23)" fill="#1660B8" />
          <circle cx="40" cy="22" r="2.6" fill="#0B1F4D" />
          <circle cx="38.5" cy="20" r="1" fill="#FFFFFF" />
        </svg>
      );
    case 'truffle':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="55" rx="18" ry="4.5" fill="#3B2312" opacity="0.25" />
          <path d="M16 40 C13 24 22 14 34 15 C46 16 52 26 49 40 C46 50 22 52 16 40 Z" fill="#7D4C32" stroke="#402212" strokeWidth="2.5" />
          <circle cx="26" cy="26" r="3" fill="#B57B52" />
          <circle cx="38" cy="24" r="3.5" fill="#C99164" />
          <circle cx="31" cy="36" r="3" fill="#A66B43" />
          <circle cx="42" cy="36" r="2.4" fill="#B57B52" />
          <circle cx="23" cy="36" r="2.2" fill="#99613B" />
          <path d="M22 21 C26 17 34 16 39 19" stroke="#E0B084" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.7" />
        </svg>
      );
  }
}

export function AnimalIllustrationSvg({
  animalId,
  className = 'w-full h-full',
}: {
  animalId: AnimalId;
  className?: string;
}) {
  if (animalId === 'sheep') {
    return (
      <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="sheepSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E6F2D9" />
            <stop offset="100%" stopColor="#B8D498" />
          </linearGradient>
        </defs>
        <rect width="200" height="200" fill="url(#sheepSky)" />
        <ellipse cx="100" cy="158" rx="68" ry="18" fill="#89AE63" />
        <circle cx="48" cy="152" r="4" fill="#FFF5B8" />
        <circle cx="152" cy="146" r="3.5" fill="#FFFFFF" />
        <rect x="74" y="132" width="10" height="28" rx="4" fill="#3B312B" />
        <rect x="92" y="134" width="10" height="27" rx="4" fill="#4A3D35" />
        <rect x="114" y="132" width="10" height="28" rx="4" fill="#3B312B" />
        <rect x="128" y="134" width="10" height="25" rx="4" fill="#4A3D35" />
        <path
          d="M62 118 C48 112 49 88 64 81 C65 65 88 57 104 66 C122 57 146 66 146 84 C161 92 160 116 143 125 C135 140 77 142 62 118 Z"
          fill="#FAF7F0"
          stroke="#7A7061"
          strokeWidth="3.5"
        />
        <ellipse cx="70" cy="96" rx="14" ry="18" transform="rotate(-14 70 96)" fill="#4A3D35" stroke="#2D241E" strokeWidth="3" />
        <ellipse cx="52" cy="88" rx="9" ry="5" transform="rotate(-28 52 88)" fill="#3B312B" />
        <ellipse cx="88" cy="86" rx="9" ry="5" transform="rotate(20 88 86)" fill="#3B312B" />
        <circle cx="65" cy="94" r="2.6" fill="#FFFFFF" />
        <circle cx="75" cy="93" r="2.6" fill="#FFFFFF" />
        <ellipse cx="70" cy="105" rx="3.2" ry="2.2" fill="#E39B9B" />
        <path d="M64 76 C68 70 76 70 79 77 C74 80 68 80 64 76 Z" fill="#FAF7F0" stroke="#7A7061" strokeWidth="2" />
      </svg>
    );
  }

  if (animalId === 'goat') {
    return (
      <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="goatSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF4DC" />
            <stop offset="100%" stopColor="#B8D996" />
          </linearGradient>
        </defs>
        <rect width="200" height="200" fill="url(#goatSky)" />
        <ellipse cx="100" cy="158" rx="68" ry="18" fill="#82AC5B" />
        <rect x="74" y="130" width="10" height="29" rx="4" fill="#7D5C40" />
        <rect x="92" y="132" width="10" height="27" rx="4" fill="#9E7B59" />
        <rect x="118" y="130" width="10" height="29" rx="4" fill="#7D5C40" />
        <rect x="132" y="132" width="10" height="27" rx="4" fill="#9E7B59" />
        <ellipse cx="108" cy="112" rx="42" ry="26" fill="#F7EFE2" stroke="#7A654D" strokeWidth="3.5" />
        <path d="M148 106 C158 100 162 110 154 118" fill="#F7EFE2" stroke="#7A654D" strokeWidth="3" strokeLinecap="round" />
        <path d="M74 68 C78 52 90 48 92 64" fill="none" stroke="#8C6742" strokeWidth="6" strokeLinecap="round" />
        <path d="M62 72 C56 54 68 46 76 62" fill="none" stroke="#8C6742" strokeWidth="6" strokeLinecap="round" />
        <ellipse cx="69" cy="92" rx="18" ry="20" transform="rotate(-18 69 92)" fill="#F7EFE2" stroke="#7A654D" strokeWidth="3.5" />
        <ellipse cx="49" cy="84" rx="11" ry="5.5" transform="rotate(-24 49 84)" fill="#D9C5AB" stroke="#7A654D" strokeWidth="2" />
        <ellipse cx="89" cy="82" rx="11" ry="5.5" transform="rotate(20 89 82)" fill="#D9C5AB" stroke="#7A654D" strokeWidth="2" />
        <circle cx="62" cy="90" r="3.2" fill="#2D241E" />
        <circle cx="75" cy="89" r="3.2" fill="#2D241E" />
        <ellipse cx="66" cy="103" rx="4" ry="2.6" fill="#E39B9B" />
        <path d="M60 110 Q64 122 69 112" fill="#E6D8C5" stroke="#7A654D" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="52" cy="148" r="4" fill="#FFEC9E" />
        <circle cx="152" cy="149" r="3.8" fill="#FFFFFF" />
      </svg>
    );
  }

  if (animalId === 'peacock') {
    return (
      <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
        <rect width="200" height="200" fill="#DDF3EE" />
        <ellipse cx="100" cy="160" rx="68" ry="16" fill="#89AE63" />
        <ellipse cx="100" cy="96" rx="64" ry="52" fill="#24A168" stroke="#0E5247" strokeWidth="4" />
        <circle cx="100" cy="122" r="24" fill="#168EA8" stroke="#0E5247" strokeWidth="3.5" />
        <rect x="92" y="72" width="16" height="44" rx="8" fill="#168EA8" />
        <circle cx="100" cy="68" r="14" fill="#168EA8" />
        <circle cx="72" cy="84" r="10" fill="#F7C948" />
        <circle cx="128" cy="84" r="10" fill="#F7C948" />
        <circle cx="72" cy="84" r="5" fill="#1F6FEB" />
        <circle cx="128" cy="84" r="5" fill="#1F6FEB" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <rect width="200" height="200" fill="#FCEBF0" />
      <ellipse cx="100" cy="160" rx="68" ry="16" fill="#89AE63" />
      <ellipse cx="102" cy="116" rx="46" ry="30" fill="#FFA8B8" stroke="#8C4856" strokeWidth="3.5" />
      <circle cx="74" cy="98" r="26" fill="#FFA8B8" stroke="#8C4856" strokeWidth="3.5" />
      <ellipse cx="64" cy="104" rx="14" ry="10" fill="#F27D93" stroke="#8C4856" strokeWidth="2.5" />
      <circle cx="59" cy="104" r="2.6" fill="#592832" />
      <circle cx="69" cy="104" r="2.6" fill="#592832" />
      <circle cx="66" cy="90" r="3.2" fill="#261A18" />
      <circle cx="84" cy="90" r="3.2" fill="#261A18" />
    </svg>
  );
}
