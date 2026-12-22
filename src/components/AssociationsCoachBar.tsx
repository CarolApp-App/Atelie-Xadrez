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
  ASSOCIATIONS_DIFFICULTIES,
  ASSOCIATIONS_PACKS,
  type AssociationsAnalyzedMove,
  type AssociationsDifficulty,
  type AssociationsHint,
  type AssociationsMode,
  type AssociationsPackId,
} from '../types/associations';
import {
  formatAssociationsTime,
  getAssociationsDifficultyMeta,
} from '../services/associationsEngine';

interface AssociationsCoachBarProps {
  mode: AssociationsMode;
  difficulty: AssociationsDifficulty;
  packId: AssociationsPackId;
  completedCount: number;
  totalCategories: number;
  movesUsed: number;
  maxMoves: number;
  mistakes: number;
  hintsUsed: number;
  score: number;
  elapsedSec: number;
  accuracy: number;
  status: 'active' | 'completed' | 'failed';
  activeHint: AssociationsHint | null;
  onApplyHint: () => void;
  onDismissHint: () => void;
  lastMove: AssociationsAnalyzedMove | null;
  isStudying: boolean;
  studyTitle: string;
  studyIndex: number;
  studyTotal: number;
  onStudyStep: (idx: number) => void;
  onExitStudy: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSelectQuickDifficulty: (difficulty: AssociationsDifficulty) => void;
  onOpenNewGame: () => void;
  onOpenDetails: () => void;
  onOpenLessons: () => void;
}

const CLASS_STYLES: Record<MoveClassification, { label: string; colorClass: string }> = {
  brilliant: { label: 'Categoria concluída! (!!)', colorClass: 'text-cyan-300' },
  excellent: { label: 'Excelente associação (!)', colorClass: 'text-emerald-300' },
  good: { label: 'Jogada válida', colorClass: 'text-emerald-200' },
  inaccuracy: { label: 'Dica aplicada', colorClass: 'text-amber-300' },
  mistake: { label: 'Associação incorreta', colorClass: 'text-rose-400' },
  blunder: { label: 'Erro', colorClass: 'text-rose-400' },
  book: { label: 'Monte reciclado', colorClass: 'text-sky-300' },
};

export const AssociationsCoachBar: React.FC<AssociationsCoachBarProps> = ({
  mode,
  difficulty,
  packId,
  completedCount,
  totalCategories,
  movesUsed,
  maxMoves,
  mistakes,
  hintsUsed,
  score,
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
  const diffMeta = getAssociationsDifficultyMeta(difficulty);
  const packMeta =
    ASSOCIATIONS_PACKS.find((p) => p.id === packId) || ASSOCIATIONS_PACKS[0];

  const headline = isStudying
    ? `Revisão · ${studyTitle}`
    : mode === 'learning'
      ? 'Associações · Modo Aprendizado'
      : 'Associações · Desafio Solo';

  const statusText =
    status === 'completed'
      ? 'Vitória concluída!'
      : status === 'failed'
        ? 'Fim dos movimentos'
        : `${completedCount}/${totalCategories} categorias · ${score} pts`;

  const moveMeta = lastMove
    ? CLASS_STYLES[lastMove.classification] || CLASS_STYLES.good
    : null;

  return (
    <div className="bg-[#14171d] border border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col gap-4 shadow-2xl">
      {/* Header Row */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-[#e5c482] truncate">
            {headline}
          </div>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-[#f3f1ec] leading-tight mt-0.5">
            {statusText}
          </h2>
          <div className="text-[11px] text-[#9d9a92] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>{diffMeta.label}</span>
            <span aria-hidden="true">·</span>
            <span>{packMeta.label}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{formatAssociationsTime(elapsedSec)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Desativar som' : 'Ativar som'}
          className="min-h-[40px] min-w-[40px] rounded-lg bg-[#1a1e26] border border-white/10 text-[#c7c3ba] hover:text-[#f3f1ec] flex items-center justify-center shrink-0 cursor-pointer"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      </div>

      {/* Primary Action Strip */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={onOpenNewGame}
          className="min-h-[42px] px-2.5 rounded-xl bg-[#1a1e26] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#c89d54]" />
          <span>Temas</span>
        </button>
        <button
          type="button"
          onClick={onOpenLessons}
          className="min-h-[42px] px-2.5 rounded-xl bg-[#1a1e26] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <GraduationCap className="w-3.5 h-3.5 text-[#c89d54]" />
          <span>Passos</span>
        </button>
        <button
          type="button"
          onClick={onOpenDetails}
          className="min-h-[42px] px-2.5 rounded-xl bg-[#1a1e26] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <span>Revisar</span>
        </button>
      </div>

      {/* Quick 6-Level Selector */}
      <div className="space-y-2 pt-3 border-t border-white/8">
        <div className="text-[11px] font-medium text-[#a8a49c]">Nível rápido</div>
        <div className="grid grid-cols-3 gap-1.5">
          {ASSOCIATIONS_DIFFICULTIES.map((d) => {
            const active = d.id === difficulty;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => onSelectQuickDifficulty(d.id)}
                className={`min-h-[36px] px-2 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#c89d54] text-[#0e1014] font-semibold'
                    : 'bg-[#1a1e26] text-[#c7c3ba] border border-white/8 hover:border-white/20 hover:text-[#f3f1ec]'
                }`}
              >
                {d.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Pedagogical Hint */}
      {activeHint && (
        <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-3 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              <Lightbulb className="w-3.5 h-3.5 shrink-0" />
              <span>{activeHint.title}</span>
            </div>
            <button
              type="button"
              onClick={onDismissHint}
              aria-label="Fechar dica"
              className="text-[#c7c3ba] hover:text-[#f3f1ec] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-[#f3f1ec]/90 leading-relaxed">
            {activeHint.explanation}
          </p>
          <button
            type="button"
            onClick={onApplyHint}
            className="w-full min-h-[38px] rounded-lg bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] cursor-pointer"
          >
            Executar dica agora
          </button>
        </div>
      )}

      {/* Metrics & Accuracy */}
      <div className="pt-3 border-t border-white/8 space-y-2.5">
        <div className="flex items-center justify-between text-xs text-[#c7c3ba]">
          <span>Precisão das associações</span>
          <span className="font-mono-tabular font-semibold text-[#f3f1ec]">
            {accuracy}%
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#c89d54] transition-all duration-300"
            style={{ width: `${Math.max(4, Math.min(100, accuracy))}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[#9d9a92]">
          <span className="font-mono-tabular">
            Mov: {movesUsed}
            {maxMoves > 0 ? `/${maxMoves}` : ''}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">Erros: {mistakes}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">Dicas: {hintsUsed}</span>
        </div>
      </div>

      {/* Last Move Feedback */}
      <div className="pt-3 border-t border-white/8 space-y-1">
        {lastMove && moveMeta ? (
          <>
            <div className={`text-xs font-semibold ${moveMeta.colorClass}`}>
              {moveMeta.label}
              {lastMove.cardLabel ? ` · ${lastMove.cardLabel}` : ''}
            </div>
            <p className="text-xs text-[#c7c3ba] leading-relaxed">
              {lastMove.comment}
            </p>
          </>
        ) : (
          <p className="text-xs text-[#9d9a92] leading-relaxed">
            Toque em uma carta aberta para selecioná-la e depois em uma Base (no topo)
            ou coluna de mesma categoria. Dê toque duplo para enviar direto.
          </p>
        )}
      </div>

      {/* Study Navigation Controls */}
      {isStudying && (
        <div className="pt-3 border-t border-white/8 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-[#d6d2c9]">
            <span className="font-mono-tabular">
              Jogada {studyIndex} de {studyTotal}
            </span>
            <button
              type="button"
              onClick={onExitStudy}
              className="text-xs text-[#e5c482] hover:underline cursor-pointer"
            >
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              disabled={studyIndex <= 0}
              onClick={() => onStudyStep(0)}
              className="min-h-[38px] rounded-lg bg-[#1a1e26] border border-white/10 flex items-center justify-center disabled:opacity-40 cursor-pointer"
              aria-label="Primeira jogada"
            >
              <ChevronFirst className="w-4 h-4 text-[#f3f1ec]" />
            </button>
            <button
              type="button"
              disabled={studyIndex <= 0}
              onClick={() => onStudyStep(Math.max(0, studyIndex - 1))}
              className="min-h-[38px] rounded-lg bg-[#1a1e26] border border-white/10 flex items-center justify-center disabled:opacity-40 cursor-pointer"
              aria-label="Jogada anterior"
            >
              <ChevronLeft className="w-4 h-4 text-[#f3f1ec]" />
            </button>
            <button
              type="button"
              disabled={studyIndex >= studyTotal}
              onClick={() => onStudyStep(Math.min(studyTotal, studyIndex + 1))}
              className="min-h-[38px] rounded-lg bg-[#1a1e26] border border-white/10 flex items-center justify-center disabled:opacity-40 cursor-pointer"
              aria-label="Próxima jogada"
            >
              <ChevronRight className="w-4 h-4 text-[#f3f1ec]" />
            </button>
            <button
              type="button"
              disabled={studyIndex >= studyTotal}
              onClick={() => onStudyStep(studyTotal)}
              className="min-h-[38px] rounded-lg bg-[#1a1e26] border border-white/10 flex items-center justify-center disabled:opacity-40 cursor-pointer"
              aria-label="Última jogada"
            >
              <ChevronLast className="w-4 h-4 text-[#f3f1ec]" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
