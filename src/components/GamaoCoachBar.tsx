import React from 'react';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  GraduationCap,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { MoveClassification } from '../types/chess';
import type {
  GamaoAnalyzedTurn,
  GamaoColor,
  GamaoMode,
  GamaoRecommendation,
} from '../types/gamao';

interface GamaoCoachBarProps {
  mode: GamaoMode;
  activeTurn: GamaoColor;
  myColor: GamaoColor;
  isGameOver: boolean;
  gameOverText: string;
  isAiThinking: boolean;
  evalScore: number; // 0..100 from myColor perspective
  pipWhite: number;
  pipBlack: number;
  lastAnalyzedTurn: GamaoAnalyzedTurn | null;
  recommendation: GamaoRecommendation | null;
  showingHint: boolean;
  onToggleHint: () => void;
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
  onCopyInviteLink?: () => void;
  inviteCopied?: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenDetails: () => void;
  onOpenLessons: () => void;
}

const CLASS_STYLES: Record<MoveClassification, { label: string; colorClass: string }> = {
  brilliant: { label: 'Brilhante (!!)', colorClass: 'text-cyan-300' },
  excellent: { label: 'Excelente (!)', colorClass: 'text-emerald-300' },
  good: { label: 'Boa jogada', colorClass: 'text-emerald-200' },
  inaccuracy: { label: 'Imprecisão (?!) ', colorClass: 'text-amber-300' },
  mistake: { label: 'Erro (?)', colorClass: 'text-orange-300' },
  blunder: { label: 'Erro grave (??)', colorClass: 'text-rose-400' },
  book: { label: 'Teórica', colorClass: 'text-sky-300' },
};

export const GamaoCoachBar: React.FC<GamaoCoachBarProps> = ({
  mode,
  activeTurn,
  myColor,
  isGameOver,
  gameOverText,
  isAiThinking,
  evalScore,
  pipWhite,
  pipBlack,
  lastAnalyzedTurn,
  recommendation,
  showingHint,
  onToggleHint,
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
  onCopyInviteLink,
  inviteCopied,
  soundEnabled,
  onToggleSound,
  onOpenDetails,
  onOpenLessons,
}) => {
  const turnLabel = isGameOver
    ? gameOverText
    : isAiThinking
      ? 'Computador pensando...'
      : mode === 'online'
        ? onlineWaiting
          ? 'Aguardando amigo entrar'
          : activeTurn === myColor
            ? 'Sua vez (role ou mova)'
            : 'Vez do adversário'
        : activeTurn === 'w'
          ? mode === 'local'
            ? 'Vez das Brancas'
            : 'Sua vez (Brancas)'
          : mode === 'local'
            ? 'Vez das Pretas'
            : 'Vez do adversário (Pretas)';

  const modeLabel = isStudying
    ? `Estudo · ${studyTitle}`
    : mode === 'learning'
      ? 'Gamão · Modo Aprendizado'
      : mode === 'ai'
        ? 'Gamão · Contra Computador'
        : mode === 'online'
          ? 'Gamão · Online em Tempo Real'
          : 'Gamão · 2 Jogadores Local';

  const clampedEval = Math.max(5, Math.min(95, Math.round(evalScore)));

  return (
    <div className="w-full space-y-2.5">
      {/* Status & Online Invite Card */}
      <div className="bg-[#14171d] border border-white/10 rounded-2xl px-3.5 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] text-[#a8a49c] truncate">{modeLabel}</div>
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
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#8f8c84]" />
              )}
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
              Jogadas
            </button>
          </div>
        </div>

        {/* Pip Count Race Summary */}
        <div className="pt-1.5 border-t border-white/8 flex items-center justify-between text-[11px] font-mono-tabular text-[#a8a49c]">
          <span>
            Pip Brancas: <strong className="text-[#f3f1ec]">{pipWhite}</strong>
          </span>
          <span>
            {pipWhite < pipBlack
              ? `Brancas -${pipBlack - pipWhite}`
              : pipBlack < pipWhite
                ? `Pretas -${pipWhite - pipBlack}`
                : 'Corrida empatada'}
          </span>
          <span>
            Pip Pretas: <strong className="text-[#e5c482]">{pipBlack}</strong>
          </span>
        </div>

        {mode === 'online' && onlineWaiting && onlineInviteCode && (
          <div className="pt-2 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#a8a49c]">Código da sala de Gamão</span>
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

      {/* Live Coach / Reaction / Post-Game Study Card */}
      {(mode === 'learning' || isStudying || recommendation || lastAnalyzedTurn) && (
        <div className="bg-[#14171d] border border-white/10 rounded-2xl px-3.5 py-3 space-y-2.5">
          {/* Position Advantage Bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#a8a49c]">Corrida & Posição</span>
              <span className="font-mono-tabular font-semibold text-[#f3f1ec]">
                {clampedEval >= 55
                  ? `Favorável (${clampedEval}%)`
                  : clampedEval <= 45
                    ? `Desfavorável (${clampedEval}%)`
                    : `Equilibrado (${clampedEval}%)`}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#242833] overflow-hidden">
              <div
                className="h-full bg-[#c89d54] transition-all duration-300"
                style={{ width: `${clampedEval}%` }}
              />
            </div>
          </div>

          {/* Last Turn Reaction */}
          {lastAnalyzedTurn && (
            <div className="pt-2 border-t border-white/8 space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span
                  className={`font-semibold ${
                    CLASS_STYLES[lastAnalyzedTurn.classification].colorClass
                  }`}
                >
                  {CLASS_STYLES[lastAnalyzedTurn.classification].label}
                </span>
                <span className="font-mono-tabular text-[#9d9a92] truncate max-w-[165px]">
                  ({lastAnalyzedTurn.diceLabel}) {lastAnalyzedTurn.actionLabel}
                </span>
              </div>
              <p className="text-xs text-[#d6d2c9] leading-relaxed">
                {lastAnalyzedTurn.comment}
              </p>
              {(lastAnalyzedTurn.classification === 'mistake' ||
                lastAnalyzedTurn.classification === 'blunder' ||
                lastAnalyzedTurn.classification === 'inaccuracy') &&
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
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="text-[#a8a49c] truncate">
                  Melhor sequência:{' '}
                  <strong className="text-emerald-300 font-mono-tabular">
                    {recommendation.actionLabel}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={onToggleHint}
                  className="min-h-[36px] px-2 inline-flex items-center gap-1 text-xs font-medium text-[#e5c482] hover:text-[#f3f1ec] shrink-0 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{showingHint ? 'Ocultar' : 'Destacar'}</span>
                </button>
              </div>
              <p className="text-[11px] text-[#a8a49c] leading-relaxed">
                {recommendation.explanation}
              </p>
            </div>
          )}

          {/* Post-Game Study Stepper */}
          {isStudying && (
            <div className="pt-2 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#a8a49c]">
                  Turno <span className="font-mono-tabular text-[#f3f1ec]">{studyIndex}</span> /{' '}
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
                  aria-label="Turno anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onStudyStep(Math.min(studyTotal, studyIndex + 1))}
                  disabled={studyIndex >= studyTotal}
                  className="min-h-[44px] rounded-xl bg-[#1d212a] hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                  aria-label="Próximo turno"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onStudyStep(studyTotal)}
                  disabled={studyIndex >= studyTotal}
                  className="min-h-[44px] rounded-xl bg-[#1d212a] hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                  aria-label="Último turno"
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
