import type { DifficultyLevel, MoveClassification } from '../types/chess';
import type {
  TrucoAnalyzedStep,
  TrucoCard,
  TrucoGameState,
  TrucoPlayedCard,
  TrucoRank,
  TrucoRecommendation,
  TrucoSide,
  TrucoStake,
  TrucoStudySnapshot,
  TrucoSuit,
} from '../types/truco';

export const TRUCO_RANKS: TrucoRank[] = ['4', '5', '6', '7', 'Q', 'J', 'K', 'A', '2', '3'];
export const TRUCO_SUITS: TrucoSuit[] = ['D', 'S', 'H', 'C']; // Ouros < Espadas < Copas < Paus

const RANK_POWER: Record<TrucoRank, number> = {
  '4': 1,
  '5': 2,
  '6': 3,
  '7': 4,
  Q: 5,
  J: 6,
  K: 7,
  A: 8,
  '2': 9,
  '3': 10,
};

const SUIT_POWER: Record<TrucoSuit, number> = {
  D: 1, // Pica-fumo ♦
  S: 2, // Espadilha ♠
  H: 3, // Copas ♥
  C: 4, // Zap ♣
};

export const SUIT_SYMBOLS: Record<TrucoSuit, string> = {
  D: '♦',
  S: '♠',
  H: '♥',
  C: '♣',
};

export const SUIT_NAMES_PT: Record<TrucoSuit, string> = {
  D: 'Ouros',
  S: 'Espadas',
  H: 'Copas',
  C: 'Paus',
};

export function formatCardLabel(card: TrucoCard, hidden = false): string {
  if (hidden) return 'Carta fechada';
  return `${card.rank}${SUIT_SYMBOLS[card.suit]}`;
}

export function getManilhaRank(viraRank: TrucoRank): TrucoRank {
  const idx = TRUCO_RANKS.indexOf(viraRank);
  return TRUCO_RANKS[(idx + 1) % TRUCO_RANKS.length];
}

export function isManilha(card: TrucoCard, manilhaRank: TrucoRank): boolean {
  return card.rank === manilhaRank;
}

export function getManilhaNamePt(card: TrucoCard, manilhaRank: TrucoRank): string | null {
  if (!isManilha(card, manilhaRank)) return null;
  if (card.suit === 'C') return 'Zap';
  if (card.suit === 'H') return 'Copas';
  if (card.suit === 'S') return 'Espadilha';
  return 'Ouros';
}

export function getCardStrength(card: TrucoCard, manilhaRank: TrucoRank, hidden = false): number {
  if (hidden) return -1;
  if (card.rank === manilhaRank) {
    return 100 + SUIT_POWER[card.suit];
  }
  return RANK_POWER[card.rank];
}

export function createShuffledDeck(): TrucoCard[] {
  const deck: TrucoCard[] = [];
  for (const rank of TRUCO_RANKS) {
    for (const suit of TRUCO_SUITS) {
      deck.push({
        id: `${rank}${suit}`,
        rank,
        suit,
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

export function otherSide(side: TrucoSide): TrucoSide {
  return side === 'player' ? 'opponent' : 'player';
}

export function getNextStake(current: TrucoStake): TrucoStake | null {
  if (current === 1) return 3;
  if (current === 3) return 6;
  if (current === 6) return 9;
  if (current === 9) return 12;
  return null;
}

export function stakeLabelPt(stake: TrucoStake): string {
  if (stake === 1) return 'Tentos: 1';
  if (stake === 3) return 'Truco (3)';
  if (stake === 6) return 'Seis (6)';
  if (stake === 9) return 'Nove (9)';
  return 'Doze (12)';
}

export function getActiveActor(state: TrucoGameState): TrucoSide {
  if (state.pendingMaoDe11) return state.pendingMaoDe11;
  if (state.pendingBet) return state.pendingBet.to;
  return state.turn;
}

export function createStudySnapshot(state: TrucoGameState): TrucoStudySnapshot {
  return {
    handNumber: state.handNumber,
    playerScore: state.playerScore,
    opponentScore: state.opponentScore,
    vira: state.vira,
    manilhaRank: state.manilhaRank,
    playerHand: state.playerHand.map((c) => ({ ...c })),
    opponentHand: state.opponentHand.map((c) => ({ ...c })),
    currentRoundCards: state.currentRoundCards.map((pc) => ({ ...pc, card: { ...pc.card } })),
    completedRounds: state.completedRounds.map((r) => ({
      ...r,
      cards: r.cards.map((pc) => ({ ...pc, card: { ...pc.card } })),
    })),
    roundNumber: state.roundNumber,
    stake: state.stake,
    turn: state.turn,
  };
}

function dealNextHand(params: {
  handNumber: number;
  playerScore: number;
  opponentScore: number;
  handStarter: TrucoSide;
  lastHandSummary: TrucoGameState['lastHandSummary'];
}): TrucoGameState {
  const deck = createShuffledDeck();
  const playerHand = deck.slice(0, 3);
  const opponentHand = deck.slice(3, 6);
  const vira = deck[6];
  const manilhaRank = getManilhaRank(vira.rank);

  const isMaoDeFerro = params.playerScore === 11 && params.opponentScore === 11;
  let pendingMaoDe11: TrucoSide | null = null;
  if (!isMaoDeFerro) {
    if (params.playerScore === 11 && params.opponentScore < 11) {
      pendingMaoDe11 = 'player';
    } else if (params.opponentScore === 11 && params.playerScore < 11) {
      pendingMaoDe11 = 'opponent';
    }
  }

  return {
    handNumber: params.handNumber,
    playerScore: params.playerScore,
    opponentScore: params.opponentScore,
    vira,
    manilhaRank,
    playerHand,
    opponentHand,
    handStarter: params.handStarter,
    roundStarter: params.handStarter,
    turn: params.handStarter,
    roundNumber: 1,
    currentRoundCards: [],
    completedRounds: [],
    stake: 1,
    lastBetBy: null,
    pendingBet: null,
    pendingMaoDe11,
    maoDe11Accepted: false,
    isMaoDeFerro,
    matchWinner: null,
    resultReason: '',
    lastHandSummary: params.lastHandSummary,
  };
}

export function createInitialTrucoGame(starter: TrucoSide = 'player'): TrucoGameState {
  return dealNextHand({
    handNumber: 1,
    playerScore: 0,
    opponentScore: 0,
    handStarter: starter,
    lastHandSummary: null,
  });
}

function resolveRoundWinner(cards: TrucoPlayedCard[], manilhaRank: TrucoRank): TrucoSide | 'tie' {
  const [first, second] = cards;
  const s1 = getCardStrength(first.card, manilhaRank, first.hidden);
  const s2 = getCardStrength(second.card, manilhaRank, second.hidden);
  if (s1 > s2) return first.side;
  if (s2 > s1) return second.side;
  return 'tie';
}

function resolveHandWinner(rounds: TrucoGameState['completedRounds']): TrucoSide | null {
  if (rounds.length < 2) return null;

  const r1 = rounds[0];
  const r2 = rounds[1];

  if (rounds.length === 2) {
    if (r1.winner === 'tie') {
      if (r2.winner !== 'tie') return r2.winner;
      return null; // Both tied -> goes to R3
    }
    if (r2.winner === 'tie') {
      return r1.winner; // Won 1st + tied 2nd => won hand
    }
    if (r1.winner === r2.winner) {
      return r1.winner; // 2-0
    }
    return null; // Split 1-1 -> R3 decides
  }

  // Round 3 finished
  const r3 = rounds[2];
  if (r3.winner !== 'tie') return r3.winner;
  if (r1.winner !== 'tie') return r1.winner;
  if (r2.winner !== 'tie') return r2.winner;
  // All 3 rounds tied: handStarter loses tie? In Paulista, triple tie = mano (handStarter) wins!
  return r1.cards[0]?.side || 'player';
}

function finalizeHandAndAdvance(
  state: TrucoGameState,
  handWinner: TrucoSide,
  pointsAwarded: number,
  reason: string
): TrucoGameState {
  const newPlayerScore = Math.min(
    12,
    state.playerScore + (handWinner === 'player' ? pointsAwarded : 0)
  );
  const newOpponentScore = Math.min(
    12,
    state.opponentScore + (handWinner === 'opponent' ? pointsAwarded : 0)
  );

  const summary = {
    handNumber: state.handNumber,
    winner: handWinner,
    pointsAwarded,
    reason,
  };

  if (newPlayerScore >= 12 || newOpponentScore >= 12) {
    return {
      ...state,
      playerScore: newPlayerScore,
      opponentScore: newOpponentScore,
      pendingBet: null,
      pendingMaoDe11: null,
      matchWinner: newPlayerScore >= 12 ? 'player' : 'opponent',
      resultReason: `${newPlayerScore} x ${newOpponentScore} · ${reason}`,
      lastHandSummary: summary,
    };
  }

  return dealNextHand({
    handNumber: state.handNumber + 1,
    playerScore: newPlayerScore,
    opponentScore: newOpponentScore,
    handStarter: otherSide(state.handStarter),
    lastHandSummary: summary,
  });
}

export function canAskTruco(state: TrucoGameState, side: TrucoSide): boolean {
  if (state.matchWinner) return false;
  if (state.pendingMaoDe11 || state.maoDe11Accepted || state.isMaoDeFerro) return false;
  if (state.pendingBet) return false;
  if (state.turn !== side) return false;
  if (state.lastBetBy === side) return false;
  return getNextStake(state.stake) !== null;
}

export function playTrucoCard(
  state: TrucoGameState,
  side: TrucoSide,
  cardId: string,
  playHidden = false
): { nextState: TrucoGameState; actionLabel: string } | null {
  if (state.matchWinner || state.pendingBet || state.pendingMaoDe11) return null;
  if (state.turn !== side) return null;

  const hand = side === 'player' ? state.playerHand : state.opponentHand;
  const cardIndex = hand.findIndex((c) => c.id === cardId);
  if (cardIndex === -1) return null;

  // Facedown play allowed only from round 2 onwards (or always in Mão de Ferro)
  const actualHidden = state.isMaoDeFerro
    ? true
    : state.roundNumber >= 2
      ? playHidden
      : false;

  const chosen = hand[cardIndex];
  const nextHand = hand.filter((c) => c.id !== cardId);

  const playedEntry: TrucoPlayedCard = {
    side,
    card: chosen,
    hidden: actualHidden,
  };

  const nextRoundCards = [...state.currentRoundCards, playedEntry];
  const actionLabel = actualHidden
    ? 'Jogou carta fechada'
    : `Jogou ${formatCardLabel(chosen)}${isManilha(chosen, state.manilhaRank) ? ' (Manilha)' : ''}`;

  const baseUpdated: TrucoGameState = {
    ...state,
    playerHand: side === 'player' ? nextHand : state.playerHand,
    opponentHand: side === 'opponent' ? nextHand : state.opponentHand,
    currentRoundCards: nextRoundCards,
  };

  if (nextRoundCards.length < 2) {
    return {
      nextState: {
        ...baseUpdated,
        turn: otherSide(side),
      },
      actionLabel,
    };
  }

  // Resolve completed round
  const roundWinner = resolveRoundWinner(nextRoundCards, state.manilhaRank);
  const completedRounds = [
    ...state.completedRounds,
    {
      roundNumber: state.roundNumber,
      cards: nextRoundCards,
      winner: roundWinner,
    },
  ];

  const handWinner = resolveHandWinner(completedRounds);
  if (handWinner) {
    const pts = state.isMaoDeFerro ? 1 : state.stake;
    const reason =
      pts >= 3
        ? `Mão #${state.handNumber} vencida (${pts} tentos)`
        : `Mão #${state.handNumber} vencida`;
    return {
      nextState: finalizeHandAndAdvance(
        { ...baseUpdated, completedRounds, currentRoundCards: [] },
        handWinner,
        pts,
        reason
      ),
      actionLabel,
    };
  }

  // Advance to next round (2 or 3)
  const nextStarter: TrucoSide =
    roundWinner === 'tie' ? state.roundStarter : roundWinner;
  const nextRoundNum = (state.roundNumber + 1) as 1 | 2 | 3;

  return {
    nextState: {
      ...baseUpdated,
      roundNumber: nextRoundNum,
      currentRoundCards: [],
      completedRounds,
      roundStarter: nextStarter,
      turn: nextStarter,
    },
    actionLabel,
  };
}

export function askTrucoRaise(
  state: TrucoGameState,
  side: TrucoSide
): { nextState: TrucoGameState; actionLabel: string } | null {
  if (!canAskTruco(state, side)) return null;
  const nextStake = getNextStake(state.stake);
  if (!nextStake) return null;

  const callLabel =
    nextStake === 3
      ? 'Pediu Truco!'
      : nextStake === 6
        ? 'Pediu Seis!'
        : nextStake === 9
          ? 'Pediu Nove!'
          : 'Pediu Doze!';

  return {
    nextState: {
      ...state,
      pendingBet: {
        from: side,
        to: otherSide(side),
        targetStake: nextStake,
      },
    },
    actionLabel: callLabel,
  };
}

export function respondToTrucoBet(
  state: TrucoGameState,
  side: TrucoSide,
  decision: 'accept' | 'raise' | 'fold'
): { nextState: TrucoGameState; actionLabel: string } | null {
  if (!state.pendingBet || state.pendingBet.to !== side) return null;

  const { from, targetStake } = state.pendingBet;

  if (decision === 'fold') {
    const awarded = state.stake;
    const nextState = finalizeHandAndAdvance(
      { ...state, pendingBet: null },
      from,
      awarded,
      `Adversário correu (${awarded} tento${awarded > 1 ? 's' : ''})`
    );
    return {
      nextState,
      actionLabel: 'Correu do desafio',
    };
  }

  if (decision === 'accept') {
    return {
      nextState: {
        ...state,
        stake: targetStake,
        lastBetBy: from,
        pendingBet: null,
      },
      actionLabel: `Aceitou (${targetStake} tentos)`,
    };
  }

  // Raise directly from pending bet (e.g., Aceitar e pedir 6/9/12)
  const raisedStake = getNextStake(targetStake);
  if (!raisedStake) return null;

  const raiseText =
    raisedStake === 6
      ? 'Retrucou: Seis!'
      : raisedStake === 9
        ? 'Retrucou: Nove!'
        : 'Retrucou: Doze!';

  return {
    nextState: {
      ...state,
      stake: targetStake,
      lastBetBy: from,
      pendingBet: {
        from: side,
        to: from,
        targetStake: raisedStake,
      },
    },
    actionLabel: raiseText,
  };
}

export function respondToMaoDe11(
  state: TrucoGameState,
  side: TrucoSide,
  decision: 'accept' | 'fold'
): { nextState: TrucoGameState; actionLabel: string } | null {
  if (state.pendingMaoDe11 !== side) return null;

  if (decision === 'fold') {
    const nextState = finalizeHandAndAdvance(
      { ...state, pendingMaoDe11: null },
      otherSide(side),
      1,
      'Correu na Mão de 11 (1 tento)'
    );
    return {
      nextState,
      actionLabel: 'Correu da Mão de 11',
    };
  }

  return {
    nextState: {
      ...state,
      pendingMaoDe11: null,
      maoDe11Accepted: true,
      stake: 3,
    },
    actionLabel: 'Aceitou Mão de 11 (valendo 3)',
  };
}

// ============================================================================
// Hand Strength & Teaching / AI Analyzer
// ============================================================================

function scoreHandPower(hand: TrucoCard[], manilhaRank: TrucoRank): number {
  if (hand.length === 0) return 50;
  let total = 0;
  let manilhas = 0;
  for (const c of hand) {
    const str = getCardStrength(c, manilhaRank, false);
    if (str >= 100) {
      manilhas++;
      total += 28 + (str - 100) * 5; // 33..48
    } else {
      total += str * 2.4; // ~2.4..24
    }
  }
  const avg = total / hand.length;
  return Math.max(8, Math.min(97, Math.round(avg * 2.1 + manilhas * 8)));
}

export function evaluateTrucoHandScore(
  state: TrucoGameState,
  perspective: TrucoSide = 'player'
): number {
  if (state.matchWinner) {
    return state.matchWinner === perspective ? 100 : 0;
  }

  const myHand = perspective === 'player' ? state.playerHand : state.opponentHand;
  const basePower = scoreHandPower(myHand, state.manilhaRank);

  let roundBonus = 0;
  for (const r of state.completedRounds) {
    if (r.winner === perspective) roundBonus += 20;
    else if (r.winner !== 'tie') roundBonus -= 20;
  }

  // Factor current table card if opponent already played
  const myOnTable = state.currentRoundCards.find((c) => c.side === perspective);
  const oppOnTable = state.currentRoundCards.find((c) => c.side !== perspective);
  if (!myOnTable && oppOnTable) {
    const oppStr = getCardStrength(oppOnTable.card, state.manilhaRank, oppOnTable.hidden);
    const canBeat = myHand.some((c) => getCardStrength(c, state.manilhaRank, false) > oppStr);
    roundBonus += canBeat ? 10 : -14;
  }

  // Factor match score proximity slightly
  const myScore = perspective === 'player' ? state.playerScore : state.opponentScore;
  const oppScore = perspective === 'player' ? state.opponentScore : state.playerScore;
  const scoreNudge = Math.max(-8, Math.min(8, (myScore - oppScore) * 0.8));

  return Math.max(5, Math.min(96, Math.round(basePower + roundBonus + scoreNudge)));
}

function chooseSmallestWinningCard(
  hand: TrucoCard[],
  targetStrength: number,
  manilhaRank: TrucoRank
): TrucoCard | null {
  const sorted = [...hand].sort(
    (a, b) => getCardStrength(a, manilhaRank) - getCardStrength(b, manilhaRank)
  );
  return sorted.find((c) => getCardStrength(c, manilhaRank) > targetStrength) || null;
}

function chooseWeakestCard(hand: TrucoCard[], manilhaRank: TrucoRank): TrucoCard {
  const sorted = [...hand].sort(
    (a, b) => getCardStrength(a, manilhaRank) - getCardStrength(b, manilhaRank)
  );
  return sorted[0];
}

function chooseStrongestCard(hand: TrucoCard[], manilhaRank: TrucoRank): TrucoCard {
  const sorted = [...hand].sort(
    (a, b) => getCardStrength(b, manilhaRank) - getCardStrength(a, manilhaRank)
  );
  return sorted[0];
}

export function analyzeTrucoPosition(
  state: TrucoGameState,
  perspective: TrucoSide
): TrucoRecommendation | null {
  if (state.matchWinner) return null;
  const evalScore = evaluateTrucoHandScore(state, perspective);
  const myHand = perspective === 'player' ? state.playerHand : state.opponentHand;

  // 1. Mão de 11 decision
  if (state.pendingMaoDe11 === perspective) {
    const hasManilha = myHand.some((c) => isManilha(c, state.manilhaRank));
    const strongCount = myHand.filter((c) => getCardStrength(c, state.manilhaRank) >= 8).length;
    const shouldAccept = hasManilha || strongCount >= 2 || evalScore >= 58;
    return {
      actionType: shouldAccept ? 'accept_11' : 'fold_11',
      actionLabel: shouldAccept ? 'Aceitar Mão de 11' : 'Correr da Mão de 11',
      evalScore,
      explanation: shouldAccept
        ? 'Sua mão tem cartas altas ou manilha para fechar os 12 pontos agora.'
        : 'Mão fraca: correr entrega só 1 ponto e preserva sua vantagem no placar.',
    };
  }

  // 2. Responding to opponent's Truco / 6 / 9 / 12
  if (state.pendingBet && state.pendingBet.to === perspective) {
    const canRaise = getNextStake(state.pendingBet.targetStake) !== null;
    const wonR1 = state.completedRounds[0]?.winner === perspective;
    if ((evalScore >= 76 || (wonR1 && evalScore >= 64)) && canRaise) {
      const nextS = getNextStake(state.pendingBet.targetStake)!;
      return {
        actionType: 'raise_bet',
        actionLabel: `Pedir ${nextS}!`,
        evalScore,
        explanation: 'Mão dominante! Aumentar a aposta maximiza os tentos ou força o rival a correr.',
      };
    }
    if (evalScore >= 46 || (wonR1 && evalScore >= 38)) {
      return {
        actionType: 'accept_bet',
        actionLabel: `Aceitar (${state.pendingBet.targetStake} tentos)`,
        evalScore,
        explanation: 'Você tem chance real de vencer 2 rodadas; vale pagar para ver.',
      };
    }
    return {
      actionType: 'fold_bet',
      actionLabel: 'Correr',
      evalScore,
      explanation: 'Mão desfavorável: correr economiza tentos preciosos para a próxima mão.',
    };
  }

  // 3. Normal turn: check if calling Truco is optimal
  const actor = getActiveActor(state);
  if (actor !== perspective) return null;

  const wonR1 = state.completedRounds[0]?.winner === perspective;
  if (canAskTruco(state, perspective) && (evalScore >= 78 || (wonR1 && evalScore >= 68))) {
    return {
      actionType: 'ask_truco',
      actionLabel: state.stake === 1 ? 'Pedir Truco!' : `Pedir ${getNextStake(state.stake)}!`,
      evalScore,
      explanation: 'Posição muito forte — pressione agora antes de revelar sua melhor carta.',
    };
  }

  if (myHand.length === 0) return null;

  // 4. Recommend which card to play
  const oppPlayed = state.currentRoundCards.find((c) => c.side !== perspective);
  if (oppPlayed) {
    const oppStrength = getCardStrength(oppPlayed.card, state.manilhaRank, oppPlayed.hidden);
    const winningCard = chooseSmallestWinningCard(myHand, oppStrength, state.manilhaRank);
    if (winningCard) {
      return {
        actionType: 'play_card',
        cardId: winningCard.id,
        playHidden: false,
        actionLabel: `Jogar ${formatCardLabel(winningCard)}`,
        evalScore,
        explanation: `Vence a carta do rival gastando a menor força necessária (${formatCardLabel(winningCard)}).`,
      };
    }
    const weakest = chooseWeakestCard(myHand, state.manilhaRank);
    const hideCard = state.roundNumber >= 2 && !state.isMaoDeFerro;
    return {
      actionType: 'play_card',
      cardId: weakest.id,
      playHidden: hideCard,
      actionLabel: hideCard ? `Esconder ${formatCardLabel(weakest)}` : `Descartar ${formatCardLabel(weakest)}`,
      evalScore,
      explanation: hideCard
        ? 'Não dá para cobrir agora — esconda sua carta fraca para guardar as melhores.'
        : 'Não há como vencer esta rodada; descarte a carta mais fraca e guarde força.',
    };
  }

  // Leading the round
  if (state.roundNumber === 1) {
    // Lead strong in R1 (or 2nd strongest if holding Zap + medium card) to secure tiebreaker
    const sortedDesc = [...myHand].sort(
      (a, b) => getCardStrength(b, state.manilhaRank) - getCardStrength(a, state.manilhaRank)
    );
    const leadCard =
      sortedDesc.length >= 2 && isManilha(sortedDesc[0], state.manilhaRank) && getCardStrength(sortedDesc[1], state.manilhaRank) >= 9
        ? sortedDesc[1]
        : sortedDesc[0];
    return {
      actionType: 'play_card',
      cardId: leadCard.id,
      playHidden: false,
      actionLabel: `Jogar ${formatCardLabel(leadCard)}`,
      evalScore,
      explanation: 'Na 1ª rodada, garantir a dianteira dá vantagem em qualquer empate futuro.',
    };
  }

  const best = chooseStrongestCard(myHand, state.manilhaRank);
  return {
    actionType: 'play_card',
    cardId: best.id,
    playHidden: false,
    actionLabel: `Jogar ${formatCardLabel(best)}`,
    evalScore,
    explanation: `Saia com ${formatCardLabel(best)} para pressionar a definição da mão.`,
  };
}

export function evaluateTrucoPlayerAction(params: {
  stateBefore: TrucoGameState;
  stateAfter: TrucoGameState;
  side: TrucoSide;
  actionType: TrucoRecommendation['actionType'];
  cardId?: string;
  playHidden?: boolean;
  actionLabel: string;
}): TrucoAnalyzedStep {
  const { stateBefore, stateAfter, side, actionType, cardId, actionLabel } = params;
  const bestRec = analyzeTrucoPosition(stateBefore, side);
  const evalAfter = evaluateTrucoHandScore(stateAfter, 'player');

  let classification: MoveClassification = 'good';
  let comment = 'Boa decisão na mesa.';

  if (!bestRec) {
    return {
      stepNumber: 0,
      handNumber: stateBefore.handNumber,
      side,
      actionLabel,
      evalScore: evalAfter,
      classification: 'good',
      bestActionLabel: actionLabel,
      comment,
      snapshot: createStudySnapshot(stateAfter),
    };
  }

  const sameIntent =
    actionType === bestRec.actionType &&
    (actionType !== 'play_card' || cardId === bestRec.cardId);

  if (sameIntent) {
    if (actionType === 'ask_truco' || actionType === 'raise_bet') {
      classification = 'brilliant';
      comment = `Jogada de mestre! ${bestRec.explanation}`;
    } else {
      classification = 'excellent';
      comment = `Excelente leitura! ${bestRec.explanation}`;
    }
  } else if (actionType === 'play_card' && cardId) {
    const hand = side === 'player' ? stateBefore.playerHand : stateBefore.opponentHand;
    const chosen = hand.find((c) => c.id === cardId);
    const bestCard = bestRec.cardId ? hand.find((c) => c.id === bestRec.cardId) : null;
    const oppPlayed = stateBefore.currentRoundCards.find((c) => c.side !== side);

    if (chosen && bestCard) {
      const chosenStr = getCardStrength(chosen, stateBefore.manilhaRank, params.playHidden);
      const bestStr = getCardStrength(bestCard, stateBefore.manilhaRank, bestRec.playHidden);

      if (oppPlayed) {
        const oppStr = getCardStrength(oppPlayed.card, stateBefore.manilhaRank, oppPlayed.hidden);
        if (bestStr > oppStr && chosenStr <= oppStr) {
          classification = 'blunder';
          comment = `Você deixou escapar a rodada! ${bestRec.actionLabel} vencia a carta na mesa.`;
        } else if (chosenStr > oppStr && isManilha(chosen, stateBefore.manilhaRank) && !isManilha(bestCard, stateBefore.manilhaRank)) {
          classification = 'mistake';
          comment = `Gastou uma manilha cedo demais. ${bestRec.actionLabel} já era suficiente para matar.`;
        } else {
          classification = 'inaccuracy';
          comment = `Decisão aceitável, mas ${bestRec.actionLabel} otimizava melhor suas cartas.`;
        }
      } else if (isManilha(chosen, stateBefore.manilhaRank) && Math.abs(chosenStr - bestStr) > 15) {
        classification = 'good';
        comment = 'Você decidiu garantir com força máxima na saída.';
      } else if (bestStr - chosenStr >= 15) {
        classification = 'inaccuracy';
        comment = `Sair fraco na 1ª pode custar o desempate. ${bestRec.actionLabel} era mais sólido.`;
      } else {
        classification = 'good';
        comment = 'Jogada sólida mantendo opções para as próximas rodadas.';
      }
    }
  } else if (actionType === 'fold_bet' && bestRec.actionType !== 'fold_bet') {
    classification = 'mistake';
    comment = `Correu com jogo competitivo. ${bestRec.explanation}`;
  } else if (actionType === 'accept_bet' && bestRec.actionType === 'fold_bet') {
    classification = 'mistake';
    comment = `Aceitou com mão muito fraca — ${bestRec.explanation}`;
  } else if (actionType === 'ask_truco' && evalAfter < 45) {
    classification = 'inaccuracy';
    comment = 'Blefe ousado! Funciona contra rivais cautelosos, mas atenção se ele aumentar para Seis.';
  } else {
    classification = 'good';
    comment = `Boa alternativa. A sugestão principal era: ${bestRec.actionLabel}.`;
  }

  return {
    stepNumber: 0,
    handNumber: stateBefore.handNumber,
    side,
    actionLabel,
    evalScore: evalAfter,
    classification,
    bestActionLabel: bestRec.actionLabel,
    comment,
    snapshot: createStudySnapshot(stateAfter),
  };
}

export type TrucoAiDecision =
  | { kind: 'play'; cardId: string; hidden: boolean }
  | { kind: 'ask_truco' }
  | { kind: 'respond_bet'; decision: 'accept' | 'raise' | 'fold' }
  | { kind: 'respond_11'; decision: 'accept' | 'fold' };

export function pickTrucoAiAction(
  state: TrucoGameState,
  difficulty: DifficultyLevel
): TrucoAiDecision | null {
  if (state.matchWinner) return null;
  const aiSide: TrucoSide = 'opponent';
  const actor = getActiveActor(state);
  if (actor !== aiSide) return null;

  const rec = analyzeTrucoPosition(state, aiSide);
  const aiHand = state.opponentHand;

  // Beginner: frequent suboptimal card selection, rarely bluffs
  if (difficulty === 'beginner') {
    if (state.pendingMaoDe11 === aiSide) {
      return { kind: 'respond_11', decision: Math.random() < 0.65 ? 'accept' : 'fold' };
    }
    if (state.pendingBet?.to === aiSide) {
      const score = evaluateTrucoHandScore(state, aiSide);
      if (score >= 52) return { kind: 'respond_bet', decision: 'accept' };
      return { kind: 'respond_bet', decision: Math.random() < 0.4 ? 'accept' : 'fold' };
    }
    if (aiHand.length === 0) return null;
    if (Math.random() < 0.55 && rec?.actionType === 'play_card' && rec.cardId) {
      return { kind: 'play', cardId: rec.cardId, hidden: Boolean(rec.playHidden) };
    }
    const randomCard = aiHand[Math.floor(Math.random() * aiHand.length)];
    return { kind: 'play', cardId: randomCard.id, hidden: false };
  }

  // Intermediate: solid tactical play, occasional bluff
  if (difficulty === 'intermediate') {
    if (state.pendingMaoDe11 === aiSide) {
      return { kind: 'respond_11', decision: rec?.actionType === 'accept_11' ? 'accept' : 'fold' };
    }
    if (state.pendingBet?.to === aiSide) {
      if (rec?.actionType === 'raise_bet') return { kind: 'respond_bet', decision: 'raise' };
      if (rec?.actionType === 'accept_bet') return { kind: 'respond_bet', decision: 'accept' };
      return { kind: 'respond_bet', decision: 'fold' };
    }
    if (rec?.actionType === 'ask_truco' && Math.random() < 0.75) {
      return { kind: 'ask_truco' };
    }
    if (rec?.actionType === 'play_card' && rec.cardId) {
      return { kind: 'play', cardId: rec.cardId, hidden: Boolean(rec.playHidden) };
    }
  }

  // Advanced & Master: exact advisor + strategic bluffs on R2/R3 when leading R1
  const wonR1 = state.completedRounds[0]?.winner === aiSide;
  const bluffChance = difficulty === 'master' ? 0.24 : 0.12;
  if (
    !state.pendingBet &&
    !state.pendingMaoDe11 &&
    canAskTruco(state, aiSide) &&
    wonR1 &&
    Math.random() < bluffChance
  ) {
    return { kind: 'ask_truco' };
  }

  if (rec) {
    if (rec.actionType === 'accept_11') return { kind: 'respond_11', decision: 'accept' };
    if (rec.actionType === 'fold_11') return { kind: 'respond_11', decision: 'fold' };
    if (rec.actionType === 'raise_bet') return { kind: 'respond_bet', decision: 'raise' };
    if (rec.actionType === 'accept_bet') return { kind: 'respond_bet', decision: 'accept' };
    if (rec.actionType === 'fold_bet') return { kind: 'respond_bet', decision: 'fold' };
    if (rec.actionType === 'ask_truco') return { kind: 'ask_truco' };
    if (rec.actionType === 'play_card' && rec.cardId) {
      return { kind: 'play', cardId: rec.cardId, hidden: Boolean(rec.playHidden) };
    }
  }

  if (aiHand.length === 0) return null;
  return { kind: 'play', cardId: aiHand[0].id, hidden: false };
}

export function computeTrucoAccuracy(history: TrucoAnalyzedStep[], side: TrucoSide = 'player'): number {
  const mine = history.filter((h) => h.side === side);
  if (mine.length === 0) return 100;
  const weights: Record<MoveClassification, number> = {
    brilliant: 100,
    excellent: 98,
    book: 96,
    good: 88,
    inaccuracy: 68,
    mistake: 42,
    blunder: 15,
  };
  const sum = mine.reduce((acc, item) => acc + (weights[item.classification] ?? 85), 0);
  return Math.round(sum / mine.length);
}
