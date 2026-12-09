import React from 'react';
import type { BoardTheme, PieceColor, PieceType } from '../types/chess';
import { ChessPieceSvg } from './ChessPieceSvg';

interface PlayerBarProps {
  name: string;
  subtitle?: string;
  color: PieceColor;
  isActiveTurn: boolean;
  isGameOver: boolean;
  capturedPieces: PieceType[];
  materialAdvantage: number;
  timeLeft: number;
  hasClock: boolean;
  theme: BoardTheme;
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  name,
  subtitle,
  color,
  isActiveTurn,
  isGameOver,
  capturedPieces,
  materialAdvantage,
  timeLeft,
  hasClock,
  theme,
}) => {
  const capturedColor: PieceColor = color === 'w' ? 'b' : 'w';

  return (
    <div className="w-full flex items-center justify-between gap-2 px-1 py-1.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className={`w-7 h-7 rounded-lg flex items-center justify-center border shrink-0 ${
            color === 'w'
              ? 'bg-[#f3f1ec] border-white/30'
              : 'bg-[#2a303d] border-[#c89d54]/40'
          }`}
        >
          <div className="w-5 h-5">
            <ChessPieceSvg type="k" color={color} theme={theme} />
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs sm:text-sm font-semibold text-[#f3f1ec] truncate">
              {name}
            </span>
            {isActiveTurn && !isGameOver && (
              <span className="text-[11px] font-medium text-[#e5c482] whitespace-nowrap">
                · Na vez
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 min-h-[18px]">
            {subtitle && capturedPieces.length === 0 && (
              <span className="text-[11px] text-[#8f8c84] truncate">{subtitle}</span>
            )}
            {capturedPieces.length > 0 && (
              <div className="flex items-center -space-x-0.5">
                {capturedPieces.slice(0, 10).map((p, i) => (
                  <div key={`${p}-${i}`} className="w-4 h-4">
                    <ChessPieceSvg type={p} color={capturedColor} theme={theme} />
                  </div>
                ))}
              </div>
            )}
            {materialAdvantage > 0 && (
              <span className="text-[11px] font-mono-tabular font-semibold text-[#a8a49c] ml-1">
                +{materialAdvantage}
              </span>
            )}
          </div>
        </div>
      </div>

      {hasClock && (
        <div
          className={`px-2.5 py-1 rounded-lg font-mono-tabular text-xs sm:text-sm font-semibold shrink-0 border ${
            isActiveTurn && !isGameOver
              ? 'bg-[#c89d54] text-[#0e1014] border-[#c89d54]'
              : 'bg-[#14171d] text-[#a8a49c] border-white/10'
          }`}
        >
          {formatClock(timeLeft)}
        </div>
      )}
    </div>
  );
};
