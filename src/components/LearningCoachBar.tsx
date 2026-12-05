import React from 'react';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AnalyzedMove,
  EngineRecommendation,
  GameMode,
  MoveClassification,
  PieceColor,
} from '../types/chess';
import { formatEvalLabel } from '../services/chessEngine';

interface LearningCoachBarProps {
  mode: GameMode;
  turn: PieceColor;
  isCheck: boolean;
  isGameOver: boolean;
  gameOverText: string;
  isAiThinking: boolean;
  evalCp: number;
  lastAnalyzedMove: AnalyzedMove | null;
  recommendation: EngineRecommendation | null;
  showingHintArrow: boolean;
  onToggleHintArrow: () => void;
  onUndoMistake: () => void;
  canUndo: boolean;
  isStudying: boolean;
  studyTitle: string;
  studyIndex: number;
  studyTotal: number;
  onStudyStep: (idx: number) => void;
  onExitStudy: () => void;
  onlineInviteCode?: string;
  onlineWaiting?: boolean;
  onlineMyColor?: PieceColor;
  onCopyInviteLink?: () => void;
  inviteCopied?: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenDetails: () => void;
}

const CLASS_STYLES: Record<MoveClassification, { label: string; colorClass: string }> = {
  brilliant: { label: 'Brilhante (!!)', colorClass: 'text-cyan-300' },
  excellent: { label: 'Excelente (!)', colorClass: 'text-emerald-300' },
  good: { label: 'Bom lance', colorClass: 'text-emerald-200' },
  inaccuracy: { label: 'Imprecisão (?!) ', colorClass: 'text-amber-300' },
  mistake: { label: 'Erro (?)', colorClass: 'text-orange-300' },
  blunder: { label: 'Erro grave (??)', colorClass: 'text-rose-400' },
  book: { label: 'Teórico', colorClass: 'text-sky-300' },
};

export const LearningCoachBar: React.FC<LearningCoachBarProps> = ({
  mode,
  turn,
  isCheck,
  isGameOver,
  gameOverText,
  isAiThinking,
  evalCp,
  lastAnalyzedMove,
  recommendation,
  showingHintArrow,
  onToggleHintArrow,
  onUndoMistake,
  canUndo,
  isStudying,
  studyTitle,
  studyIndex,
  studyTotal,
  onStudyStep,
  onExitStudy,
  onlineInviteCode,
  onlineWaiting,
  onlineMyColor,
  onCopyInviteLink,
  inviteCopied,
  soundEnabled,
  onToggleSound,
  onOpenDetails,
}) => {
  const clamped = Math.max(-900, Math.min(900, evalCp));
  const whitePct = Math.round(50 + (clamped / 900) * 45);

  const turnLabel = isGameOver
    ? gameOverText
    : isAiThinking
      ? 'Computador pensando...'
      : mode === 'online'
        ? onlineWaiting
          ? 'Aguardando amigo entrar'
          : turn === onlineMyColor
            ? 'Sua vez de jogar'
            : 'Vez do adversário'
        : turn === 'w'
          ? 'Vez das Brancas'
          : 'Vez das Pretas';

  const modeLabel = isStudying
    ? `Estudo · ${studyTitle}`
    : mode === 'learning'
      ? 'Modo Aprendizado'
      : mode === 'ai'
        ? 'Contra Computador'
        : mode === 'online'
          ? 'Online em Tempo Real'
          : '2 Jogadores Local';

  return (
    <div className="w-full space-y-2.5">
      {/* Status & Online Invite Card */}
      <div className="bg-[#14171d] border border-white/10 rounded-2xl px-3.5 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] text-[#a8a49c] flex items-center gap-1.5 truncate">
              <span>{modeLabel}</span>
              {isCheck && !isGameOver && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-rose-400 font-semibold">Xeque</span>
                </>
              )}
            </div>
            <div className="text-sm font-semibold text-[#f3f1ec] truncate">
              {turnLabel}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
              className="lg:hidden min-h-[38px] min-w-[38px] rounded-lg bg-[#1d212a] border border-white/10 text-[#f3f1ec] flex items-center justify-center cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-[#8f8c84]" />}
            </button>
            <button
              type="button"
              onClick={onOpenDetails}
              className="min-h-[38px] px-3 py-1 rounded-lg bg-white/6 hover:bg-white/12 text-xs font-medium text-[#e5c482] whitespace-nowrap cursor-pointer"
            >
              Lances
            </button>
          </div>
        </div>

        {/* Online Invite Banner when Waiting */}
        {mode === 'online' && onlineWaiting && onlineInviteCode && (
          <div className="pt-2 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#a8a49c]">Código da sala</span>
              <span className="font-mono-tabular font-semibold text-[#e5c482]">
                {onlineInviteCode}
              </span>
            </div>
            <button
              type="button"
              onClick={onCopyInviteLink}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{inviteCopied ? 'Link copiado!' : 'Copiar Link de Convite'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Learning Mode Coach / Post-Game Study Bar */}
      {(mode === 'learning' || isStudying || recommendation) && (
        <div className="bg-[#14171d] border border-white/10 rounded-2xl px-3.5 py-3 space-y-2.5">
          {/* Evaluation Meter */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#a8a49c]">Avaliação da Posição</span>
              <span className="font-mono-tabular font-semibold text-[#f3f1ec]">
                {formatEvalLabel(evalCp)}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#242833] overflow-hidden">
              <div
                className="h-full bg-[#e8e3d8] transition-all duration-300"
                style={{ width: `${whitePct}%` }}
              />
            </div>
          </div>

          {/* Last Move Reaction */}
          {lastAnalyzedMove && (
            <div className="pt-2 border-t border-white/8 space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className={`font-semibold ${CLASS_STYLES[lastAnalyzedMove.classification].colorClass}`}>
                  {CLASS_STYLES[lastAnalyzedMove.classification].label}
                </span>
                <span className="font-mono-tabular text-[#9d9a92]">
                  {lastAnalyzedMove.san}
                </span>
              </div>
              <p className="text-xs text-[#d6d2c9] leading-relaxed">
                {lastAnalyzedMove.comment}
              </p>
              {(lastAnalyzedMove.classification === 'mistake' ||
                lastAnalyzedMove.classification === 'blunder' ||
                lastAnalyzedMove.classification === 'inaccuracy') &&
                canUndo &&
                !isStudying && (
                  <button
                    type="button"
                    onClick={onUndoMistake}
                    className="mt-1 min-h-[36px] inline-flex items-center gap-1.5 text-xs font-medium text-[#e5c482] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Desfazer e tentar novamente</span>
                  </button>
                )}
            </div>
          )}

          {/* Best Move Suggestion */}
          {recommendation && !isGameOver && (
            <div className="pt-2 border-t border-white/8 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#a8a49c]">
                  Melhor lance:{' '}
                  <strong className="font-mono-tabular text-emerald-300">
                    {recommendation.bestMoveSan}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={onToggleHintArrow}
                  className="min-h-[36px] px-2 inline-flex items-center gap-1 text-xs font-medium text-[#e5c482] hover:text-[#f3f1ec] cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{showingHintArrow ? 'Ocultar seta' : 'Ver seta'}</span>
                </button>
              </div>
              <p className="text-[11px] text-[#a8a49c] leading-relaxed">
                {recommendation.explanation}
              </p>
            </div>
          )}

          {/* Post-Game Study Step Controls */}
          {isStudying && (
            <div className="pt-2 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#a8a49c]">
                  Lance <span className="font-mono-tabular text-[#f3f1ec]">{studyIndex}</span> /{' '}
                  <span className="font-mono-tabular">{studyTotal}</span>
                </span>
                <button
                  type="button"
                  onClick={onExitStudy}
                  className="min-h-[36px] inline-flex items-center gap-1 text-xs text-[#e5c482] hover:underline cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Sair do Estudo</span>
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => onStudyStep(0)}
                  disabled={studyIndex <= 0}
                  className="min-h-[44px] rounded-xl bg-[#1d212a] hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                  aria-label="Início da partida"
                >
                  <ChevronFirst className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onStudyStep(Math.max(0, studyIndex - 1))}
                  disabled={studyIndex <= 0}
                  className="min-h-[44px] rounded-xl bg-[#1d212a] hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                  aria-label="Lance anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onStudyStep(Math.min(studyTotal, studyIndex + 1))}
                  disabled={studyIndex >= studyTotal}
                  className="min-h-[44px] rounded-xl bg-[#1d212a] hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                  aria-label="Próximo lance"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onStudyStep(studyTotal)}
                  disabled={studyIndex >= studyTotal}
                  className="min-h-[44px] rounded-xl bg-[#1d212a] hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                  aria-label="Último lance"
                >
                  <ChevronLast className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
