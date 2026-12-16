import React, { useMemo, useState } from 'react';
import {
  Dices,
  GraduationCap,
  History,
  Lightbulb,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { BoardTheme } from '../types/chess';
import type {
  GamaoColor,
  GamaoGameState,
  GamaoMode,
  GamaoMove,
  GamaoRecommendation,
} from '../types/gamao';
import { getLegalSubMoves, getPipCount, otherGamaoColor } from '../services/gamaoEngine';

interface GamaoBoard2DProps {
  gameState: GamaoGameState;
  mode: GamaoMode;
  myColor: GamaoColor;
  myName: string;
  opponentName: string;
  theme: BoardTheme;
  isAiThinking: boolean;
  isOnlineWaiting: boolean;
  isStudying: boolean;
  showingHint: boolean;
  recommendation: GamaoRecommendation | null;
  canUndoTurn: boolean;
  canUndoSubMove: boolean;
  soundEnabled: boolean;
  onRollDice: () => void;
  onPlaySubMove: (move: GamaoMove) => void;
  onUndoSubMove: () => void;
  onPassBlockedTurn: () => void;
  onUndoTurn: () => void;
  onToggleHint: () => void;
  onNewGame: () => void;
  onOpenHistory: () => void;
  onOpenLessons: () => void;
  onToggleSound: () => void;
  onRematch: () => void;
}

const DIE_PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const DieFace: React.FC<{ value: number; used?: boolean }> = ({ value, used }) => {
  const pips = DIE_PIPS[value] || [];
  return (
    <div
      className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg grid grid-cols-3 grid-rows-3 p-1.5 gap-0.5 shadow-md border transition-opacity ${
        used
          ? 'bg-[#c9c2b2]/45 border-white/15 opacity-40'
          : 'bg-[#f6f1e4] border-[#c89d54]/60'
      }`}
    >
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={`w-1.5 h-1.5 rounded-full self-center justify-self-center ${
            pips.includes(idx) ? 'bg-[#17191f]' : 'bg-transparent'
          }`}
        />
      ))}
    </div>
  );
};

export const GamaoBoard2D: React.FC<GamaoBoard2DProps> = ({
  gameState,
  mode,
  myColor,
  myName,
  opponentName,
  theme,
  isAiThinking,
  isOnlineWaiting,
  isStudying,
  showingHint,
  recommendation,
  canUndoTurn,
  canUndoSubMove,
  soundEnabled,
  onRollDice,
  onPlaySubMove,
  onUndoSubMove,
  onPassBlockedTurn,
  onUndoTurn,
  onToggleHint,
  onNewGame,
  onOpenHistory,
  onOpenLessons,
  onToggleSound,
  onRematch,
}) => {
  const [selectedFrom, setSelectedFrom] = useState<number | 'bar' | null>(null);

  const bottomColor: GamaoColor =
    mode === 'local' && !isStudying ? gameState.turn : myColor;
  const topColor: GamaoColor = otherGamaoColor(bottomColor);

  const canHumanAct =
    !isStudying &&
    !gameState.winner &&
    !isAiThinking &&
    !(mode === 'online' && isOnlineWaiting) &&
    (mode === 'local' || gameState.turn === myColor);

  const legalSubMoves = useMemo(() => {
    if (!canHumanAct || !gameState.dice || gameState.remainingDice.length === 0) return [];
    return getLegalSubMoves(gameState);
  }, [canHumanAct, gameState]);

  const effectiveSelectedFrom: number | 'bar' | null = useMemo(() => {
    if (!canHumanAct || !gameState.dice || legalSubMoves.length === 0) return null;
    if (gameState.bar[gameState.turn] > 0) return 'bar';
    if (
      selectedFrom !== null &&
      legalSubMoves.some((m) => m.from === selectedFrom)
    ) {
      return selectedFrom;
    }
    return null;
  }, [canHumanAct, gameState, legalSubMoves, selectedFrom]);

  const targetsFromSelected = useMemo(() => {
    if (effectiveSelectedFrom === null) return new Map<number | 'off', GamaoMove>();
    const map = new Map<number | 'off', GamaoMove>();
    for (const m of legalSubMoves) {
      if (m.from === effectiveSelectedFrom) {
        // Keep smallest die if multiple dice land on same target
        const prev = map.get(m.to);
        if (!prev || m.die < prev.die) {
          map.set(m.to, m);
        }
      }
    }
    return map;
  }, [effectiveSelectedFrom, legalSubMoves]);

  const movableOrigins = useMemo(() => {
    const s = new Set<number | 'bar'>();
    for (const m of legalSubMoves) s.add(m.from);
    return s;
  }, [legalSubMoves]);

  const suggestedMove: GamaoMove | null =
    showingHint && recommendation && recommendation.moves.length > 0
      ? recommendation.moves[0]
      : null;

  // Quadrants layout based on bottomColor
  // Standard (bottomColor === 'w'):
  // Top Left: 12..17 (Pts 13..18), Top Right: 18..23 (Pts 19..24)
  // Bottom Left: 11..6 (Pts 12..7), Bottom Right: 5..0 (Pts 6..1)
  const topLeftIndices =
    bottomColor === 'w' ? [12, 13, 14, 15, 16, 17] : [11, 10, 9, 8, 7, 6];
  const topRightIndices =
    bottomColor === 'w' ? [18, 19, 20, 21, 22, 23] : [5, 4, 3, 2, 1, 0];
  const bottomLeftIndices =
    bottomColor === 'w' ? [11, 10, 9, 8, 7, 6] : [12, 13, 14, 15, 16, 17];
  const bottomRightIndices =
    bottomColor === 'w' ? [5, 4, 3, 2, 1, 0] : [18, 19, 20, 21, 22, 23];

  const pipBottom = getPipCount(gameState, bottomColor);
  const pipTop = getPipCount(gameState, topColor);

  const themePalette =
    theme === 'marble'
      ? {
          frame: 'bg-[#1c222d] border-[#9fb0c9]/30',
          felt: 'bg-[#161c26]',
          triLight: '#cbd3df',
          triDark: '#4d5d73',
        }
      : theme === 'gold'
        ? {
            frame: 'bg-[#1e1810] border-[#d6ad5c]/40',
            felt: 'bg-[#17130d]',
            triLight: '#e3d0a8',
            triDark: '#735326',
          }
        : {
            frame: 'bg-[#2a1a12] border-[#c89d54]/35',
            felt: 'bg-[#122d21]',
            triLight: '#decbb0',
            triDark: '#873d2b',
          };

  const handlePointTap = (pointIdx: number) => {
    if (!canHumanAct || !gameState.dice) return;

    const targetMove = targetsFromSelected.get(pointIdx);
    if (targetMove) {
      onPlaySubMove(targetMove);
      setSelectedFrom(null);
      return;
    }

    if (gameState.bar[gameState.turn] > 0) return;

    if (movableOrigins.has(pointIdx)) {
      setSelectedFrom((prev) => (prev === pointIdx ? null : pointIdx));
    } else {
      setSelectedFrom(null);
    }
  };

  const renderCheckerDisc = (
    color: GamaoColor,
    key: number,
    isTopOfStack: boolean,
    isSelectedOrigin: boolean,
    totalCount: number
  ) => (
    <div
      key={key}
      className={`w-[78%] aspect-square max-w-[30px] rounded-full border shadow-md flex items-center justify-center transition-transform ${
        color === 'w'
          ? 'bg-gradient-to-br from-[#faf6ec] via-[#e9dec8] to-[#cbb998] border-[#61523f] text-[#221d16]'
          : 'bg-gradient-to-br from-[#343947] via-[#1c2029] to-[#0f1116] border-[#9aa2b4]/55 text-[#f3f1ec]'
      } ${isTopOfStack && isSelectedOrigin ? 'ring-2 ring-[#e5c482] scale-105' : ''}`}
    >
      {isTopOfStack && totalCount > 5 && (
        <span className="text-[9px] font-mono-tabular font-bold leading-none">
          {totalCount}
        </span>
      )}
    </div>
  );

  const renderPointColumn = (pointIdx: number, isTopRow: boolean) => {
    const val = gameState.points[pointIdx];
    const count = Math.abs(val);
    const checkerColor: GamaoColor | null = val > 0 ? 'w' : val < 0 ? 'b' : null;
    const isEven = pointIdx % 2 === 0;
    const triFill = isEven ? themePalette.triLight : themePalette.triDark;

    const isSelected = effectiveSelectedFrom === pointIdx;
    const legalTargetMove = targetsFromSelected.get(pointIdx);
    const isMovableOrigin =
      effectiveSelectedFrom === null && movableOrigins.has(pointIdx);
    const isHintOrigin = suggestedMove?.from === pointIdx;
    const isHintTarget = suggestedMove?.to === pointIdx;

    const visibleCount = Math.min(count, 5);
    const checkers = Array.from({ length: visibleCount }, (_, i) => i);

    return (
      <button
        key={pointIdx}
        type="button"
        onClick={() => handlePointTap(pointIdx)}
        aria-label={`Casa ${pointIdx + 1}`}
        className={`relative flex-1 h-full flex ${
          isTopRow ? 'flex-col justify-start pt-1' : 'flex-col-reverse justify-start pb-1'
        } items-center cursor-pointer focus-visible:outline-none ${
          legalTargetMove
            ? legalTargetMove.isHit
              ? 'bg-amber-400/20 ring-1 ring-inset ring-amber-400/70'
              : 'bg-emerald-400/18 ring-1 ring-inset ring-emerald-400/60'
            : isSelected
              ? 'bg-[#c89d54]/20 ring-1 ring-inset ring-[#c89d54]'
              : isHintOrigin
                ? 'ring-1 ring-inset ring-amber-300/80'
                : isHintTarget
                  ? 'ring-1 ring-inset ring-emerald-300/80'
                  : ''
        }`}
      >
        {/* SVG Triangle Spike */}
        <svg
          viewBox="0 0 100 220"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none opacity-90"
        >
          {isTopRow ? (
            <polygon points="6,0 94,0 50,200" fill={triFill} />
          ) : (
            <polygon points="6,220 94,220 50,20" fill={triFill} />
          )}
        </svg>

        {/* Point Number */}
        <span
          className={`relative z-10 text-[9px] font-mono-tabular leading-none px-0.5 rounded ${
            isTopRow ? 'mb-0.5' : 'mt-0.5'
          } text-[#d6d2c9]/75 bg-black/35`}
        >
          {pointIdx + 1}
        </span>

        {/* Checkers Stack */}
        {checkerColor && (
          <div
            className={`relative z-10 w-full flex ${
              isTopRow ? 'flex-col' : 'flex-col-reverse'
            } items-center -space-y-1.5 sm:-space-y-1`}
          >
            {checkers.map((cIdx) =>
              renderCheckerDisc(
                checkerColor,
                cIdx,
                cIdx === visibleCount - 1,
                isSelected || (isMovableOrigin && cIdx === visibleCount - 1),
                count
              )
            )}
          </div>
        )}

        {/* Legal Destination Dot */}
        {legalTargetMove && (
          <span
            aria-hidden="true"
            className={`relative z-20 mt-auto mb-auto w-3 h-3 rounded-full shadow ${
              legalTargetMove.isHit
                ? 'bg-amber-400 ring-2 ring-amber-200'
                : 'bg-emerald-400 ring-2 ring-emerald-200'
            }`}
          />
        )}
      </button>
    );
  };

  // Used dice tracking (so rendered dice dim accurately as remainingDice shrinks)
  const diceRenderStatus = useMemo(() => {
    if (!gameState.dice) return [];
    const diceList =
      gameState.dice[0] === gameState.dice[1]
        ? [gameState.dice[0], gameState.dice[0], gameState.dice[0], gameState.dice[0]]
        : [gameState.dice[0], gameState.dice[1]];
    const pool = [...gameState.remainingDice];
    return diceList.map((d) => {
      const idx = pool.indexOf(d);
      if (idx !== -1) {
        pool.splice(idx, 1);
        return { value: d, used: false };
      }
      return { value: d, used: true };
    });
  }, [gameState.dice, gameState.remainingDice]);

  const bearOffTargetMove = targetsFromSelected.get('off');
  const needsRoll = canHumanAct && !gameState.dice && !gameState.winner;
  const isBlockedTurn =
    canHumanAct &&
    Boolean(gameState.dice) &&
    gameState.remainingDice.length > 0 &&
    legalSubMoves.length === 0;

  const bottomLabel =
    mode === 'local'
      ? bottomColor === 'w'
        ? 'Brancas (Vez)'
        : 'Pretas (Vez)'
      : myName;
  const topLabel =
    mode === 'local'
      ? topColor === 'w'
        ? 'Brancas'
        : 'Pretas'
      : opponentName;

  return (
    <div className="w-full flex flex-col items-center">
      {/* Main Backgammon Frame */}
      <div
        className={`w-full rounded-2xl border shadow-2xl p-2.5 sm:p-3.5 space-y-2.5 ${themePalette.frame}`}
      >
        {/* Top Opponent Bar + Pip Count */}
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-3.5 h-3.5 rounded-full shrink-0 border ${
                topColor === 'w'
                  ? 'bg-[#f4efe4] border-[#61523f]'
                  : 'bg-[#191d26] border-[#9aa2b4]/60'
              }`}
            />
            <span className="text-xs font-semibold text-[#f3f1ec] truncate">
              {topLabel}
            </span>
            {gameState.turn === topColor && !gameState.winner && (
              <span className="text-[10px] font-medium text-[#e5c482]">· Jogando</span>
            )}
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono-tabular text-[#d6d2c9] shrink-0">
            <span>
              Pip: <strong className="text-[#f3f1ec]">{pipTop}</strong>
            </span>
            <span>
              Fora: <strong className="text-[#e5c482]">{gameState.off[topColor]}/15</strong>
            </span>
          </div>
        </div>

        {/* Wooden Inner Board + Right Bear-off Tray */}
        <div className="flex items-stretch gap-1.5 sm:gap-2">
          {/* 24-point Board with Center Bar */}
          <div
            className={`flex-1 rounded-xl border border-black/45 overflow-hidden flex flex-col ${themePalette.felt} shadow-inner`}
          >
            {/* Top Half (12 points split by Bar) */}
            <div className="h-[132px] sm:h-[168px] flex items-stretch">
              <div className="flex-1 flex items-stretch border-r border-black/45">
                {topLeftIndices.map((idx) => renderPointColumn(idx, true))}
              </div>
              {/* Center Bar Top */}
              <button
                type="button"
                onClick={() => {
                  if (canHumanAct && gameState.bar[gameState.turn] > 0) {
                    setSelectedFrom('bar');
                  }
                }}
                aria-label="Barra central superior"
                className="w-7 sm:w-9 bg-[#17120e] border-x border-[#c89d54]/20 flex flex-col items-center justify-center gap-1 py-1.5 cursor-pointer"
              >
                {gameState.bar[topColor] > 0 && (
                  <div
                    className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full border text-[10px] font-mono-tabular font-bold flex items-center justify-center ${
                      topColor === 'w'
                        ? 'bg-[#f4efe4] border-[#61523f] text-[#221d16]'
                        : 'bg-[#1c2029] border-[#9aa2b4]/60 text-[#f3f1ec]'
                    }`}
                  >
                    {gameState.bar[topColor]}
                  </div>
                )}
              </button>
              <div className="flex-1 flex items-stretch border-l border-black/45">
                {topRightIndices.map((idx) => renderPointColumn(idx, true))}
              </div>
            </div>

            {/* Middle Action & Dice Ribbon */}
            <div className="min-h-[46px] px-2.5 py-1.5 bg-black/35 border-y border-white/10 flex items-center justify-between gap-2">
              <div className="text-[11px] text-[#c7c3ba] font-mono-tabular truncate">
                Turno #{gameState.turnNumber}
                {gameState.turnMoves.length > 0 && (
                  <span className="text-[#e5c482]">
                    {' '}
                    · {gameState.turnMoves.length} dado(s)
                  </span>
                )}
              </div>

              {/* Center Dice / Roll Button */}
              <div className="flex items-center gap-2 shrink-0">
                {gameState.dice ? (
                  <div className="flex items-center gap-1.5">
                    {diceRenderStatus.map((d, i) => (
                      <DieFace key={i} value={d.value} used={d.used} />
                    ))}
                  </div>
                ) : (
                  <span className="text-[11px] text-[#9d9a92]">
                    {isAiThinking
                      ? 'IA rolando dados...'
                      : isOnlineWaiting
                        ? 'Aguardando amigo...'
                        : needsRoll
                          ? 'Toque para rolar'
                          : 'Aguardando dados'}
                  </span>
                )}
              </div>

              {/* Primary Turn Action */}
              <div className="shrink-0">
                {needsRoll && (
                  <button
                    type="button"
                    onClick={onRollDice}
                    className="min-h-[36px] px-3 rounded-lg bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] flex items-center gap-1.5 cursor-pointer shadow"
                  >
                    <Dices className="w-3.5 h-3.5" />
                    <span>Rolar</span>
                  </button>
                )}
                {isBlockedTurn && (
                  <button
                    type="button"
                    onClick={onPassBlockedTurn}
                    className="min-h-[36px] px-3 rounded-lg bg-amber-500 text-[#0e1014] text-xs font-semibold hover:bg-amber-400 cursor-pointer"
                  >
                    Sem lance · Passar
                  </button>
                )}
                {canUndoSubMove && !isBlockedTurn && !needsRoll && (
                  <button
                    type="button"
                    onClick={onUndoSubMove}
                    className="min-h-[36px] px-2.5 rounded-lg bg-white/10 hover:bg-white/18 text-xs text-[#f3f1ec] flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Desfazer dado</span>
                  </button>
                )}
              </div>
            </div>

            {/* Bottom Half (12 points split by Bar) */}
            <div className="h-[132px] sm:h-[168px] flex items-stretch">
              <div className="flex-1 flex items-stretch border-r border-black/45">
                {bottomLeftIndices.map((idx) => renderPointColumn(idx, false))}
              </div>
              {/* Center Bar Bottom */}
              <button
                type="button"
                onClick={() => {
                  if (canHumanAct && gameState.bar[gameState.turn] > 0) {
                    setSelectedFrom('bar');
                  }
                }}
                aria-label="Barra central inferior"
                className={`w-7 sm:w-9 bg-[#17120e] border-x border-[#c89d54]/20 flex flex-col items-center justify-center gap-1 py-1.5 cursor-pointer ${
                  effectiveSelectedFrom === 'bar' ? 'ring-2 ring-inset ring-[#e5c482]' : ''
                }`}
              >
                {gameState.bar[bottomColor] > 0 && (
                  <div
                    className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full border text-[10px] font-mono-tabular font-bold flex items-center justify-center ${
                      bottomColor === 'w'
                        ? 'bg-[#f4efe4] border-[#61523f] text-[#221d16]'
                        : 'bg-[#1c2029] border-[#9aa2b4]/60 text-[#f3f1ec]'
                    }`}
                  >
                    {gameState.bar[bottomColor]}
                  </div>
                )}
              </button>
              <div className="flex-1 flex items-stretch border-l border-black/45">
                {bottomRightIndices.map((idx) => renderPointColumn(idx, false))}
              </div>
            </div>
          </div>

          {/* Right Bear-Off Tray */}
          <div className="w-10 sm:w-12 rounded-xl bg-[#15120e] border border-white/10 flex flex-col justify-between p-1.5 shrink-0">
            {/* Top player borne off */}
            <div className="flex-1 flex flex-col items-center justify-start gap-0.5 border-b border-white/10 pb-1">
              <span className="text-[9px] text-[#9d9a92]">Fora</span>
              <span className="text-xs font-mono-tabular font-semibold text-[#f3f1ec]">
                {gameState.off[topColor]}
              </span>
              <div className="w-full flex flex-col gap-0.5 mt-1">
                {Array.from({ length: Math.min(8, gameState.off[topColor]) }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-1.5 w-full rounded-sm ${
                      topColor === 'w' ? 'bg-[#e9dec8]' : 'bg-[#343947]'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Bottom player borne off (also clickable bear-off target!) */}
            <button
              type="button"
              disabled={!bearOffTargetMove}
              onClick={() => {
                if (bearOffTargetMove) {
                  onPlaySubMove(bearOffTargetMove);
                  setSelectedFrom(null);
                }
              }}
              aria-label="Retirar pedra do tabuleiro"
              className={`flex-1 flex flex-col items-center justify-end gap-0.5 pt-1 rounded-lg transition-colors ${
                bearOffTargetMove
                  ? 'bg-emerald-500/25 ring-2 ring-emerald-400 cursor-pointer'
                  : 'cursor-default'
              }`}
            >
              <div className="w-full flex flex-col-reverse gap-0.5 mb-1">
                {Array.from({ length: Math.min(8, gameState.off[bottomColor]) }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-1.5 w-full rounded-sm ${
                      bottomColor === 'w' ? 'bg-[#e9dec8]' : 'bg-[#343947]'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-mono-tabular font-semibold text-[#e5c482]">
                {gameState.off[bottomColor]}
              </span>
              <span className="text-[9px] text-[#9d9a92]">
                {bearOffTargetMove ? 'Sair!' : 'Fora'}
              </span>
            </button>
          </div>
        </div>

        {/* Bottom Player Bar + Pip Count */}
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-3.5 h-3.5 rounded-full shrink-0 border ${
                bottomColor === 'w'
                  ? 'bg-[#f4efe4] border-[#61523f]'
                  : 'bg-[#191d26] border-[#9aa2b4]/60'
              }`}
            />
            <span className="text-xs font-semibold text-[#f3f1ec] truncate">
              {bottomLabel}
            </span>
            {gameState.turn === bottomColor && !gameState.winner && (
              <span className="text-[10px] font-medium text-emerald-300">· Sua vez</span>
            )}
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono-tabular text-[#d6d2c9] shrink-0">
            <span>
              Pip: <strong className="text-[#f3f1ec]">{pipBottom}</strong>
            </span>
            <span>
              Fora: <strong className="text-[#e5c482]">{gameState.off[bottomColor]}/15</strong>
            </span>
          </div>
        </div>

        {/* Game Over Banner */}
        {gameState.winner && !isStudying && (
          <div className="p-3 rounded-xl bg-black/45 border border-[#c89d54]/45 flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <div className="text-center sm:text-left">
              <div className="text-sm font-semibold text-[#f3f1ec]">
                {gameState.winner === myColor
                  ? 'Você venceu o Gamão!'
                  : `${opponentName} venceu!`}
              </div>
              <div className="text-xs text-[#e5c482]">{gameState.resultReason}</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRematch}
                className="min-h-[42px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] cursor-pointer"
              >
                Jogar Novamente
              </button>
              <button
                type="button"
                onClick={onOpenHistory}
                className="min-h-[42px] px-3.5 rounded-xl bg-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/15 cursor-pointer"
              >
                Estudar
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Desktop Action Dock */}
      <div className="hidden lg:flex w-full mt-3 px-4 py-2.5 rounded-2xl bg-[#14171d] border border-white/10 items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenLessons}
            className="min-h-[40px] px-3 rounded-xl bg-[#1d212a] hover:bg-white/12 text-xs font-medium text-[#f3f1ec] flex items-center gap-1.5 cursor-pointer"
          >
            <GraduationCap className="w-4 h-4 text-[#c89d54]" />
            <span>Passos</span>
          </button>
          <button
            type="button"
            disabled={!canUndoTurn}
            onClick={onUndoTurn}
            className="min-h-[40px] px-3 rounded-xl bg-[#1d212a] hover:bg-white/12 disabled:opacity-35 text-xs font-medium text-[#f3f1ec] flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Desfazer</span>
          </button>
          <button
            type="button"
            onClick={onToggleHint}
            className={`min-h-[40px] px-3 rounded-xl border text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
              showingHint
                ? 'bg-[#c89d54] text-[#0e1014] border-[#c89d54] font-semibold'
                : 'bg-[#1d212a] border-white/10 text-[#f3f1ec] hover:bg-white/12'
            }`}
          >
            <Lightbulb className="w-4 h-4" />
            <span>Dica</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#1d212a] hover:bg-white/12 text-[#f3f1ec] flex items-center justify-center cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-[#8f8c84]" />}
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            className="min-h-[40px] px-3 rounded-xl bg-[#1d212a] hover:bg-white/12 text-xs font-medium text-[#f3f1ec] flex items-center gap-1.5 cursor-pointer"
          >
            <History className="w-4 h-4" />
            <span>Nuvem</span>
          </button>
          <button
            type="button"
            onClick={onNewGame}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nova</span>
          </button>
        </div>
      </div>

      {/* Mobile Fixed Thumb-Zone Bottom Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 pb-safe bg-[#0e1014]/95 border-t border-white/10 px-2 py-1.5">
        <div className="max-w-md mx-auto grid grid-cols-5 gap-1">
          <button
            type="button"
            onClick={onNewGame}
            className="min-h-[46px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] text-[#f3f1ec] active:bg-white/10 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#c89d54]" />
            <span>Nova</span>
          </button>
          <button
            type="button"
            onClick={onOpenLessons}
            className="min-h-[46px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] text-[#f3f1ec] active:bg-white/10 cursor-pointer"
          >
            <GraduationCap className="w-4 h-4 text-[#c89d54]" />
            <span>Passos</span>
          </button>
          <button
            type="button"
            disabled={!canUndoTurn}
            onClick={onUndoTurn}
            className="min-h-[46px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] text-[#f3f1ec] disabled:opacity-35 active:bg-white/10 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Desfazer</span>
          </button>
          <button
            type="button"
            onClick={onToggleHint}
            className={`min-h-[46px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] cursor-pointer ${
              showingHint ? 'text-[#e5c482] font-semibold' : 'text-[#f3f1ec]'
            }`}
          >
            <Lightbulb className="w-4 h-4" />
            <span>Dica</span>
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            className="min-h-[46px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] text-[#f3f1ec] active:bg-white/10 cursor-pointer"
          >
            <History className="w-4 h-4" />
            <span>Nuvem</span>
          </button>
        </div>
      </div>
    </div>
  );
};
