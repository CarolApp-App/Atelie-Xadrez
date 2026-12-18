import React from 'react';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { MoveClassification } from '../types/chess';
import type { QuizAnalyzedStep, QuizMode } from '../types/quiz';

interface QuizCoachBarProps {
  mode: QuizMode;
  themeLabel: string;
  currentIndex: number;
  totalQuestions: number;
  scoreP1: number;
  scoreP2: number;
  streak: number;
  bestStreak: number;
  accuracy: number;
  isCompleted: boolean;
  lastStep: QuizAnalyzedStep | null;
  isStudying: boolean;
  studyTitle: string;
  studyIndex: number;
  studyTotal: number;
  onStudyStep: (idx: number) => void;
  onExitStudy: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenThemes: () => void;
  onOpenDetails: () => void;
  onOpenLessons: () => void;
}

const CLASS_STYLES: Record<MoveClassification, { label: string; colorClass: string }> = {
  brilliant: { label: 'Resposta relâmpago (!!)', colorClass: 'text-cyan-300' },
  excellent: { label: 'Excelente (!)', colorClass: 'text-emerald-300' },
  good: { label: 'Correta', colorClass: 'text-emerald-200' },
  inaccuracy: { label: 'Com dica', colorClass: 'text-amber-300' },
  mistake: { label: 'Incorreta', colorClass: 'text-rose-400' },
  blunder: { label: 'Tempo esgotado', colorClass: 'text-rose-400' },
  book: { label: 'Teórica', colorClass: 'text-sky-300' },
};

export const QuizCoachBar: React.FC<QuizCoachBarProps> = ({
  mode,
  themeLabel,
  currentIndex,
  totalQuestions,
  scoreP1,
  scoreP2,
  streak,
  bestStreak,
  accuracy,
  isCompleted,
  lastStep,
  isStudying,
  studyTitle,
  studyIndex,
  studyTotal,
  onStudyStep,
  onExitStudy,
  soundEnabled,
  onToggleSound,
  onOpenThemes,
  onOpenDetails,
  onOpenLessons,
}) => {
  const modeLabel = isStudying
    ? `Revisão · ${studyTitle}`
    : mode === 'learning'
      ? 'Quiz · Modo Aprendizado'
      : mode === 'local'
        ? 'Quiz · Duelo Local 2P'
        : 'Quiz · Desafio Solo';

  const statusHeadline = isCompleted
    ? 'Rodada concluída'
    : `Pergunta ${Math.min(currentIndex + 1, totalQuestions)} de ${totalQuestions}`;

  const clampedAccuracy = Math.max(0, Math.min(100, Math.round(accuracy)));

  return (
    <div className="w-full space-y-2.5">
      {/* Status & Actions Card */}
      <div className="bg-[#14171d] border border-white/10 rounded-2xl px-3.5 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] text-[#a8a49c] truncate">{modeLabel}</div>
            <div className="text-sm font-semibold text-[#f3f1ec] truncate">
              {statusHeadline}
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
              onClick={onOpenThemes}
              className="min-h-[38px] px-2.5 py-1 rounded-lg bg-white/6 hover:bg-white/12 text-xs font-medium text-[#d6d2c9] flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#c89d54]" />
              <span>Temas</span>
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

        {/* Score & Theme Summary */}
        <div className="pt-1.5 border-t border-white/8 flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#a8a49c]">
          <span className="truncate text-[#e5c482] font-sans font-medium">{themeLabel}</span>
          {mode === 'local' ? (
            <span className="shrink-0">
              J1 <strong className="text-[#f3f1ec]">{scoreP1}</strong> × J2{' '}
              <strong className="text-[#e5c482]">{scoreP2}</strong>
            </span>
          ) : (
            <span className="shrink-0">
              <strong className="text-[#f3f1ec]">{scoreP1}</strong> pts · Seq{' '}
              <strong className="text-[#e5c482]">{streak}</strong> (máx {bestStreak})
            </span>
          )}
        </div>
      </div>

      {/* Accuracy & Last Question Explanation Card */}
      <div className="bg-[#14171d] border border-white/10 rounded-2xl px-3.5 py-3 space-y-2.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#a8a49c]">Aproveitamento na Sessão</span>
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

        {lastStep && (
          <div className="pt-2 border-t border-white/8 space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className={`font-semibold ${CLASS_STYLES[lastStep.classification].colorClass}`}>
                {CLASS_STYLES[lastStep.classification].label}
              </span>
              <span className="font-mono-tabular text-[#9d9a92]">
                +{lastStep.pointsEarned} pts · {lastStep.timeSpentSec}s
              </span>
            </div>
            <p className="text-xs text-[#d6d2c9] leading-relaxed">{lastStep.explanation}</p>
          </div>
        )}

        {isStudying && (
          <div className="pt-2 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#a8a49c]">
                Questão{' '}
                <span className="font-mono-tabular text-[#f3f1ec]">{studyIndex + 1}</span> /{' '}
                <span className="font-mono-tabular">{studyTotal}</span>
              </span>
              <button
                type="button"
                onClick={onExitStudy}
                className="min-h-[36px] inline-flex items-center gap-1 text-xs text-[#e5c482] hover:underline cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Sair da Revisão</span>
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => onStudyStep(0)}
                disabled={studyIndex <= 0}
                className="min-h-[44px] rounded-xl bg-[#1d212a] hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                aria-label="Primeira questão"
              >
                <ChevronFirst className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onStudyStep(Math.max(0, studyIndex - 1))}
                disabled={studyIndex <= 0}
                className="min-h-[44px] rounded-xl bg-[#1d212a] hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                aria-label="Questão anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onStudyStep(Math.min(studyTotal - 1, studyIndex + 1))}
                disabled={studyIndex >= studyTotal - 1}
                className="min-h-[44px] rounded-xl bg-[#1d212a] hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                aria-label="Próxima questão"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onStudyStep(Math.max(0, studyTotal - 1))}
                disabled={studyIndex >= studyTotal - 1}
                className="min-h-[44px] rounded-xl bg-[#1d212a] hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                aria-label="Última questão"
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
