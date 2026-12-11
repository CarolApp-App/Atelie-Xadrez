import React from 'react';
import type { TrucoCard, TrucoRank } from '../types/truco';
import { getManilhaNamePt, isManilha, SUIT_SYMBOLS } from '../services/trucoEngine';

interface TrucoCardViewProps {
  card?: TrucoCard;
  manilhaRank?: TrucoRank;
  faceDown?: boolean;
  hiddenPlayBadge?: boolean;
  size?: 'sm' | 'md' | 'lg';
  highlighted?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  subtitle?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-13 h-19 sm:w-14 sm:h-20 rounded-lg',
  md: 'w-16 h-23 sm:w-18 sm:h-26 rounded-xl',
  lg: 'w-20 h-29 sm:w-22 sm:h-32 rounded-xl',
};

export const TrucoCardView: React.FC<TrucoCardViewProps> = ({
  card,
  manilhaRank,
  faceDown = false,
  hiddenPlayBadge = false,
  size = 'md',
  highlighted = false,
  disabled = false,
  onClick,
  subtitle,
}) => {
  const sizeCls = SIZE_CLASSES[size];

  if (faceDown || !card) {
    const inner = (
      <div
        className={`${sizeCls} relative overflow-hidden border ${
          highlighted
            ? 'border-emerald-400 ring-2 ring-emerald-400/70'
            : 'border-[#c89d54]/45'
        } bg-[#18212e] shadow-lg flex flex-col items-center justify-center select-none transition-transform duration-150 ${
          onClick && !disabled ? 'hover:-translate-y-1 active:scale-95 cursor-pointer' : ''
        }`}
      >
        <div
          className="absolute inset-1 rounded-[inherit] border border-[#c89d54]/30 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 50%, rgba(200,157,84,0.18) 1px, transparent 1px)',
            backgroundSize: '8px 8px',
          }}
        />
        <span className="font-display text-xs sm:text-sm font-semibold text-[#e5c482] tracking-wider z-10">
          AT
        </span>
        {hiddenPlayBadge && (
          <span className="mt-1 text-[9px] font-medium text-[#d6d2c9] z-10">
            Fechada
          </span>
        )}
      </div>
    );

    if (onClick) {
      return (
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          className="min-w-[44px] min-h-[44px] inline-flex flex-col items-center disabled:opacity-50"
          aria-label="Carta virada para baixo"
        >
          {inner}
          {subtitle && (
            <span className="mt-1 text-[10px] text-[#c7c3ba] font-medium whitespace-nowrap">
              {subtitle}
            </span>
          )}
        </button>
      );
    }

    return (
      <div className="inline-flex flex-col items-center">
        {inner}
        {subtitle && (
          <span className="mt-1 text-[10px] text-[#c7c3ba] font-medium whitespace-nowrap">
            {subtitle}
          </span>
        )}
      </div>
    );
  }

  const isRed = card.suit === 'H' || card.suit === 'D';
  const suitSymbol = SUIT_SYMBOLS[card.suit];
  const manilha = manilhaRank ? isManilha(card, manilhaRank) : false;
  const manilhaName = manilhaRank ? getManilhaNamePt(card, manilhaRank) : null;

  const cardSurface = (
    <div
      className={`${sizeCls} relative flex flex-col justify-between p-1.5 sm:p-2 select-none shadow-lg transition-transform duration-150 ${
        manilha
          ? 'bg-[#fffdf6] border-2 border-[#c89d54]'
          : 'bg-[#f8f6f0] border border-black/15'
      } ${
        highlighted
          ? 'ring-3 ring-emerald-400 -translate-y-1.5 shadow-emerald-500/25'
          : ''
      } ${
        onClick && !disabled
          ? 'hover:-translate-y-1.5 active:scale-95 cursor-pointer'
          : ''
      }`}
    >
      {/* Top-Left Rank & Suit */}
      <div
        className={`flex flex-col items-center leading-none self-start ${
          isRed ? 'text-[#c81e32]' : 'text-[#161922]'
        }`}
      >
        <span
          className={`font-display font-bold tabular-nums ${
            size === 'sm'
              ? 'text-xs'
              : size === 'md'
                ? 'text-sm sm:text-base'
                : 'text-base sm:text-lg'
          }`}
        >
          {card.rank}
        </span>
        <span className={size === 'sm' ? 'text-[10px]' : 'text-xs'}>{suitSymbol}</span>
      </div>

      {/* Center Suit Pip / Manilha Tag */}
      <div className="flex flex-col items-center justify-center my-auto">
        <span
          className={`${isRed ? 'text-[#c81e32]' : 'text-[#161922]'} ${
            size === 'sm' ? 'text-xl' : size === 'md' ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
          } leading-none`}
        >
          {suitSymbol}
        </span>
        {manilhaName && size !== 'sm' && (
          <span className="mt-0.5 text-[9px] font-bold tracking-tight text-[#8b5e12] uppercase">
            {manilhaName}
          </span>
        )}
      </div>

      {/* Bottom-Right Mirrored Rank */}
      <div
        className={`flex flex-col items-center leading-none self-end rotate-180 ${
          isRed ? 'text-[#c81e32]' : 'text-[#161922]'
        }`}
      >
        <span
          className={`font-display font-bold tabular-nums ${
            size === 'sm' ? 'text-[10px]' : 'text-xs'
          }`}
        >
          {card.rank}
        </span>
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={`Jogar ${card.rank} de ${suitSymbol}${manilhaName ? ` (${manilhaName})` : ''}`}
        className="min-w-[44px] min-h-[44px] inline-flex flex-col items-center disabled:opacity-45 disabled:cursor-not-allowed"
      >
        {cardSurface}
        {subtitle && (
          <span className="mt-1 text-[10px] text-[#d6d2c9] font-medium whitespace-nowrap">
            {subtitle}
          </span>
        )}
      </button>
    );
  }

  return (
    <div className="inline-flex flex-col items-center">
      {cardSurface}
      {subtitle && (
        <span className="mt-1 text-[10px] text-[#d6d2c9] font-medium whitespace-nowrap">
          {subtitle}
        </span>
      )}
    </div>
  );
};
