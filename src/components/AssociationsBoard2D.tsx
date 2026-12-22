import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Crown,
  Layers,
  Lightbulb,
  Pause,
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
  ASSOCIATIONS_DIFFICULTIES,
  type AssociationsAccent,
  type AssociationsAnalyzedMove,
  type AssociationsCard,
  type AssociationsDestination,
  type AssociationsDifficulty,
  type AssociationsGameState,
  type AssociationsHint,
  type AssociationsSelection,
} from '../types/associations';
import {
  canDropOnDestination,
  formatAssociationsTime,
  getAssociationsDifficultyMeta,
  getMovableGroupFromColumn,
  getSelectedCards,
} from '../services/associationsEngine';

interface AssociationsBoard2DProps {
  state: AssociationsGameState;
  selection: AssociationsSelection | null;
  onSelect: (sel: AssociationsSelection | null) => void;
  onDropOnDestination: (dest: AssociationsDestination) => void;
  onDoubleClickCard: (sel: AssociationsSelection) => void;
  onDrawStock: () => void;
  onUndo: () => void;
  canUndo: boolean;
  onRequestHint: () => void;
  onQuickAutoMove: () => void;
  activeHint: AssociationsHint | null;
  shakeKey: number;
  paused: boolean;
  onTogglePause: () => void;
  theme: BoardTheme;
  isStudying: boolean;
  studyMove: AssociationsAnalyzedMove | null;
  onOpenNewGame: () => void;
  onOpenReview: () => void;
  onReplaySame: () => void;
  onStartNextDifficulty: (difficulty: AssociationsDifficulty) => void;
  onSwitchToLearning: () => void;
  onExitStudy: () => void;
}

const ACCENT_MAP: Record<
  AssociationsAccent,
  {
    badgeText: string;
    border: string;
    softBg: string;
    dot: string;
  }
> = {
  amber: {
    badgeText: 'text-amber-800',
    border: 'border-amber-500/70',
    softBg: 'bg-amber-500/15',
    dot: 'bg-amber-400',
  },
  emerald: {
    badgeText: 'text-emerald-800',
    border: 'border-emerald-500/70',
    softBg: 'bg-emerald-500/15',
    dot: 'bg-emerald-400',
  },
  sky: {
    badgeText: 'text-sky-800',
    border: 'border-sky-500/70',
    softBg: 'bg-sky-500/15',
    dot: 'bg-sky-400',
  },
  rose: {
    badgeText: 'text-rose-800',
    border: 'border-rose-500/70',
    softBg: 'bg-rose-500/15',
    dot: 'bg-rose-400',
  },
  violet: {
    badgeText: 'text-violet-800',
    border: 'border-violet-500/70',
    softBg: 'bg-violet-500/15',
    dot: 'bg-violet-400',
  },
  teal: {
    badgeText: 'text-teal-800',
    border: 'border-teal-500/70',
    softBg: 'bg-teal-500/15',
    dot: 'bg-teal-400',
  },
  orange: {
    badgeText: 'text-orange-800',
    border: 'border-orange-500/70',
    softBg: 'bg-orange-500/15',
    dot: 'bg-orange-400',
  },
  indigo: {
    badgeText: 'text-indigo-800',
    border: 'border-indigo-500/70',
    softBg: 'bg-indigo-500/15',
    dot: 'bg-indigo-400',
  },
};

export const AssociationsBoard2D: React.FC<AssociationsBoard2DProps> = ({
  state,
  selection,
  onSelect,
  onDropOnDestination,
  onDoubleClickCard,
  onDrawStock,
  onUndo,
  canUndo,
  onRequestHint,
  onQuickAutoMove,
  activeHint,
  shakeKey,
  paused,
  onTogglePause,
  theme,
  isStudying,
  studyMove,
  onOpenNewGame,
  onOpenReview,
  onReplaySame,
  onStartNextDifficulty,
  onSwitchToLearning,
  onExitStudy,
}) => {
  const diffMeta = getAssociationsDifficultyMeta(state.difficulty);
  const diffIdx = ASSOCIATIONS_DIFFICULTIES.findIndex(
    (d) => d.id === state.difficulty
  );
  const nextDiff =
    diffIdx >= 0 && diffIdx < ASSOCIATIONS_DIFFICULTIES.length - 1
      ? ASSOCIATIONS_DIFFICULTIES[diffIdx + 1]
      : null;

  const selectedCards = useMemo(
    () => getSelectedCards(state, selection),
    [state, selection]
  );

  const surface = useMemo(() => {
    if (theme === 'marble') {
      return {
        tableBg: 'bg-[#171c24] border-slate-400/20',
        slotBg: 'bg-[#10141c]/80 border-slate-400/20',
        cardBack:
          'bg-gradient-to-br from-[#2b3446] via-[#1f2634] to-[#161b26] border-slate-400/30',
      };
    }
    if (theme === 'gold') {
      return {
        tableBg: 'bg-[#1f1912] border-[#c89d54]/30',
        slotBg: 'bg-[#130f0a]/80 border-[#c89d54]/25',
        cardBack:
          'bg-gradient-to-br from-[#4d381d] via-[#342614] to-[#20170c] border-[#c89d54]/45',
      };
    }
    return {
      tableBg: 'bg-[#12261e] border-[#c89d54]/25',
      slotBg: 'bg-[#0b1914]/80 border-white/15',
      cardBack:
        'bg-gradient-to-br from-[#2f2318] via-[#211912] to-[#16100b] border-[#c89d54]/40',
    };
  }, [theme]);

  const completedCategories = useMemo(
    () =>
      state.completedCategoryIds
        .map((id) => state.categories.find((c) => c.id === id))
        .filter(Boolean) as AssociationsGameState['categories'],
    [state.completedCategoryIds, state.categories]
  );

  const colCount = state.tableau.length;
  const wasteTop = state.waste[state.waste.length - 1] || null;

  const isSourceSelected = (source: 'waste' | 'tableau', colIndex?: number, cardIndex?: number) => {
    if (!selection) return false;
    if (selection.source !== source) return false;
    if (source === 'waste') return true;
    return (
      selection.colIndex === colIndex &&
      selection.cardIndex !== undefined &&
      cardIndex !== undefined &&
      cardIndex >= selection.cardIndex
    );
  };

  const isHintSource = (source: 'stock' | 'waste' | 'tableau', colIndex?: number, cardIndex?: number) => {
    if (!activeHint || activeHint.source !== source) return false;
    if (source === 'stock' || source === 'waste') return true;
    return (
      activeHint.sourceCol === colIndex &&
      activeHint.sourceCardIndex !== undefined &&
      cardIndex !== undefined &&
      cardIndex >= activeHint.sourceCardIndex
    );
  };

  const isHintTarget = (target: 'foundation' | 'tableau', index: number) => {
    return (
      Boolean(activeHint) &&
      activeHint?.target === target &&
      activeHint?.targetIndex === index
    );
  };

  const isLegalDest = (dest: AssociationsDestination) => {
    if (!selectedCards || selectedCards.length === 0) return false;
    if (
      selection?.source === 'tableau' &&
      dest.target === 'tableau' &&
      selection.colIndex === dest.index
    ) {
      return false;
    }
    return canDropOnDestination(state, selectedCards, dest).ok;
  };

  const handleCardClick = (
    sel: AssociationsSelection,
    card: AssociationsCard,
    isTop: boolean
  ) => {
    if (paused || isStudying || state.status !== 'active' || !card.faceUp) return;

    // If something else is already selected and this card is the top of a different column, attempt drop!
    if (
      selection &&
      sel.source === 'tableau' &&
      isTop &&
      (selection.source !== 'tableau' || selection.colIndex !== sel.colIndex)
    ) {
      if (sel.colIndex !== undefined) {
        onDropOnDestination({ target: 'tableau', index: sel.colIndex });
        return;
      }
    }

    // Clicking the currently selected card/group deselects it
    if (
      selection &&
      selection.source === sel.source &&
      selection.colIndex === sel.colIndex &&
      selection.cardIndex === sel.cardIndex
    ) {
      onSelect(null);
      return;
    }

    // Ensure the clicked slice is a valid movable same-category group
    if (sel.source === 'tableau' && sel.colIndex !== undefined && sel.cardIndex !== undefined) {
      const group = getMovableGroupFromColumn(state.tableau[sel.colIndex], sel.cardIndex);
      if (!group) return;
    }

    onSelect(sel);
  };

  const renderCardFace = (
    card: AssociationsCard,
    opts: {
      selected: boolean;
      hinted: boolean;
      compact?: boolean;
      isTop: boolean;
      groupCount?: number;
    }
  ) => {
    const isCat = card.kind === 'category';
    const accent = ACCENT_MAP[card.accent] || ACCENT_MAP.amber;
    const baseClasses = opts.compact ? 'px-2 py-1.5 min-h-[54px]' : 'px-2 sm:px-2.5 py-2 min-h-[68px] sm:min-h-[78px]';

    if (isCat) {
      return (
        <div
          className={`w-full rounded-xl border transition-all duration-150 flex flex-col justify-between ${baseClasses} bg-[#1c2029] text-[#f3f1ec] shadow-lg ${
            opts.selected
              ? 'border-[#e5c482] ring-2 ring-[#e5c482] -translate-y-1 shadow-xl'
              : opts.hinted
                ? 'border-amber-400 ring-2 ring-amber-400/85'
                : `${accent.border} hover:border-[#e5c482]/80`
          }`}
        >
          <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[10px] font-medium text-[#e5c482]">
            <span className="inline-flex items-center gap-1 truncate">
              <Crown className="w-3 h-3 shrink-0" />
              <span>Categoria</span>
            </span>
            {opts.groupCount && opts.groupCount > 1 && (
              <span className="font-mono-tabular text-[#f3f1ec]">{opts.groupCount}×</span>
            )}
          </div>
          <div className="text-[11px] sm:text-[13px] font-display font-semibold leading-tight tracking-wide break-words text-left mt-1">
            {card.label}
          </div>
        </div>
      );
    }

    return (
      <div
        className={`w-full rounded-xl border transition-all duration-150 flex flex-col justify-between ${baseClasses} bg-[#f5f0e6] text-[#17191f] shadow-md ${
          opts.selected
            ? 'border-[#c89d54] ring-2 ring-[#e5c482] -translate-y-1 shadow-xl'
            : opts.hinted
              ? 'border-amber-500 ring-2 ring-amber-400'
              : 'border-[#d6ccb8] hover:border-[#c89d54]'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span
            aria-hidden="true"
            className={`w-1.5 h-1.5 rounded-full ${opts.isTop ? accent.dot : 'bg-stone-300'}`}
          />
          {opts.groupCount && opts.groupCount > 1 && (
            <span className="text-[10px] font-mono-tabular font-semibold text-stone-600">
              +{opts.groupCount - 1}
            </span>
          )}
        </div>
        <div
          className={`text-[11px] sm:text-[13px] font-semibold leading-tight break-words text-left mt-1 ${
            state.mode === 'learning' ? accent.badgeText : 'text-[#1c1f26]'
          }`}
        >
          {card.label}
        </div>
      </div>
    );
  };

  const renderCardBack = (compact?: boolean) => (
    <div
      className={`w-full rounded-xl border ${surface.cardBack} shadow-sm flex items-center justify-center ${
        compact ? 'min-h-[24px] py-1' : 'min-h-[30px] py-1.5'
      }`}
    >
      <div className="w-6 h-[2px] rounded-full bg-[#c89d54]/40" />
    </div>
  );

  const movesLeft =
    state.maxMoves > 0 ? Math.max(0, state.maxMoves - state.movesUsed) : null;

  return (
    <div className="w-full flex flex-col gap-3">
      {/* Compact Top Meta Header (Single Unboxed Line) */}
      <div className="flex items-center justify-between gap-2 px-1 text-xs text-[#c7c3ba]">
        <div className="flex items-center gap-2 truncate">
          <span className="font-semibold text-[#f3f1ec]">{diffMeta.label}</span>
          <span aria-hidden="true" className="text-white/25">·</span>
          <span className="font-mono-tabular">
            {state.completedCategoryIds.length}/{state.categories.length} cat.
          </span>
          <span aria-hidden="true" className="text-white/25">·</span>
          <span className="font-mono-tabular">
            {movesLeft !== null ? `${movesLeft} mov. rest.` : `${state.movesUsed} mov.`}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono-tabular text-[#e5c482]">
            {formatAssociationsTime(state.elapsedSec)}
          </span>
        </div>
      </div>

      {/* Main Card Table */}
      <div
        key={shakeKey > 0 ? `tbl-${shakeKey}` : 'tbl-base'}
        className={`relative w-full rounded-2xl border p-3 sm:p-4 shadow-2xl transition-colors ${surface.tableBg}`}
      >
        {/* Top Row: Stock + Waste on Left | 4 Foundations on Right */}
        <div className="grid grid-cols-6 gap-2 sm:gap-2.5 pb-3.5 border-b border-white/10">
          {/* Stock Deck */}
          <button
            type="button"
            disabled={paused || isStudying || state.status !== 'active'}
            onClick={onDrawStock}
            aria-label={
              state.stock.length > 0
                ? `Comprar carta do monte (${state.stock.length} restantes)`
                : state.waste.length > 0
                  ? 'Reciclar cartas do descarte'
                  : 'Monte vazio'
            }
            className={`col-span-1 rounded-xl border min-h-[78px] sm:min-h-[88px] flex flex-col items-center justify-center gap-1 transition-all cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c89d54] ${
              isHintSource('stock')
                ? 'border-amber-400 ring-2 ring-amber-400 bg-amber-500/15'
                : state.stock.length > 0
                  ? `${surface.cardBack} hover:border-[#e5c482]/70`
                  : `${surface.slotBg} hover:border-white/30`
            }`}
          >
            {state.stock.length > 0 ? (
              <>
                <Layers className="w-4 h-4 text-[#e5c482]" />
                <span className="text-[11px] font-mono-tabular font-semibold text-[#f3f1ec]">
                  {state.stock.length}
                </span>
                <span className="text-[9px] text-[#b9b2a4] hidden sm:inline">Monte</span>
              </>
            ) : state.waste.length > 0 ? (
              <>
                <RotateCcw className="w-4 h-4 text-[#e5c482]" />
                <span className="text-[10px] text-[#e5c482] font-medium">Reciclar</span>
              </>
            ) : (
              <span className="text-[10px] text-[#7c7972]">Vazio</span>
            )}
          </button>

          {/* Waste Card */}
          <div className="col-span-1 min-h-[78px] sm:min-h-[88px] flex items-stretch">
            {wasteTop ? (
              <button
                type="button"
                disabled={paused || isStudying || state.status !== 'active'}
                onClick={() => handleCardClick({ source: 'waste' }, wasteTop, true)}
                onDoubleClick={() => onDoubleClickCard({ source: 'waste' })}
                className="w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c89d54] rounded-xl"
              >
                {renderCardFace(wasteTop, {
                  selected: isSourceSelected('waste'),
                  hinted: isHintSource('waste'),
                  isTop: true,
                })}
              </button>
            ) : (
              <div
                className={`w-full rounded-xl border border-dashed flex items-center justify-center text-[10px] text-[#8f8c84] ${surface.slotBg}`}
              >
                Descarte
              </div>
            )}
          </div>

          {/* 4 Foundation Slots */}
          {state.foundations.map((slot) => {
            const dest: AssociationsDestination = {
              target: 'foundation',
              index: slot.slotIndex,
            };
            const legalHere = state.mode === 'learning' && isLegalDest(dest);
            const hintedHere = isHintTarget('foundation', slot.slotIndex);
            const wordCount = slot.cards.filter((c) => c.kind === 'word').length;
            const accent = slot.accent ? ACCENT_MAP[slot.accent] : null;

            return (
              <button
                key={slot.slotIndex}
                type="button"
                disabled={paused || isStudying || state.status !== 'active'}
                onClick={() => {
                  if (selection) {
                    onDropOnDestination(dest);
                  }
                }}
                aria-label={
                  slot.categoryId
                    ? `Base ${slot.slotIndex + 1}: ${slot.categoryTitle} (${wordCount}/4)`
                    : `Base ${slot.slotIndex + 1} vazia`
                }
                className={`col-span-1 rounded-xl border min-h-[78px] sm:min-h-[88px] p-1.5 sm:p-2 flex flex-col justify-between text-left transition-all cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c89d54] ${
                  hintedHere
                    ? 'border-amber-400 ring-2 ring-amber-400 bg-amber-500/20'
                    : legalHere
                      ? 'border-emerald-400/80 ring-1 ring-emerald-400/60 bg-emerald-500/15'
                      : slot.categoryId && accent
                        ? `${accent.softBg} ${accent.border}`
                        : `${surface.slotBg} border-dashed hover:border-[#c89d54]/45`
                }`}
              >
                {slot.categoryId ? (
                  <>
                    <div className="flex items-center justify-between gap-1 text-[9px] text-[#e5c482]">
                      <Crown className="w-3 h-3 shrink-0" />
                      <span className="font-mono-tabular font-semibold text-[#f3f1ec]">
                        {wordCount}/4
                      </span>
                    </div>
                    <div className="text-[10px] sm:text-[11px] font-semibold text-[#f3f1ec] leading-tight break-words line-clamp-2">
                      {slot.categoryTitle}
                    </div>
                    <div className="flex items-center gap-0.5 pt-0.5">
                      {[0, 1, 2, 3].map((i) => (
                        <span
                          key={i}
                          aria-hidden="true"
                          className={`h-1 flex-1 rounded-full ${
                            i < wordCount ? 'bg-[#e5c482]' : 'bg-white/15'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-[#8f8c84]">
                    <Crown className="w-3.5 h-3.5 opacity-60" />
                    <span className="text-[9px] sm:text-[10px] leading-tight text-center">
                      Base {slot.slotIndex + 1}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Completed Categories quiet inline strip */}
        {completedCategories.length > 0 && (
          <div className="pt-2.5 pb-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-emerald-300/90">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Concluídas:</span>
            {completedCategories.map((c, idx) => (
              <React.Fragment key={c.id}>
                <span className="text-[#f3f1ec]/90 font-medium">{c.title}</span>
                {idx < completedCategories.length - 1 && (
                  <span aria-hidden="true" className="text-white/25">·</span>
                )}
              </React.Fragment>
            ))}
          </div>
        )}

        {/* Tableau Columns */}
        <div
          className={`pt-3.5 grid gap-1.5 sm:gap-2.5 min-h-[290px] sm:min-h-[340px] ${
            colCount === 4 ? 'grid-cols-4' : 'grid-cols-5'
          }`}
        >
          {state.tableau.map((col, colIndex) => {
            const dest: AssociationsDestination = {
              target: 'tableau',
              index: colIndex,
            };
            const legalEmpty =
              col.length === 0 &&
              Boolean(selectedCards && selectedCards.length > 0) &&
              !(selection?.source === 'tableau' && selection.colIndex === colIndex);
            const hintedEmpty =
              col.length === 0 && isHintTarget('tableau', colIndex);
            const hintedTop =
              col.length > 0 && isHintTarget('tableau', colIndex);
            const legalTop =
              col.length > 0 &&
              state.mode === 'learning' &&
              isLegalDest(dest);

            return (
              <div
                key={colIndex}
                className="flex flex-col items-stretch min-w-0"
              >
                {col.length === 0 ? (
                  <button
                    type="button"
                    disabled={paused || isStudying || state.status !== 'active'}
                    onClick={() => {
                      if (selection) onDropOnDestination(dest);
                    }}
                    className={`w-full min-h-[96px] rounded-xl border border-dashed flex flex-col items-center justify-center gap-1 text-[10px] transition-all cursor-pointer disabled:cursor-default ${
                      hintedEmpty
                        ? 'border-amber-400 ring-2 ring-amber-400 bg-amber-500/15 text-amber-200'
                        : legalEmpty
                          ? 'border-[#e5c482]/75 bg-[#c89d54]/10 text-[#e5c482]'
                          : `${surface.slotBg} text-[#7c7972]`
                    }`}
                  >
                    <span>Livre</span>
                  </button>
                ) : (
                  <div className="flex flex-col items-stretch">
                    {col.map((card, cardIndex) => {
                      const isTop = cardIndex === col.length - 1;
                      const group = card.faceUp
                        ? getMovableGroupFromColumn(col, cardIndex)
                        : null;
                      const isMovable = Boolean(group);
                      const isSelected = isSourceSelected('tableau', colIndex, cardIndex);
                      const isHinted = isHintSource('tableau', colIndex, cardIndex);

                      // Stack tighter for face-down cards and slightly more open for face-up words so text is readable!
                      const overlapClass =
                        cardIndex === 0
                          ? ''
                          : col[cardIndex - 1].faceUp
                            ? '-mt-7 sm:-mt-8'
                            : '-mt-2';

                      if (!card.faceUp) {
                        return (
                          <div
                            key={card.id}
                            className={`relative ${overlapClass}`}
                            style={{ zIndex: cardIndex + 1 }}
                          >
                            {renderCardBack(true)}
                          </div>
                        );
                      }

                      return (
                        <button
                          key={card.id}
                          type="button"
                          disabled={
                            paused ||
                            isStudying ||
                            state.status !== 'active' ||
                            (!isMovable && !isTop)
                          }
                          onClick={() =>
                            handleCardClick(
                              {
                                source: 'tableau',
                                colIndex,
                                cardIndex,
                              },
                              card,
                              isTop
                            )
                          }
                          onDoubleClick={() => {
                            if (isMovable) {
                              onDoubleClickCard({
                                source: 'tableau',
                                colIndex,
                                cardIndex,
                              });
                            }
                          }}
                          className={`relative text-left w-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c89d54] transition-transform ${overlapClass} ${
                            isMovable ? 'cursor-pointer' : 'cursor-default opacity-90'
                          } ${
                            isTop && hintedTop
                              ? 'ring-2 ring-amber-400 rounded-xl'
                              : isTop && legalTop
                                ? 'ring-2 ring-emerald-400/80 rounded-xl'
                                : ''
                          }`}
                          style={{ zIndex: isSelected ? 40 + cardIndex : cardIndex + 1 }}
                        >
                          {renderCardFace(card, {
                            selected: isSelected,
                            hinted: isHinted,
                            isTop,
                            groupCount:
                              isMovable && group && group.length > 1
                                ? group.length
                                : undefined,
                          })}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Study Mode Quiet Banner */}
        {isStudying && (
          <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#d6d2c9]">
            <span className="truncate">
              {studyMove
                ? `Passo ${studyMove.stepNumber}: ${studyMove.comment}`
                : 'Use os controles de revisão para inspecionar cada jogada.'}
            </span>
            <button
              type="button"
              onClick={onExitStudy}
              className="text-xs font-semibold text-[#e5c482] hover:underline cursor-pointer shrink-0"
            >
              Sair da revisão
            </button>
          </div>
        )}

        {/* Pause Overlay */}
        {paused && state.status === 'active' && !isStudying && (
          <div className="absolute inset-0 z-50 rounded-2xl bg-[#0e1014]/92 backdrop-blur-sm flex flex-col items-center justify-center gap-4 p-6 text-center">
            <Pause className="w-8 h-8 text-[#c89d54]" />
            <div>
              <h3 className="font-display text-xl font-semibold text-[#f3f1ec]">
                Partida em pausa
              </h3>
              <p className="text-xs text-[#a8a49c] mt-1">
                O cronômetro está parado até você retomar.
              </p>
            </div>
            <button
              type="button"
              onClick={onTogglePause}
              className="min-h-[44px] px-6 rounded-xl bg-[#c89d54] text-[#0e1014] text-sm font-semibold hover:bg-[#d8ae66] flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Retomar jogo</span>
            </button>
          </div>
        )}

        {/* Victory / Failure Overlay */}
        {state.status !== 'active' && !isStudying && (
          <div className="absolute inset-0 z-50 rounded-2xl bg-[#0e1014]/93 backdrop-blur-sm flex flex-col items-center justify-center gap-4 p-6 text-center">
            {state.status === 'completed' ? (
              <Trophy className="w-10 h-10 text-[#e5c482]" />
            ) : (
              <XCircle className="w-10 h-10 text-rose-400" />
            )}
            <div className="max-w-sm space-y-1.5">
              <h3 className="font-display text-2xl font-semibold text-[#f3f1ec]">
                {state.status === 'completed'
                  ? 'Todas as associações concluídas!'
                  : 'Limite de movimentos atingido'}
              </h3>
              <p className="text-xs text-[#c7c3ba]">
                {diffMeta.label} · {state.completedCategoryIds.length}/{state.categories.length} categorias ·{' '}
                {state.score} pts · {formatAssociationsTime(state.elapsedSec)}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {state.status === 'completed' && nextDiff && (
                <button
                  type="button"
                  onClick={() => onStartNextDifficulty(nextDiff.id)}
                  className="min-h-[44px] px-5 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs sm:text-sm font-semibold hover:bg-[#d8ae66] cursor-pointer"
                >
                  Subir para {nextDiff.label}
                </button>
              )}
              {state.status === 'failed' && (
                <button
                  type="button"
                  onClick={onSwitchToLearning}
                  className="min-h-[44px] px-5 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs sm:text-sm font-semibold hover:bg-[#d8ae66] cursor-pointer"
                >
                  Tentar no Aprendizado
                </button>
              )}
              <button
                type="button"
                onClick={onReplaySame}
                className="min-h-[44px] px-5 rounded-xl bg-[#1a1e26] border border-white/15 text-[#f3f1ec] text-xs sm:text-sm font-medium hover:bg-white/10 cursor-pointer"
              >
                Nova rodada
              </button>
              <button
                type="button"
                onClick={onOpenReview}
                className="min-h-[44px] px-4 rounded-xl bg-transparent border border-white/12 text-[#d6d2c9] text-xs sm:text-sm font-medium hover:bg-white/5 cursor-pointer"
              >
                Revisar jogadas
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom 5-Action Toolbar (Touch-Friendly >= 44px) */}
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo || paused || isStudying}
          className="min-h-[46px] rounded-xl bg-[#14171d] border border-white/10 text-[11px] font-medium text-[#f3f1ec] hover:bg-white/10 disabled:opacity-40 flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer transition-colors"
        >
          <Undo2 className="w-4 h-4 text-[#c89d54]" />
          <span>Desfazer</span>
        </button>

        <button
          type="button"
          onClick={onQuickAutoMove}
          disabled={!selection || paused || isStudying || state.status !== 'active'}
          className="min-h-[46px] rounded-xl bg-[#14171d] border border-white/10 text-[11px] font-medium text-[#f3f1ec] hover:bg-white/10 disabled:opacity-40 flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer transition-colors"
        >
          <Sparkles className="w-4 h-4 text-[#c89d54]" />
          <span>Auto</span>
        </button>

        <button
          type="button"
          onClick={onRequestHint}
          disabled={paused || isStudying || state.status !== 'active'}
          className="min-h-[46px] rounded-xl bg-[#14171d] border border-white/10 text-[11px] font-medium text-[#f3f1ec] hover:bg-white/10 disabled:opacity-40 flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer transition-colors"
        >
          <Lightbulb className="w-4 h-4 text-[#c89d54]" />
          <span>Dica</span>
        </button>

        <button
          type="button"
          onClick={onTogglePause}
          disabled={isStudying || state.status !== 'active'}
          className="min-h-[46px] rounded-xl bg-[#14171d] border border-white/10 text-[11px] font-medium text-[#f3f1ec] hover:bg-white/10 disabled:opacity-40 flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer transition-colors"
        >
          {paused ? (
            <Play className="w-4 h-4 text-[#c89d54]" />
          ) : (
            <Pause className="w-4 h-4 text-[#c89d54]" />
          )}
          <span>{paused ? 'Retomar' : 'Pausar'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenNewGame}
          className="min-h-[46px] rounded-xl bg-[#14171d] border border-white/10 text-[11px] font-medium text-[#f3f1ec] hover:bg-white/10 flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4 text-[#c89d54]" />
          <span>Novo</span>
        </button>
      </div>
    </div>
  );
};
