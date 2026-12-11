import React from 'react';
import {
  ArrowUpDown,
  History,
  Lightbulb,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { BoardTheme } from '../types/chess';

interface BottomDockProps {
  theme: BoardTheme;
  onChangeTheme: (theme: BoardTheme) => void;
  onFlipBoard: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  canUndo: boolean;
  onUndo: () => void;
  onShowHint: () => void;
  onNewGame: () => void;
  onOpenHistory: () => void;
  hintActive: boolean;
}

const THEME_OPTIONS: Array<{ id: BoardTheme; label: string; swatch: string }> = [
  { id: 'walnut', label: 'Nogueira', swatch: '#6e472b' },
  { id: 'marble', label: 'Mármore', swatch: '#d6d4ce' },
  { id: 'gold', label: 'Ouro', swatch: '#d4ab5c' },
];

export const BottomDock: React.FC<BottomDockProps> = ({
  theme,
  onChangeTheme,
  onFlipBoard,
  soundEnabled,
  onToggleSound,
  canUndo,
  onUndo,
  onShowHint,
  onNewGame,
  onOpenHistory,
  hintActive,
}) => {
  return (
    <>
      {/* Desktop Inline Board Action Bar */}
      <div className="hidden lg:flex items-center justify-between gap-3 w-full pt-2">
        <div className="flex items-center gap-1.5 bg-[#14171d] p-1 rounded-xl border border-white/10">
          {THEME_OPTIONS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeTheme(t.id)}
              title={t.label}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer ${
                theme === t.id
                  ? 'bg-white/12 text-[#f3f1ec]'
                  : 'text-[#a8a49c] hover:text-[#f3f1ec]'
              }`}
            >
              <span
                className="w-3 h-3 rounded-full border border-white/25 shrink-0"
                style={{ backgroundColor: t.swatch }}
              />
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onFlipBoard}
            title="Girar tabuleiro"
            className="min-h-[40px] px-3 rounded-xl bg-[#14171d] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>Girar</span>
          </button>

          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="min-h-[40px] px-3 rounded-xl bg-[#14171d] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Desfazer</span>
          </button>

          <button
            type="button"
            onClick={onShowHint}
            className={`min-h-[40px] px-3 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              hintActive
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                : 'bg-[#14171d] border-white/10 text-[#f3f1ec] hover:bg-white/10'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>Melhor Lance</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#14171d] border border-white/10 text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-[#8f8c84]" />}
          </button>

          <button
            type="button"
            onClick={onNewGame}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nova</span>
          </button>
        </div>
      </div>

      {/* Mobile Fixed Thumb-Zone Bottom Bar (<= 15% sticky height, >= 44px touch targets) */}
      <nav
        aria-label="Controles móveis"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 min-h-15 pb-safe bg-[#111319] border-t border-white/12 grid grid-cols-5 items-center px-1"
      >
        <button
          type="button"
          onClick={onNewGame}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[#e5c482] active:scale-95 transition-transform cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          <span className="text-[10px] font-medium">Nova</span>
        </button>

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[#d6d2c9] disabled:opacity-35 active:scale-95 transition-transform cursor-pointer"
        >
          <RotateCcw className="w-5 h-5" />
          <span className="text-[10px] font-medium">Desfazer</span>
        </button>

        <button
          type="button"
          onClick={onShowHint}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform cursor-pointer ${
            hintActive ? 'text-emerald-300' : 'text-[#d6d2c9]'
          }`}
        >
          <Lightbulb className="w-5 h-5" />
          <span className="text-[10px] font-medium">Analisar</span>
        </button>

        <button
          type="button"
          onClick={onFlipBoard}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[#d6d2c9] active:scale-95 transition-transform cursor-pointer"
        >
          <ArrowUpDown className="w-5 h-5" />
          <span className="text-[10px] font-medium">Girar</span>
        </button>

        <button
          type="button"
          onClick={onOpenHistory}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[#d6d2c9] active:scale-95 transition-transform cursor-pointer"
        >
          <History className="w-5 h-5" />
          <span className="text-[10px] font-medium">Partidas</span>
        </button>
      </nav>
    </>
  );
};
