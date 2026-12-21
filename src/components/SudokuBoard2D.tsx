import React, { useEffect, useMemo } from 'react';
import {
  Check,
  Eraser,
  Lightbulb,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trophy,
  Undo2,
  XCircle,
} from 'lucide-react';
import type { BoardTheme } from '../types/chess';
import {
  SUDOKU_DIFFICULTIES,
  type SudokuAnalyzedMove,
  type SudokuDifficulty,
  type SudokuGameState,
  type SudokuHint,
} from '../types/sudoku';
import {
  countFilledCells,
  formatSudokuTime,
  getConflictingCells,
  getDifficultyMeta,
  getDigitCounts,
  getPeerCells,
} from '../services/sudokuEngine';

interface SudokuBoard2DProps {
  state: SudokuGameState;
  selectedCell: number | null;
  onSelectCell: (cell: number | null) => void;
  notesMode: boolean;
  onToggleNotesMode: () => void;
  paused: boolean;
  onTogglePause: () => void;
  theme: BoardTheme;
  activeHint: SudokuHint | null;
  canUndo: boolean;
  isStudying: boolean;
  studyMove: SudokuAnalyzedMove | null;
  onInputDigit: (digit: number) => void;
  onErase: () => void;
  onUndo: () => void;
  onRequestHint: () => void;
  onFillAutoNotes: () => void;
  onOpenNewGame: () => void;
  onOpenReview: () => void;
  onReplaySameDifficulty: () => void;
  onStartNextDifficulty: (difficulty: SudokuDifficulty) => void;
  onExitStudy: () => void;
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export const SudokuBoard2D: React.FC<SudokuBoard2DProps> = ({
  state,
  selectedCell,
  onSelectCell,
  notesMode,
  onToggleNotesMode,
  paused,
  onTogglePause,
  theme,
  activeHint,
  canUndo,
  isStudying,
  studyMove,
  onInputDigit,
  onErase,
  onUndo,
  onRequestHint,
  onFillAutoNotes,
  onOpenNewGame,
  onOpenReview,
  onReplaySameDifficulty,
  onStartNextDifficulty,
  onExitStudy,
}) => {
  const diffMeta = getDifficultyMeta(state.difficulty);
  const diffIdx = SUDOKU_DIFFICULTIES.findIndex((d) => d.id === state.difficulty);
  const nextDiff =
    diffIdx >= 0 && diffIdx < SUDOKU_DIFFICULTIES.length - 1
      ? SUDOKU_DIFFICULTIES[diffIdx + 1]
      : null;

  const board = state.board;
  const puzzle = state.puzzle;
  const solution = state.solution;
  const filledCount = useMemo(() => countFilledCells(board), [board]);
  const digitCounts = useMemo(() => getDigitCounts(board), [board]);
  const conflictCells = useMemo(() => getConflictingCells(board), [board]);

  const focusedCell = isStudying && studyMove ? studyMove.cell : selectedCell;
  const peerCells = useMemo(() => {
    if (focusedCell === null) return new Set<number>();
    return getPeerCells(focusedCell);
  }, [focusedCell]);

  const hintHighlights = useMemo(() => {
    if (!activeHint) return new Set<number>();
    return new Set<number>(activeHint.highlightCells);
  }, [activeHint]);

  const selectedValue =
    focusedCell !== null && board[focusedCell] && board[focusedCell] !== '0'
      ? Number(board[focusedCell])
      : 0;

  // Theme surface tones matching Atelier Jogos
  const palette = useMemo(() => {
    if (theme === 'marble') {
      return {
        frameBg: 'bg-[#1a1f28] border-slate-400/25',
        cellBase: 'bg-[#141821]',
        cellAlt: 'bg-[#191f2b]',
        cellPeer: 'bg-[#222a3a]',
        cellSame: 'bg-[#2c374c]',
        cellSelected: 'bg-[#3b4760] ring-2 ring-inset ring-[#d7b573]',
        gridHairline: 'border-white/10',
        gridStrong: 'border-slate-300/45',
        clueText: 'text-[#f3f1ec]',
        userText: 'text-[#e5c482]',
      };
    }
    if (theme === 'gold') {
      return {
        frameBg: 'bg-[#1b1710] border-[#c89d54]/45',
        cellBase: 'bg-[#14120e]',
        cellAlt: 'bg-[#1c1811]',
        cellPeer: 'bg-[#262015]',
        cellSame: 'bg-[#342a18]',
        cellSelected: 'bg-[#42341c] ring-2 ring-inset ring-[#f0cf8b]',
        gridHairline: 'border-[#c89d54]/15',
        gridStrong: 'border-[#c89d54]/55',
        clueText: 'text-[#f6f1e3]',
        userText: 'text-[#f0cf8b]',
      };
    }
    return {
      frameBg: 'bg-[#1a1512] border-[#c89d54]/30',
      cellBase: 'bg-[#13151b]',
      cellAlt: 'bg-[#191c24]',
      cellPeer: 'bg-[#222631]',
      cellSame: 'bg-[#2f2920]',
      cellSelected: 'bg-[#3d3221] ring-2 ring-inset ring-[#e5c482]',
      gridHairline: 'border-white/10',
      gridStrong: 'border-[#c89d54]/50',
      clueText: 'text-[#f3f1ec]',
      userText: 'text-[#e5c482]',
    };
  }, [theme]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isStudying || state.status !== 'active' || paused) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }

      if (e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        onInputDigit(Number(e.key));
        return;
      }
      if (e.key === '0' || e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        onErase();
        return;
      }
      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        onToggleNotesMode();
        return;
      }
      if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        onRequestHint();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        onUndo();
        return;
      }

      if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const cur = selectedCell === null ? 40 : selectedCell;
        const r = Math.floor(cur / 9);
        const c = cur % 9;
        let nr = r;
        let nc = c;
        if (e.key === 'ArrowUp') nr = (r + 8) % 9;
        if (e.key === 'ArrowDown') nr = (r + 1) % 9;
        if (e.key === 'ArrowLeft') nc = (c + 8) % 9;
        if (e.key === 'ArrowRight') nc = (c + 1) % 9;
        onSelectCell(nr * 9 + nc);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isStudying,
    state.status,
    paused,
    selectedCell,
    onSelectCell,
    onInputDigit,
    onErase,
    onToggleNotesMode,
    onRequestHint,
    onUndo,
  ]);

  const progressPct = Math.round((filledCount / 81) * 100);
  const mistakesText =
    state.maxMistakes > 0 ? `${state.mistakes}/${state.maxMistakes}` : `${state.mistakes} (livre)`;

  return (
    <div className="w-full space-y-2.5">
      {/* Compact Match HUD Header */}
      <div className="w-full bg-[#14171d] border border-white/10 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-[#e5c482] whitespace-nowrap">{diffMeta.label}</span>
          <span aria-hidden="true" className="text-white/25">·</span>
          <span className="text-[#a8a49c] whitespace-nowrap">
            {state.mode === 'learning' ? 'Aprendizado' : 'Solo'}
          </span>
          <span aria-hidden="true" className="text-white/25 hidden sm:inline">·</span>
          <span className="font-mono-tabular text-[#d6d2c9] hidden sm:inline">
            {filledCount}/81 ({progressPct}%)
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0 font-mono-tabular">
          <div className="flex items-center gap-1 text-[#a8a49c]">
            <span className="hidden sm:inline font-sans">Erros:</span>
            <span
              className={
                state.maxMistakes > 0 && state.mistakes >= state.maxMistakes - 1
                  ? 'text-rose-400 font-semibold'
                  : 'text-[#f3f1ec]'
              }
            >
              {mistakesText}
            </span>
          </div>

          <button
            type="button"
            onClick={onTogglePause}
            disabled={state.status !== 'active' || isStudying}
            aria-label={paused ? 'Retomar jogo' : 'Pausar jogo'}
            className="min-h-[34px] px-2.5 rounded-lg bg-[#1d212a] border border-white/10 hover:bg-white/10 disabled:opacity-45 text-[#f3f1ec] flex items-center gap-1.5 cursor-pointer"
          >
            {paused ? <Play className="w-3.5 h-3.5 text-[#c89d54]" /> : <Pause className="w-3.5 h-3.5 text-[#c89d54]" />}
            <span>{formatSudokuTime(state.elapsedSec)}</span>
          </button>
        </div>
      </div>

      {/* Study Mode Banner */}
      {isStudying && (
        <div className="bg-[#1b2029] border border-[#c89d54]/40 rounded-xl px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
          <span className="text-[#e5c482] font-medium truncate">
            {studyMove
              ? `Revisão · Passo #${studyMove.stepNumber} — L${studyMove.row}C${studyMove.col}: ${studyMove.newValue} (${studyMove.technique})`
              : 'Revisão do Sudoku'}
          </span>
          <button
            type="button"
            onClick={onExitStudy}
            className="shrink-0 text-[#f3f1ec] hover:text-[#e5c482] underline cursor-pointer"
          >
            Voltar ao jogo
          </button>
        </div>
      )}

      {/* Main 9x9 Sudoku Grid */}
      <div className={`relative w-full aspect-square max-w-[540px] mx-auto p-1.5 sm:p-2 rounded-2xl border shadow-2xl ${palette.frameBg}`}>
        <div
          role="grid"
          aria-label={`Tabuleiro de Sudoku nível ${diffMeta.label}`}
          className="w-full h-full grid grid-cols-9 grid-rows-9 rounded-lg overflow-hidden border-2 border-[#c89d54]/55"
        >
          {Array.from({ length: 81 }, (_, idx) => {
            const row = Math.floor(idx / 9);
            const col = idx % 9;
            const boxParity = (Math.floor(row / 3) + Math.floor(col / 3)) % 2 === 1;
            const val = Number(board[idx] || '0');
            const isGiven = puzzle[idx] !== '0';
            const isSelected = focusedCell === idx;
            const isPeer = !isSelected && peerCells.has(idx);
            const isSameValue = !isSelected && selectedValue > 0 && val === selectedValue;
            const isConflict = !isGiven && val > 0 && (conflictCells.has(idx) || (state.mode === 'learning' && val !== Number(solution[idx])));
            const isHintTarget = activeHint?.cell === idx || state.lastHintCell === idx;
            const isHintRegion = !isHintTarget && hintHighlights.has(idx);
            const isWrongFromSolution = !isGiven && val > 0 && conflictCells.has(idx);
            const cellNotes = state.notes[String(idx)] || [];

            let bgClass = boxParity ? palette.cellAlt : palette.cellBase;
            if (isHintRegion) bgClass = 'bg-[#2a2719]';
            if (isPeer) bgClass = palette.cellPeer;
            if (isSameValue) bgClass = palette.cellSame;
            if (isHintTarget && !isSelected) bgClass = 'bg-[#352f18] ring-2 ring-inset ring-amber-400/80';
            if (isConflict) bgClass = 'bg-rose-950/65';
            if (isSelected) bgClass = palette.cellSelected;

            const borderRightClass =
              col === 8
                ? ''
                : (col + 1) % 3 === 0
                  ? `border-r-2 ${palette.gridStrong}`
                  : `border-r ${palette.gridHairline}`;
            const borderBottomClass =
              row === 8
                ? ''
                : (row + 1) % 3 === 0
                  ? `border-b-2 ${palette.gridStrong}`
                  : `border-b ${palette.gridHairline}`;

            const statusNote = isGiven
              ? 'fixo'
              : isConflict
                ? 'conflito'
                : val > 0
                  ? 'preenchido'
                  : 'vazio';

            return (
              <button
                key={idx}
                type="button"
                role="gridcell"
                aria-label={`Linha ${row + 1}, Coluna ${col + 1}, ${val > 0 ? val : 'vazia'} (${statusNote})`}
                aria-selected={isSelected}
                onClick={() => {
                  if (paused || state.status !== 'active') return;
                  onSelectCell(idx);
                }}
                className={`relative flex items-center justify-center transition-colors duration-100 select-none cursor-pointer focus-visible:outline-none focus-visible:z-10 ${bgClass} ${borderRightClass} ${borderBottomClass}`}
              >
                {val > 0 && !paused ? (
                  <span
                    className={`font-mono-tabular leading-none text-[clamp(1.1rem,4.6vw,1.85rem)] ${
                      isGiven
                        ? `font-bold ${palette.clueText}`
                        : isConflict || isWrongFromSolution
                          ? 'font-bold text-rose-300 underline decoration-rose-400 decoration-2 underline-offset-2'
                          : isHintTarget
                            ? 'font-semibold text-amber-200'
                            : `font-semibold ${palette.userText}`
                    }`}
                  >
                    {val}
                  </span>
                ) : !paused && cellNotes.length > 0 ? (
                  <div className="grid grid-cols-3 grid-rows-3 w-full h-full p-[1px] sm:p-0.5 pointer-events-none">
                    {DIGITS.map((d) => (
                      <span
                        key={d}
                        className={`flex items-center justify-center font-mono-tabular leading-none text-[clamp(0.45rem,1.65vw,0.68rem)] ${
                          selectedValue === d
                            ? 'text-[#f0cf8b] font-bold'
                            : 'text-[#9d9a92]'
                        }`}
                      >
                        {cellNotes.includes(d) ? d : ''}
                      </span>
                    ))}
                  </div>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Paused Curtain */}
        {paused && state.status === 'active' && (
          <div className="absolute inset-0 bg-[#0e1014]/94 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center gap-3 p-6 text-center z-20">
            <Pause className="w-8 h-8 text-[#c89d54]" />
            <div className="font-display text-2xl font-semibold text-[#f3f1ec]">
              Jogo pausado
            </div>
            <p className="text-xs text-[#a8a49c] max-w-xs">
              O cronômetro está parado. Retome quando estiver pronto para continuar raciocinando.
            </p>
            <button
              type="button"
              onClick={onTogglePause}
              className="mt-1 min-h-[44px] px-6 rounded-xl bg-[#c89d54] text-[#0e1014] text-sm font-semibold hover:bg-[#d8ae66] cursor-pointer flex items-center gap-2"
            >
              <Play className="w-4 h-4" />
              <span>Retomar Sudoku</span>
            </button>
          </div>
        )}

        {/* Completion / Failure Overlay */}
        {state.status !== 'active' && !isStudying && (
          <div className="absolute inset-0 bg-[#0e1014]/92 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center gap-3.5 p-6 text-center z-20">
            {state.status === 'completed' ? (
              <Trophy className="w-10 h-10 text-[#e5c482]" />
            ) : (
              <XCircle className="w-10 h-10 text-rose-400" />
            )}
            <div className="space-y-1">
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#f3f1ec]">
                {state.status === 'completed' ? 'Sudoku Concluído!' : 'Limite de Erros Atingido'}
              </h3>
              <p className="text-xs sm:text-sm text-[#c7c3ba]">
                Nível {diffMeta.label} · {formatSudokuTime(state.elapsedSec)} · {state.mistakes} erro(s) ·{' '}
                {state.hintsUsed} dica(s)
              </p>
            </div>

            <div className="w-full max-w-xs grid grid-cols-1 gap-2 pt-1">
              {state.status === 'completed' && nextDiff && (
                <button
                  type="button"
                  onClick={() => onStartNextDifficulty(nextDiff.id)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs sm:text-sm font-semibold hover:bg-[#d8ae66] cursor-pointer"
                >
                  Subir para {nextDiff.label}
                </button>
              )}
              <button
                type="button"
                onClick={onReplaySameDifficulty}
                className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer flex items-center justify-center gap-1.5 ${
                  state.status === 'completed' && nextDiff
                    ? 'bg-[#1a1e26] border border-white/15 text-[#f3f1ec] hover:bg-white/10'
                    : 'bg-[#c89d54] text-[#0e1014] hover:bg-[#d8ae66]'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
                <span>Novo Tabuleiro ({diffMeta.label})</span>
              </button>
              <button
                type="button"
                onClick={onOpenReview}
                className="min-h-[42px] px-4 rounded-xl bg-white/6 hover:bg-white/12 text-xs font-medium text-[#e5c482] cursor-pointer"
              >
                Revisar Jogadas
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Controls Toolbar */}
      <div className="w-full max-w-[540px] mx-auto grid grid-cols-6 gap-1.5">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo || paused || state.status !== 'active' || isStudying}
          className="min-h-[48px] px-1 rounded-xl bg-[#14171d] border border-white/10 hover:bg-white/8 disabled:opacity-35 text-[#f3f1ec] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors"
        >
          <Undo2 className="w-4 h-4 text-[#c89d54]" />
          <span className="text-[10px] font-medium">Desfazer</span>
        </button>

        <button
          type="button"
          onClick={onErase}
          disabled={selectedCell === null || paused || state.status !== 'active' || isStudying}
          className="min-h-[48px] px-1 rounded-xl bg-[#14171d] border border-white/10 hover:bg-white/8 disabled:opacity-35 text-[#f3f1ec] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors"
        >
          <Eraser className="w-4 h-4 text-[#c89d54]" />
          <span className="text-[10px] font-medium">Apagar</span>
        </button>

        <button
          type="button"
          onClick={onToggleNotesMode}
          disabled={paused || state.status !== 'active' || isStudying}
          aria-pressed={notesMode}
          className={`min-h-[48px] px-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
            notesMode
              ? 'bg-[#c89d54]/20 border-[#c89d54] text-[#f0cf8b]'
              : 'bg-[#14171d] border-white/10 hover:bg-white/8 text-[#f3f1ec]'
          }`}
        >
          <Pencil className="w-4 h-4" />
          <span className="text-[10px] font-medium">{notesMode ? 'Notas ON' : 'Notas'}</span>
        </button>

        <button
          type="button"
          onClick={onFillAutoNotes}
          disabled={paused || state.status !== 'active' || isStudying}
          className="min-h-[48px] px-1 rounded-xl bg-[#14171d] border border-white/10 hover:bg-white/8 disabled:opacity-35 text-[#f3f1ec] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors"
        >
          <Sparkles className="w-4 h-4 text-[#c89d54]" />
          <span className="text-[10px] font-medium whitespace-nowrap">Auto-notas</span>
        </button>

        <button
          type="button"
          onClick={onRequestHint}
          disabled={paused || state.status !== 'active' || isStudying}
          className="min-h-[48px] px-1 rounded-xl bg-[#14171d] border border-white/10 hover:bg-white/8 disabled:opacity-35 text-[#f3f1ec] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors"
        >
          <Lightbulb className="w-4 h-4 text-[#e5c482]" />
          <span className="text-[10px] font-medium">Dica</span>
        </button>

        <button
          type="button"
          onClick={onOpenNewGame}
          className="min-h-[48px] px-1 rounded-xl bg-[#14171d] border border-white/10 hover:bg-white/8 text-[#f3f1ec] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4 text-[#c89d54]" />
          <span className="text-[10px] font-medium">Novo</span>
        </button>
      </div>

      {/* 1-9 Touch Keypad */}
      <div className="w-full max-w-[540px] mx-auto grid grid-cols-9 gap-1 sm:gap-1.5">
        {DIGITS.map((d) => {
          const remaining = Math.max(0, 9 - (digitCounts[d] || 0));
          const isComplete = remaining === 0;
          const isActiveDigit = selectedValue === d;
          return (
            <button
              key={d}
              type="button"
              onClick={() => onInputDigit(d)}
              disabled={paused || state.status !== 'active' || isStudying}
              aria-label={`Inserir número ${d}, restam ${remaining}`}
              className={`min-h-[50px] sm:min-h-[54px] rounded-xl border flex flex-col items-center justify-center transition-colors cursor-pointer disabled:opacity-40 ${
                isActiveDigit
                  ? 'bg-[#c89d54]/22 border-[#c89d54] text-[#f0cf8b]'
                  : isComplete
                    ? 'bg-[#12151b] border-white/5 text-[#64615b]'
                    : 'bg-[#161a22] border-white/12 hover:bg-[#1f2430] text-[#f3f1ec]'
              }`}
            >
              <span className="font-mono-tabular text-lg sm:text-xl font-semibold leading-none">
                {d}
              </span>
              <span className="text-[10px] font-mono-tabular text-[#8f8c84] mt-0.5 flex items-center justify-center">
                {isComplete ? <Check className="w-3 h-3 text-emerald-400/70" /> : remaining}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
