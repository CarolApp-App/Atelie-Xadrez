import {
  ASSOCIATIONS_DIFFICULTIES,
  type AssociationsAnalyzedMove,
  type AssociationsCard,
  type AssociationsDestination,
  type AssociationsDifficulty,
  type AssociationsDifficultyMeta,
  type AssociationsFoundationSlot,
  type AssociationsGameState,
  type AssociationsHint,
  type AssociationsMode,
  type AssociationsPackId,
  type AssociationsSelection,
} from '../types/associations';
import { ASSOCIATIONS_CATALOG } from './associationsCatalog';

const FOUNDATION_SLOTS_COUNT = 4;

export function getAssociationsDifficultyMeta(
  difficulty: AssociationsDifficulty
): AssociationsDifficultyMeta {
  return (
    ASSOCIATIONS_DIFFICULTIES.find((d) => d.id === difficulty) ||
    ASSOCIATIONS_DIFFICULTIES[0]
  );
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createInitialAssociationsGame(
  difficulty: AssociationsDifficulty,
  mode: AssociationsMode,
  packId: AssociationsPackId = 'mixed'
): AssociationsGameState {
  const meta = getAssociationsDifficultyMeta(difficulty);

  const primaryPool =
    packId === 'mixed'
      ? ASSOCIATIONS_CATALOG
      : ASSOCIATIONS_CATALOG.filter((c) => c.pack === packId);

  const fallbackPool =
    packId === 'mixed'
      ? []
      : ASSOCIATIONS_CATALOG.filter((c) => c.pack !== packId);

  const selectedDefs = shuffle(primaryPool)
    .concat(shuffle(fallbackPool))
    .slice(0, meta.categoriesCount);

  const categories = selectedDefs.map((c) => ({
    id: c.id,
    title: c.title,
    accent: c.accent,
    clue: c.clue,
    words: [...c.words],
  }));

  const categoryCards: AssociationsCard[] = selectedDefs.map((c) => ({
    id: `cat_${c.id}`,
    categoryId: c.id,
    kind: 'category',
    label: c.title,
    accent: c.accent,
    faceUp: true,
  }));

  const wordCards: AssociationsCard[] = selectedDefs.flatMap((c) =>
    c.words.map((word, idx) => ({
      id: `word_${c.id}_${idx}`,
      categoryId: c.id,
      kind: 'word',
      label: word,
      accent: c.accent,
      faceUp: true,
    }))
  );

  // Deal carefully so opening board is engaging and always has immediate playable moves
  const allShuffled = shuffle([...categoryCards, ...wordCards]);

  // Guarantee at least one Category card lands near the surface of the tableau
  const catPickIdx = allShuffled.findIndex((c) => c.kind === 'category');
  let guaranteedCat: AssociationsCard | null = null;
  if (catPickIdx >= 0) {
    guaranteedCat = allShuffled.splice(catPickIdx, 1)[0];
  }

  // Reserve a portion for Stock so the game has authentic solitaire tempo
  const totalCards = allShuffled.length + (guaranteedCat ? 1 : 0);
  const targetTableauTotal =
    difficulty === 'amateur'
      ? totalCards // Everything open on table for Amateur
      : difficulty === 'easy'
        ? Math.min(totalCards - 4, 16)
        : difficulty === 'intermediate'
          ? 18
          : difficulty === 'advanced'
            ? 20
            : difficulty === 'expert'
              ? 22
              : 24;

  const tableau: AssociationsCard[][] = Array.from(
    { length: meta.columnCount },
    () => []
  );

  // For Amateur and Easy, keep last column initially empty as an inviting maneuver slot
  const fillCols =
    difficulty === 'amateur' || difficulty === 'easy'
      ? meta.columnCount - 1
      : meta.columnCount;

  const tableauPoolCount = Math.max(
    fillCols * 2,
    Math.min(allShuffled.length, targetTableauTotal - (guaranteedCat ? 1 : 0))
  );
  const tableauPool = allShuffled.splice(0, tableauPoolCount);

  let colPtr = 0;
  for (const card of tableauPool) {
    tableau[colPtr % fillCols].push({ ...card, faceUp: true });
    colPtr++;
  }

  if (guaranteedCat) {
    // Place guaranteed category card face-up on top of column 0
    tableau[0].push({ ...guaranteedCat, faceUp: true });
  }

  // Flip lower cards face-down according to difficulty hiddenRatio,
  // ensuring the top card of every non-empty column is always face-up
  for (let c = 0; c < tableau.length; c++) {
    const col = tableau[c];
    if (col.length <= 1) continue;
    const hideCount =
      meta.hiddenRatio <= 0
        ? 0
        : Math.min(col.length - 1, Math.round((col.length - 1) * meta.hiddenRatio));
    for (let i = 0; i < col.length; i++) {
      col[i].faceUp = i >= hideCount;
    }
  }

  // Remaining cards go face-down into the Stock deck
  const stock: AssociationsCard[] = allShuffled.map((card) => ({
    ...card,
    faceUp: false,
  }));

  const foundations: AssociationsFoundationSlot[] = Array.from(
    { length: FOUNDATION_SLOTS_COUNT },
    (_, slotIndex) => ({
      slotIndex,
      categoryId: null,
      categoryTitle: '',
      accent: null,
      cards: [],
    })
  );

  return {
    packId,
    difficulty,
    mode,
    categories,
    stock,
    waste: [],
    tableau,
    foundations,
    completedCategoryIds: [],
    movesUsed: 0,
    maxMoves: mode === 'learning' ? 0 : meta.maxMoves,
    mistakes: 0,
    hintsUsed: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    elapsedSec: 0,
    status: 'active',
  };
}

/**
 * Returns the movable slice of cards starting at `cardIndex` inside a column.
 * A slice is movable only if every card from `cardIndex` to the top is face-up
 * AND shares the exact same categoryId.
 */
export function getMovableGroupFromColumn(
  col: AssociationsCard[],
  cardIndex: number
): AssociationsCard[] | null {
  if (cardIndex < 0 || cardIndex >= col.length) return null;
  const start = col[cardIndex];
  if (!start.faceUp) return null;
  const group: AssociationsCard[] = [start];
  for (let i = cardIndex + 1; i < col.length; i++) {
    if (!col[i].faceUp || col[i].categoryId !== start.categoryId) {
      return null;
    }
    group.push(col[i]);
  }
  return group;
}

export function getSelectedCards(
  state: AssociationsGameState,
  selection: AssociationsSelection | null
): AssociationsCard[] | null {
  if (!selection) return null;
  if (selection.source === 'waste') {
    const top = state.waste[state.waste.length - 1];
    return top ? [top] : null;
  }
  if (
    selection.colIndex === undefined ||
    selection.cardIndex === undefined
  ) {
    return null;
  }
  const col = state.tableau[selection.colIndex];
  if (!col) return null;
  return getMovableGroupFromColumn(col, selection.cardIndex);
}

export function getCategoryById(
  state: AssociationsGameState,
  categoryId: string
) {
  return state.categories.find((c) => c.id === categoryId) || null;
}

export function canDropOnDestination(
  state: AssociationsGameState,
  cards: AssociationsCard[],
  dest: AssociationsDestination
): { ok: boolean; reason?: string } {
  if (cards.length === 0) return { ok: false };
  const lead = cards[0];
  const cat = getCategoryById(state, lead.categoryId);

  if (dest.target === 'foundation') {
    const slot = state.foundations[dest.index];
    if (!slot) return { ok: false };

    if (!slot.categoryId) {
      // Empty foundation accepts ONLY a Category card (or a group led by a Category card)
      const hasCategoryCard = cards.some((c) => c.kind === 'category');
      if (!hasCategoryCard) {
        return {
          ok: false,
          reason:
            state.mode === 'learning' && cat
              ? `Esta Base está vazia. Encontre primeiro a Carta-Categoria (coroa) de "${cat.title}" ou de outro grupo.`
              : 'Bases vazias aceitam apenas uma Carta-Categoria (com ícone de coroa).',
        };
      }
      return { ok: true };
    }

    if (slot.categoryId !== lead.categoryId) {
      const targetCat = getCategoryById(state, slot.categoryId);
      return {
        ok: false,
        reason:
          state.mode === 'learning' && targetCat
            ? `"${lead.label}" não pertence a "${targetCat.title}". Dica: ${targetCat.clue}`
            : `"${lead.label}" não pertence à categoria "${slot.categoryTitle}".`,
      };
    }

    return { ok: true };
  }

  // Tableau destination
  const col = state.tableau[dest.index];
  if (!col) return { ok: false };
  if (col.length === 0) return { ok: true };

  const top = col[col.length - 1];
  if (!top.faceUp) return { ok: false };

  if (top.categoryId !== lead.categoryId) {
    const topCat = getCategoryById(state, top.categoryId);
    return {
      ok: false,
      reason:
        state.mode === 'learning' && topCat
          ? `"${lead.label}" e "${top.label}" são de categorias diferentes.`
          : 'Você só pode empilhar cartas que pertencem à mesma categoria.',
    };
  }

  return { ok: true };
}

function checkFailureCondition(state: AssociationsGameState): 'active' | 'completed' | 'failed' {
  if (state.completedCategoryIds.length >= state.categories.length) {
    return 'completed';
  }
  if (state.maxMoves > 0 && state.movesUsed >= state.maxMoves) {
    return 'failed';
  }
  return 'active';
}

function flipTopIfNeeded(col: AssociationsCard[]): boolean {
  if (col.length > 0 && !col[col.length - 1].faceUp) {
    col[col.length - 1] = { ...col[col.length - 1], faceUp: true };
    return true;
  }
  return false;
}

export interface MoveResult {
  nextState: AssociationsGameState;
  move: AssociationsAnalyzedMove;
  valid: boolean;
  completedCategoryTitle?: string;
}

export function drawOrRecycleStock(
  state: AssociationsGameState,
  historyLen: number,
  usedHint = false
): MoveResult | null {
  if (state.status !== 'active') return null;

  if (state.stock.length > 0) {
    const nextStock = [...state.stock];
    const drawn = { ...nextStock.pop()!, faceUp: true };
    const nextWaste = [...state.waste, drawn];
    const movesUsed = state.movesUsed + 1;

    const base: AssociationsGameState = {
      ...state,
      stock: nextStock,
      waste: nextWaste,
      movesUsed,
      hintsUsed: usedHint ? state.hintsUsed + 1 : state.hintsUsed,
    };
    base.status = checkFailureCondition(base);

    const cat = getCategoryById(state, drawn.categoryId);
    const move: AssociationsAnalyzedMove = {
      stepNumber: historyLen + 1,
      action: 'draw',
      cardLabel: drawn.label,
      categoryTitle: drawn.kind === 'category' ? drawn.label : cat?.title || '',
      fromLabel: 'Monte',
      toLabel: 'Descarte',
      isCorrect: true,
      usedHint,
      comment:
        drawn.kind === 'category'
          ? `Nova Carta-Categoria revelada: "${drawn.label}". Coloque-a em uma Base vazia!`
          : `Carta "${drawn.label}" revelada no descarte.`,
      classification: 'good',
      elapsedSec: state.elapsedSec,
    };
    return { nextState: base, move, valid: true };
  }

  if (state.waste.length > 0) {
    // Recycling waste back to stock is free of mistake penalty (costs 1 move in Solo only if desired, we keep it generous = 0 move cost on recycle? Better: 1 move so recycling is intentional)
    const recycled = [...state.waste]
      .reverse()
      .map((c) => ({ ...c, faceUp: false }));
    const nextState: AssociationsGameState = {
      ...state,
      stock: recycled,
      waste: [],
      movesUsed: state.movesUsed + 1,
      hintsUsed: usedHint ? state.hintsUsed + 1 : state.hintsUsed,
    };
    nextState.status = checkFailureCondition(nextState);

    const move: AssociationsAnalyzedMove = {
      stepNumber: historyLen + 1,
      action: 'recycle',
      cardLabel: `${recycled.length} cartas`,
      categoryTitle: '',
      fromLabel: 'Descarte',
      toLabel: 'Monte',
      isCorrect: true,
      usedHint,
      comment: 'Monte reciclado! Revise as cartas que ainda precisam de encaixe.',
      classification: 'book',
      elapsedSec: state.elapsedSec,
    };
    return { nextState, move, valid: true };
  }

  return null;
}

export function applyAssociationsMove(params: {
  state: AssociationsGameState;
  selection: AssociationsSelection;
  destination: AssociationsDestination;
  historyLen: number;
  usedHint?: boolean;
}): MoveResult {
  const { state, selection, destination, historyLen, usedHint = false } = params;

  const cards = getSelectedCards(state, selection);
  if (!cards || cards.length === 0) {
    return {
      nextState: state,
      valid: false,
      move: {
        stepNumber: historyLen + 1,
        action: 'invalid',
        cardLabel: '',
        categoryTitle: '',
        fromLabel: '',
        toLabel: '',
        isCorrect: false,
        usedHint,
        comment: 'Selecione uma carta válida primeiro.',
        classification: 'mistake',
        elapsedSec: state.elapsedSec,
      },
    };
  }

  // Disallow dropping onto the exact same tableau column
  if (
    selection.source === 'tableau' &&
    destination.target === 'tableau' &&
    selection.colIndex === destination.index
  ) {
    return {
      nextState: state,
      valid: false,
      move: {
        stepNumber: historyLen + 1,
        action: 'invalid',
        cardLabel: cards[0].label,
        categoryTitle: '',
        fromLabel: '',
        toLabel: '',
        isCorrect: false,
        usedHint,
        comment: 'Escolha outra coluna ou uma Base no topo.',
        classification: 'inaccuracy',
        elapsedSec: state.elapsedSec,
      },
    };
  }

  const check = canDropOnDestination(state, cards, destination);
  const lead = cards[0];
  const cat = getCategoryById(state, lead.categoryId);
  const fromLabel =
    selection.source === 'waste'
      ? 'Descarte'
      : `Coluna ${(selection.colIndex ?? 0) + 1}`;
  const toLabel =
    destination.target === 'foundation'
      ? `Base ${destination.index + 1}`
      : `Coluna ${destination.index + 1}`;

  if (!check.ok) {
    const nextState: AssociationsGameState = {
      ...state,
      mistakes: state.mistakes + 1,
      streak: 0,
      movesUsed: state.mode === 'solo' ? state.movesUsed + 1 : state.movesUsed,
    };
    nextState.status = checkFailureCondition(nextState);

    return {
      nextState,
      valid: false,
      move: {
        stepNumber: historyLen + 1,
        action: 'invalid',
        cardLabel: lead.label,
        categoryTitle: cat?.title || '',
        fromLabel,
        toLabel,
        isCorrect: false,
        usedHint,
        comment: check.reason || 'Essas cartas não pertencem à mesma categoria.',
        classification: 'mistake',
        elapsedSec: state.elapsedSec,
      },
    };
  }

  // Valid move! Clone affected arrays
  const nextWaste = [...state.waste];
  const nextTableau = state.tableau.map((col) => [...col]);
  const nextFoundations = state.foundations.map((slot) => ({
    ...slot,
    cards: [...slot.cards],
  }));
  const nextCompleted = [...state.completedCategoryIds];

  let flippedCard = false;
  if (selection.source === 'waste') {
    nextWaste.pop();
  } else if (selection.colIndex !== undefined && selection.cardIndex !== undefined) {
    nextTableau[selection.colIndex].splice(selection.cardIndex);
    flippedCard = flipTopIfNeeded(nextTableau[selection.colIndex]);
  }

  let scoreGain = 0;
  let completedCategoryTitle: string | undefined;
  let action: AssociationsAnalyzedMove['action'] = 'group_tableau';
  let classification: AssociationsAnalyzedMove['classification'] = usedHint
    ? 'inaccuracy'
    : 'good';
  let comment = '';

  const nextStreak = state.streak + 1;
  const nextBestStreak = Math.max(state.bestStreak, nextStreak);

  if (destination.target === 'foundation') {
    const slot = nextFoundations[destination.index];
    if (!slot.categoryId) {
      slot.categoryId = lead.categoryId;
      slot.categoryTitle = cat?.title || lead.label;
      slot.accent = lead.accent;
    }

    // Put category card at beginning, keep word cards after
    const merged = [...slot.cards, ...cards];
    const catOnly = merged.filter((c) => c.kind === 'category');
    const wordsOnly = merged.filter((c) => c.kind === 'word');
    slot.cards = [...catOnly, ...wordsOnly];

    const wordCount = wordsOnly.length;
    action = 'move_foundation';
    scoreGain += 35 * cards.length + (flippedCard ? 25 : 0);

    if (wordCount >= 4) {
      completedCategoryTitle = slot.categoryTitle;
      nextCompleted.push(slot.categoryId);
      scoreGain += 150;
      action = 'complete_category';
      classification = usedHint ? 'inaccuracy' : 'brilliant';
      comment = `Categoria "${slot.categoryTitle}" concluída (4/4)! Espaço de Base liberado (+${scoreGain} pts).`;
      // Free the foundation slot for the next category
      slot.categoryId = null;
      slot.categoryTitle = '';
      slot.accent = null;
      slot.cards = [];
    } else {
      classification = usedHint
        ? 'inaccuracy'
        : cards.length > 1 || flippedCard
          ? 'excellent'
          : 'good';
      comment =
        lead.kind === 'category' && wordsOnly.length === 0
          ? `Base "${slot.categoryTitle}" aberta! Agora encaixe as 4 palavras desse tema.`
          : `${cards.length > 1 ? `Grupo de ${cards.length} cartas` : `"${lead.label}"`} encaixado em "${slot.categoryTitle}" (${wordCount}/4).${flippedCard ? ' Uma carta oculta foi revelada!' : ''}`;
    }
  } else {
    const targetCol = nextTableau[destination.index];
    const wasEmpty = targetCol.length === 0;
    targetCol.push(...cards.map((c) => ({ ...c, faceUp: true })));

    if (wasEmpty) {
      action = 'move_empty';
      scoreGain += flippedCard ? 20 : 0;
      comment = `${cards.length > 1 ? `Bloco de ${cards.length} cartas` : `"${lead.label}"`} movido para a coluna livre.${flippedCard ? ' Ótimo: liberou uma carta virada!' : ''}`;
      classification = usedHint ? 'inaccuracy' : flippedCard ? 'excellent' : 'good';
    } else {
      action = 'group_tableau';
      scoreGain += 20 * cards.length + (flippedCard ? 25 : 0);
      comment = `Boa associação! ${cards.length > 1 ? `${cards.length} cartas` : `"${lead.label}"`} agrupadas com a mesma família (${cat?.title || ''}).${flippedCard ? ' Carta oculta revelada!' : ''}`;
      classification = usedHint ? 'inaccuracy' : flippedCard ? 'excellent' : 'good';
    }
  }

  const nextState: AssociationsGameState = {
    ...state,
    waste: nextWaste,
    tableau: nextTableau,
    foundations: nextFoundations,
    completedCategoryIds: nextCompleted,
    movesUsed: state.movesUsed + 1,
    hintsUsed: usedHint ? state.hintsUsed + 1 : state.hintsUsed,
    score: state.score + scoreGain,
    streak: nextStreak,
    bestStreak: nextBestStreak,
  };
  nextState.status = checkFailureCondition(nextState);

  return {
    nextState,
    valid: true,
    completedCategoryTitle,
    move: {
      stepNumber: historyLen + 1,
      action,
      cardLabel:
        cards.length > 1 ? `${lead.label} (+${cards.length - 1})` : lead.label,
      categoryTitle: cat?.title || '',
      fromLabel,
      toLabel,
      isCorrect: true,
      usedHint,
      comment,
      classification,
      elapsedSec: state.elapsedSec,
    },
  };
}

/**
 * Finds the best legal destination to auto-move a selected card/group (used on double-click).
 * Priority: matching active foundation -> empty foundation (if category card) -> matching tableau card.
 */
export function findAutoDestination(
  state: AssociationsGameState,
  selection: AssociationsSelection
): AssociationsDestination | null {
  const cards = getSelectedCards(state, selection);
  if (!cards || cards.length === 0) return null;
  const lead = cards[0];

  // 1. Matching active foundation
  const activeSlot = state.foundations.find(
    (s) => s.categoryId === lead.categoryId
  );
  if (activeSlot) {
    return { target: 'foundation', index: activeSlot.slotIndex };
  }

  // 2. Empty foundation if selection contains a Category card
  if (cards.some((c) => c.kind === 'category')) {
    const emptySlot = state.foundations.find((s) => !s.categoryId);
    if (emptySlot) {
      return { target: 'foundation', index: emptySlot.slotIndex };
    }
  }

  // 3. Matching face-up tableau column
  for (let c = 0; c < state.tableau.length; c++) {
    if (selection.source === 'tableau' && selection.colIndex === c) continue;
    const col = state.tableau[c];
    if (col.length > 0 && col[col.length - 1].faceUp && col[col.length - 1].categoryId === lead.categoryId) {
      return { target: 'tableau', index: c };
    }
  }

  return null;
}

/**
 * Finds the highest-priority smart pedagogical hint.
 */
export function findAssociationsHint(
  state: AssociationsGameState
): AssociationsHint | null {
  if (state.status !== 'active') return null;

  const sources: Array<{
    sel: AssociationsSelection;
    cards: AssociationsCard[];
    exposesHidden: boolean;
    exposesEmpty: boolean;
  }> = [];

  // Waste top card
  if (state.waste.length > 0) {
    const top = state.waste[state.waste.length - 1];
    sources.push({
      sel: { source: 'waste' },
      cards: [top],
      exposesHidden: false,
      exposesEmpty: false,
    });
  }

  // Tableau top same-category groups
  for (let c = 0; c < state.tableau.length; c++) {
    const col = state.tableau[c];
    if (col.length === 0) continue;
    const catId = col[col.length - 1].categoryId;
    let start = col.length - 1;
    while (start > 0 && col[start - 1].faceUp && col[start - 1].categoryId === catId) {
      start--;
    }
    const group = getMovableGroupFromColumn(col, start);
    if (group && group.length > 0) {
      sources.push({
        sel: { source: 'tableau', colIndex: c, cardIndex: start },
        cards: group,
        exposesHidden: start > 0 && !col[start - 1].faceUp,
        exposesEmpty: start === 0,
      });
    }
  }

  // 1. Complete a category on an active Foundation (4/4)
  for (const src of sources) {
    const lead = src.cards[0];
    const slot = state.foundations.find((f) => f.categoryId === lead.categoryId);
    if (!slot) continue;
    const existingWords = slot.cards.filter((c) => c.kind === 'word').length;
    const incomingWords = src.cards.filter((c) => c.kind === 'word').length;
    if (existingWords + incomingWords >= 4) {
      return {
        id: `hint_complete_${lead.id}_${slot.slotIndex}`,
        type: 'complete_foundation',
        source: src.sel.source,
        sourceCol: src.sel.colIndex,
        sourceCardIndex: src.sel.cardIndex,
        target: 'foundation',
        targetIndex: slot.slotIndex,
        title: `Concluir "${slot.categoryTitle}"`,
        explanation: `Mova "${lead.label}" para a Base ${slot.slotIndex + 1} para fechar 4/4 e liberar o slot!`,
      };
    }
  }

  // 2. Move matching card/group to active Foundation
  for (const src of sources) {
    const lead = src.cards[0];
    const slot = state.foundations.find((f) => f.categoryId === lead.categoryId);
    if (!slot) continue;
    return {
      id: `hint_found_${lead.id}_${slot.slotIndex}`,
      type: 'to_foundation',
      source: src.sel.source,
      sourceCol: src.sel.colIndex,
      sourceCardIndex: src.sel.cardIndex,
      target: 'foundation',
      targetIndex: slot.slotIndex,
      title: `Encaixar em "${slot.categoryTitle}"`,
      explanation: `Leve ${src.cards.length > 1 ? `o grupo de "${lead.label}"` : `"${lead.label}"`} para a Base ${slot.slotIndex + 1}.`,
    };
  }

  // 3. Place a visible Category card into an empty Foundation
  const emptySlot = state.foundations.find((f) => !f.categoryId);
  if (emptySlot) {
    for (const src of sources) {
      const catCard = src.cards.find((c) => c.kind === 'category');
      if (catCard) {
        return {
          id: `hint_cat_${catCard.id}_${emptySlot.slotIndex}`,
          type: 'category_to_foundation',
          source: src.sel.source,
          sourceCol: src.sel.colIndex,
          sourceCardIndex: src.sel.cardIndex,
          target: 'foundation',
          targetIndex: emptySlot.slotIndex,
          title: `Abrir Base "${catCard.label}"`,
          explanation: `Mova a Carta-Categoria "${catCard.label}" para a Base ${emptySlot.slotIndex + 1} vazia.`,
        };
      }
    }
  }

  // 4. Group same-category cards on the tableau (prefer ones revealing a face-down card)
  const orderedSources = [...sources].sort(
    (a, b) => Number(b.exposesHidden) - Number(a.exposesHidden)
  );
  for (const src of orderedSources) {
    const lead = src.cards[0];
    for (let c = 0; c < state.tableau.length; c++) {
      if (src.sel.source === 'tableau' && src.sel.colIndex === c) continue;
      const targetCol = state.tableau[c];
      if (targetCol.length === 0) continue;
      const top = targetCol[targetCol.length - 1];
      if (top.faceUp && top.categoryId === lead.categoryId) {
        const cat = getCategoryById(state, lead.categoryId);
        return {
          id: `hint_grp_${lead.id}_${c}`,
          type: 'group_tableau',
          source: src.sel.source,
          sourceCol: src.sel.colIndex,
          sourceCardIndex: src.sel.cardIndex,
          target: 'tableau',
          targetIndex: c,
          title: `Agrupar "${cat?.title || lead.label}"`,
          explanation: `Junte "${lead.label}" sobre "${top.label}" na Coluna ${c + 1}${src.exposesHidden ? ' para revelar uma carta oculta.' : ' para organizar a mesa.'}`,
        };
      }
    }
  }

  // 5. Move a group to an empty column ONLY if it reveals a face-down card
  const emptyColIdx = state.tableau.findIndex((c) => c.length === 0);
  if (emptyColIdx >= 0) {
    const revealingSrc = sources.find((s) => s.exposesHidden);
    if (revealingSrc) {
      return {
        id: `hint_empty_${revealingSrc.cards[0].id}_${emptyColIdx}`,
        type: 'move_to_empty',
        source: revealingSrc.sel.source,
        sourceCol: revealingSrc.sel.colIndex,
        sourceCardIndex: revealingSrc.sel.cardIndex,
        target: 'tableau',
        targetIndex: emptyColIdx,
        title: 'Liberar carta oculta',
        explanation: `Use a Coluna ${emptyColIdx + 1} vazia para mover "${revealingSrc.cards[0].label}" e virar a carta de baixo.`,
      };
    }
  }

  // 6. Draw from Stock or Recycle Waste
  if (state.stock.length > 0) {
    return {
      id: `hint_draw_${state.stock.length}`,
      type: 'draw_stock',
      source: 'stock',
      title: 'Comprar do Monte',
      explanation: 'Não há encaixes diretos na mesa agora. Clique no Monte para revelar a próxima carta.',
    };
  }

  if (state.waste.length > 0) {
    return {
      id: `hint_recycle_${state.waste.length}`,
      type: 'recycle_stock',
      source: 'stock',
      title: 'Reciclar Descarte',
      explanation: 'O Monte terminou. Clique nele para reciclar as cartas do descarte e tentar novas combinações.',
    };
  }

  return null;
}

export function computeAssociationsAccuracy(history: AssociationsAnalyzedMove[]): number {
  const scored = history.filter(
    (h) => h.action !== 'draw' && h.action !== 'recycle'
  );
  if (scored.length === 0) return 100;
  const correct = scored.filter((h) => h.isCorrect).length;
  return Math.round((correct / scored.length) * 100);
}

export function formatAssociationsTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
