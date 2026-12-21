import React from 'react';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Lightbulb,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { MoveClassification } from '../types/chess';
import {
  SUDOKU_DIFFICULTIES,
  type SudokuAnalyzedMove,
  type SudokuDifficulty,
  type SudokuHint,
  type SudokuMode,
} from '../types/sudoku';
import { formatSudokuTime, getDifficultyMeta } from '../services/sudokuEngine';

interface SudokuCoachBarProps {
  mode: SudokuMode;
  difficulty: SudokuDifficulty;
  filledCount: number;
  mistakes: number;
  maxMistakes: number;
  hintsUsed: number;
  elapsedSec: number;
  accuracy: number;
  status: 'active' | 'completed' | 'failed';
  activeHint: SudokuHint | null;
  onApplyHint: () => void;
  onDismissHint: () => void;
  lastMove: SudokuAnalyzedMove | null;
  isStudying: boolean;
  studyTitle: string;
  studyIndex: number;
  studyTotal: number;
  onStudyStep: (idx: number) => void;
  onExitStudy: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSelectQuickDifficulty: (difficulty: SudokuDifficulty) => void;
  onOpenNewGame: () => void;
  onOpenDetails: () => void;
  onOpenLessons: () => void;
}

const CLASS_STYLES: Record<MoveClassification, { label: string; colorClass: string }> = {
  brilliant: { label: 'Jogada brilhante (!!)', colorClass: 'text-cyan-300' },
  excellent: { label: 'Excelente dedução (!)', colorClass: 'text-emerald-300' },
  good: { label: 'Lógica correta', colorClass: 'text-emerald-200' },
  inaccuracy: { label: 'Dica pedagógica', colorClass: 'text-amber-300' },
  mistake: { label: 'Conflito / Erro', colorClass: 'text-rose-400' },
  blunder: { label: 'Erro grave', colorClass: 'text-rose-400' },
  book: { label: 'Pista fixa', colorClass: 'text-sky-300' },
};

export const SudokuCoachBar: React.FC<SudokuCoachBarProps> = ({
  mode,
  difficulty,
  filledCount,
  mistakes,
  maxMistakes,
  hintsUsed,
  elapsedSec,
  accuracy,
  status,
  activeHint,
  onApplyHint,
  onDismissHint,
  lastMove,
  isStudying,
  studyTitle,
  studyIndex,
  studyTotal,
  onStudyStep,
  onExitStudy,
  soundEnabled,
  onToggleSound,
  onSelectQuickDifficulty,
  onOpenNewGame,
  onOpenDetails,
  onOpenLessons,
}) => {
  const diffMeta = getDifficultyMeta(difficulty);
  const modeLabel = isStudying
    ? `Revisão · ${studyTitle}`
    : mode === 'learning'
      ? `Sudoku · Modo Aprendizado`
      : `Sudoku · Desafio Solo`;

  const statusHeadline =
    status === 'completed'
      ? 'Tabuleiro concluído!'
      : status === 'failed'
        ? 'Limite de erros atingido'
        : `Nível ${diffMeta.label} · ${filledCount}/81`;

  const clampedAccuracy = Math.max(0, Math.min(100, Math.round(accuracy)));

  return (
    <div className="w-full space-y-2.5">
      {/* Status & Actions Card */}
      <div className="bg-[#14171d] border border-white/10 rounded-2xl px-3.5 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] text-[#a8a49c] truncate">{modeLabel}</div>
            <div className="text-sm font-semibold text-[#f3f1ec] truncate">{statusHeadline}</div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
              className="min-h-[38px] min-w-[38px] rounded-lg bg-[#1d212a] border border-white/10 text-[#f3f1ec] flex items-center justify-center cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#8f8c84]" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenNewGame}
              className="min-h-[38px] px-2.5 py-1 rounded-lg bg-white/6 hover:bg-white/12 text-xs font-medium text-[#d6d2c9] flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#c89d54]" />
              <span>Níveis</span>
            </button>
            <button
              type="button"
              onClick={onOpenLessons}
              className="min-h-[38px] px-2.5 py-1 rounded-lg bg-white/6 hover:bg-white/12 text-xs font-medium text-[#d6d2c9] flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5 text-[#c89d54]" />
              <span>Passos</span>
            </button>
            <button
              type="button"
              onClick={onOpenDetails}
              className="min-h-[38px] px-3 py-1 rounded-lg bg-white/6 hover:bg-white/12 text-xs font-medium text-[#e5c482] whitespace-nowrap cursor-pointer"
            >
              Revisar
            </button>
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="pt-1.5 border-t border-white/8 flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#a8a49c]">
          <span>
            Tempo: <strong className="text-[#f3f1ec]">{formatSudokuTime(elapsedSec)}</strong>
          </span>
          <span>
            Erros:{' '}
            <strong className={maxMistakes > 0 && mistakes >= maxMistakes ? 'text-rose-400' : 'text-[#f3f1ec]'}>
              {maxMistakes > 0 ? `${mistakes}/${maxMistakes}` : mistakes}
            </strong>
          </span>
          <span>
            Dicas: <strong className="text-[#e5c482]">{hintsUsed}</strong>
          </span>
        </div>
      </div>

      {/* Quick Difficulty Strip (Amador -> Profissional) */}
      <div className="bg-[#14171d] border border-white/10 rounded-2xl px-3 py-2.5 space-y-2">
        <div className="flex items-center justify-between text-[11px] text-[#a8a49c]">
          <span>Trocar Nível Rapidamente</span>
          <span className="font-mono-tabular text-[#e5c482]">{diffMeta.clues} pistas</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {SUDOKU_DIFFICULTIES.map((lvl) => {
            const active = lvl.id === difficulty;
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => onSelectQuickDifficulty(lvl.id)}
                className={`min-h-[38px] px-2 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer truncate ${
                  active
                    ? 'bg-[#c89d54]/20 border-[#c89d54] text-[#f0cf8b]'
                    : 'bg-[#1a1e26] border-white/8 text-[#c7c3ba] hover:bg-white/10'
                }`}
              >
                {lvl.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Pedagogical Hint Card */}
      {activeHint && !isStudying && (
        <div className="bg-[#1c1a13] border border-[#c89d54]/45 rounded-2xl px-3.5 py-3 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f0cf8b]">
              <Lightbulb className="w-4 h-4 shrink-0" />
              <span>{activeHint.technique}</span>
            </div>
            <button
              type="button"
              onClick={onDismissHint}
              aria-label="Fechar dica"
              className="text-[#9d9a92] hover:text-[#f3f1ec] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-[#e5e0d4] leading-relaxed">{activeHint.explanation}</p>
          <button
            type="button"
            onClick={onApplyHint}
            className="w-full min-h-[40px] px-3 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] cursor-pointer"
          >
            Preencher {activeHint.value} em L{activeHint.row}C{activeHint.col}
          </button>
        </div>
      )}

      {/* Accuracy & Last Move Card */}
      <div className="bg-[#14171d] border border-white/10 rounded-2xl px-3.5 py-3 space-y-2.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#a8a49c]">Precisão Lógica</span>
            <span className="font-mono-tabular font-semibold text-[#f3f1ec]">
              {clampedAccuracy}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#242833] overflow-hidden">
            <div
              className="h-full bg-[#c89d54] transition-all duration-300"
              style={{ width: `${clampedAccuracy}%` }}
            />
          </div>
        </div>

        {lastMove ? (
          <div className="pt-2 border-t border-white/8 space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className={`font-semibold ${CLASS_STYLES[lastMove.classification].colorClass}`}>
                {CLASS_STYLES[lastMove.classification].label}
              </span>
              <span className="font-mono-tabular text-[#9d9a92]">
                L{lastMove.row}C{lastMove.col} → {lastMove.newValue}
              </span>
            </div>
            <div className="text-[11px] text-[#e5c482] font-medium">{lastMove.technique}</div>
            <p className="text-xs text-[#d6d2c9] leading-relaxed">{lastMove.comment}</p>
          </div>
        ) : (
          <p className="pt-2 border-t border-white/8 text-xs text-[#9d9a92] leading-relaxed">
            Toque em uma célula vazia e insira um dígito de 1 a 9. Use o modo{' '}
            <strong className="text-[#d6d2c9]">Notas</strong> ou peça uma{' '}
            <strong className="text-[#d6d2c9]">Dica</strong> para aprender a técnica exata.
          </p>
        )}

        {isStudying && (
          <div className="pt-2 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#a8a49c]">
                Jogada <span className="font-mono-tabular text-[#f3f1ec]">{studyIndex + 1}</span> /{' '}
                <span className="font-mono-tabular">{studyTotal}</span>
              </span>
              <button
                type="button"
                onClick={onExitStudy}
                className="min-h-[36px] inline-flex items-center gap-1 text-xs text-[#e5c482] hover:underline cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Sair</span>
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => onStudyStep(0)}
                disabled={studyIndex <= 0}
                className="min-h-[44px] rounded-xl bg-[#1d212a] hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                aria-label="Primeira jogada"
              >
                <ChevronFirst className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onStudyStep(Math.max(0, studyIndex - 1))}
                disabled={studyIndex <= 0}
                className="min-h-[44px] rounded-xl bg-[#1d212a] hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                aria-label="Jogada anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onStudyStep(Math.min(studyTotal - 1, studyIndex + 1))}
                disabled={studyIndex >= studyTotal - 1}
                className="min-h-[44px] rounded-xl bg-[#1d212a] hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                aria-label="Próxima jogada"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onStudyStep(Math.max(0, studyTotal - 1))}
                disabled={studyIndex >= studyTotal - 1}
                className="min-h-[44px] rounded-xl bg-[#1d212a] hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                aria-label="Última jogada"
              >
                <ChevronLast className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
