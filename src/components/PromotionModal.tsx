import React from 'react';
import type { BoardTheme, PieceColor } from '../types/chess';
import { ChessPieceSvg } from './ChessPieceSvg';

interface PromotionModalProps {
  color: PieceColor;
  theme: BoardTheme;
  onSelect: (piece: 'q' | 'r' | 'b' | 'n') => void;
  onCancel: () => void;
}

const PROMOTION_CHOICES: Array<{ type: 'q' | 'r' | 'b' | 'n'; name: string }> = [
  { type: 'q', name: 'Dama' },
  { type: 'r', name: 'Torre' },
  { type: 'b', name: 'Bispo' },
  { type: 'n', name: 'Cavalo' },
];

export const PromotionModal: React.FC<PromotionModalProps> = ({
  color,
  theme,
  onSelect,
  onCancel,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#161920] border border-white/15 rounded-xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#f3f1ec]">
            Promover Peão
          </h2>
          <button
            type="button"
            onClick={onCancel}
            className="text-xs text-[#9d9a92] hover:text-[#f3f1ec] cursor-pointer"
          >
            Cancelar
          </button>
        </div>
        <p className="text-xs text-[#a8a49c]">
          Escolha a peça para substituir seu peão na oitava fileira:
        </p>
        <div className="grid grid-cols-4 gap-2.5">
          {PROMOTION_CHOICES.map((c) => (
            <button
              key={c.type}
              type="button"
              onClick={() => onSelect(c.type)}
              className="min-h-[82px] rounded-lg bg-[#252b38] hover:bg-[#c89d54] hover:text-[#0e1014] border border-white/15 transition-colors flex flex-col items-center justify-center gap-1.5 cursor-pointer group p-2"
            >
              <div className="w-10 h-10">
                <ChessPieceSvg type={c.type} color={color} theme={theme} />
              </div>
              <span className="text-[11px] font-medium">{c.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
