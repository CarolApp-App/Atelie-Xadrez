import type { DifficultyLevel, MoveClassification } from '../types/chess';
import type {
  GamaoAnalyzedTurn,
  GamaoColor,
  GamaoGameState,
  GamaoMove,
  GamaoRecommendation,
  GamaoStudySnapshot,
} from '../types/gamao';

function cloneBoard(state: Pick<GamaoGameState, 'points' | 'bar' | 'off'>): {
  points: number[];
  bar: { w: number; b: number };
  off: { w: number; b: number };
} {
  return {
    points: [...state.points],
    bar: { w: state.bar.w, b: state.bar.b },
    off: { w: state.off.w, b: state.off.b },
  };
}

export function createInitialGamaoGame(startingColor: GamaoColor = 'w'): GamaoGameState {
  // Standard Backgammon setup (0 = Point 1 .. 23 = Point 24)
  const points = Array(24).fill(0);
  // White (+): moves 23 -> 0 -> off
  points[23] = 2; // Point 24
  points[12] = 5; // Point 13
  points[7] = 3; // Point 8
  points[5] = 5; // Point 6
  // Black (-): moves 0 -> 23 -> off
  points[0] = -2; // Point 1
  points[11] = -5; // Point 12
  points[16] = -3; // Point 17
  points[18] = -5; // Point 19

  return {
    points,
    bar: { w: 0, b: 0 },
    off: { w: 0, b: 0 },
    turn: startingColor,
    dice: null,
    remainingDice: [],
    turnMoves: [],
    turnNumber: 1,
    winner: null,
    winMultiplier: 1,
    resultReason: '',
  };
}

export function otherGamaoColor(c: GamaoColor): GamaoColor {
  return c === 'w' ? 'b' : 'w';
}

export function rollGamaoDice(): [number, number] {
  const d1 = 1 + Math.floor(Math.random() * 6);
  const d2 = 1 + Math.floor(Math.random() * 6);
  return [d1, d2];
}

export function expandDice(dice: [number, number]): number[] {
  return dice[0] === dice[1] ? [dice[0], dice[0], dice[0], dice[0]] : [dice[0], dice[1]];
}

export function getPipCount(
  state: Pick<GamaoGameState, 'points' | 'bar'>,
  color: GamaoColor
): number {
  let pips = 0;
  if (color === 'w') {
    pips += state.bar.w * 25;
    for (let i = 0; i < 24; i++) {
      if (state.points[i] > 0) {
        pips += state.points[i] * (i + 1);
      }
    }
  } else {
    pips += state.bar.b * 25;
    for (let i = 0; i < 24; i++) {
      if (state.points[i] < 0) {
        pips += Math.abs(state.points[i]) * (24 - i);
      }
    }
  }
  return pips;
}

export function canBearOff(
  state: Pick<GamaoGameState, 'points' | 'bar'>,
  color: GamaoColor
): boolean {
  if (color === 'w') {
    if (state.bar.w > 0) return false;
    for (let i = 6; i < 24; i++) {
      if (state.points[i] > 0) return false;
    }
    return true;
  }
  if (state.bar.b > 0) return false;
  for (let i = 0; i < 18; i++) {
    if (state.points[i] < 0) return false;
  }
  return true;
}

function isTargetOpen(points: number[], index: number, color: GamaoColor): boolean {
  if (index < 0 || index > 23) return false;
  return color === 'w' ? points[index] >= -1 : points[index] <= 1;
}

/**
 * Generates raw single-die candidate moves without looking ahead for max-dice constraint.
 */
export function getRawMovesForDie(
  board: Pick<GamaoGameState, 'points' | 'bar' | 'off'>,
  color: GamaoColor,
  die: number
): GamaoMove[] {
  const moves: GamaoMove[] = [];

  if (board.bar[color] > 0) {
    const entryIndex = color === 'w' ? 24 - die : die - 1;
    if (isTargetOpen(board.points, entryIndex, color)) {
      const isHit =
        color === 'w' ? board.points[entryIndex] === -1 : board.points[entryIndex] === 1;
      moves.push({ from: 'bar', to: entryIndex, die, isHit });
    }
    return moves;
  }

  const bearOffAllowed = canBearOff(board, color);

  if (color === 'w') {
    // Check if there is any white checker above a given home index
    for (let from = 23; from >= 0; from--) {
      if (board.points[from] <= 0) continue;
      const to = from - die;
      if (to >= 0) {
        if (isTargetOpen(board.points, to, 'w')) {
          moves.push({ from, to, die, isHit: board.points[to] === -1 });
        }
      } else if (bearOffAllowed) {
        if (to === -1) {
          moves.push({ from, to: 'off', die, isHit: false });
        } else {
          let hasHigher = false;
          for (let j = from + 1; j <= 5; j++) {
            if (board.points[j] > 0) {
              hasHigher = true;
              break;
            }
          }
          if (!hasHigher) {
            moves.push({ from, to: 'off', die, isHit: false });
          }
        }
      }
    }
  } else {
    for (let from = 0; from < 24; from++) {
      if (board.points[from] >= 0) continue;
      const to = from + die;
      if (to <= 23) {
        if (isTargetOpen(board.points, to, 'b')) {
          moves.push({ from, to, die, isHit: board.points[to] === 1 });
        }
      } else if (bearOffAllowed) {
        if (to === 24) {
          moves.push({ from, to: 'off', die, isHit: false });
        } else {
          let hasHigher = false;
          for (let j = 18; j < from; j++) {
            if (board.points[j] < 0) {
              hasHigher = true;
              break;
            }
          }
          if (!hasHigher) {
            moves.push({ from, to: 'off', die, isHit: false });
          }
        }
      }
    }
  }

  return moves;
}

export function applySubMoveToBoard(
  board: Pick<GamaoGameState, 'points' | 'bar' | 'off'>,
  color: GamaoColor,
  move: GamaoMove
): {
  points: number[];
  bar: { w: number; b: number };
  off: { w: number; b: number };
} {
  const next = cloneBoard(board);
  const delta = color === 'w' ? 1 : -1;
  const opp = otherGamaoColor(color);

  if (move.from === 'bar') {
    next.bar[color] = Math.max(0, next.bar[color] - 1);
  } else {
    next.points[move.from] -= delta;
  }

  if (move.to === 'off') {
    next.off[color] += 1;
  } else {
    const isBlotHit = color === 'w' ? next.points[move.to] === -1 : next.points[move.to] === 1;
    if (isBlotHit) {
      next.points[move.to] = delta;
      next.bar[opp] += 1;
    } else {
      next.points[move.to] += delta;
    }
  }

  return next;
}

function boardSignature(board: {
  points: number[];
  bar: { w: number; b: number };
  off: { w: number; b: number };
}): string {
  return `${board.bar.w},${board.bar.b}|${board.off.w},${board.off.b}|${board.points.join(',')}`;
}

export interface LegalTurnSequence {
  moves: GamaoMove[];
  resultingBoard: {
    points: number[];
    bar: { w: number; b: number };
    off: { w: number; b: number };
  };
  signature: string;
}

/**
 * Generates all strictly legal full-turn sequences given current board and remainingDice.
 * Automatically enforces Backgammon's maximum-dice rule and larger-die priority rule.
 */
export function getLegalTurnSequences(
  board: Pick<GamaoGameState, 'points' | 'bar' | 'off'>,
  color: GamaoColor,
  remainingDice: number[]
): LegalTurnSequence[] {
  if (remainingDice.length === 0) {
    return [
      {
        moves: [],
        resultingBoard: cloneBoard(board),
        signature: boardSignature(board),
      },
    ];
  }

  const allPaths: Array<{
    moves: GamaoMove[];
    board: {
      points: number[];
      bar: { w: number; b: number };
      off: { w: number; b: number };
    };
  }> = [];

  const seenAtDepth = new Set<string>();

  function dfs(
    curBoard: {
      points: number[];
      bar: { w: number; b: number };
      off: { w: number; b: number };
    },
    diceLeft: number[],
    path: GamaoMove[]
  ) {
    // Try unique die values at this step
    const triedDice = new Set<number>();
    let extended = false;

    for (let i = 0; i < diceLeft.length; i++) {
      const die = diceLeft[i];
      if (triedDice.has(die)) continue;
      triedDice.add(die);

      const subMoves = getRawMovesForDie(curBoard, color, die);
      if (subMoves.length === 0) continue;

      const nextDice = diceLeft.slice(0, i).concat(diceLeft.slice(i + 1));

      for (const mv of subMoves) {
        const nextBoard = applySubMoveToBoard(curBoard, color, mv);
        const sigKey = `${nextDice.slice().sort().join(',')}:${boardSignature(nextBoard)}`;
        if (seenAtDepth.has(sigKey)) continue;
        seenAtDepth.add(sigKey);

        extended = true;
        if (nextBoard.off[color] === 15 || nextDice.length === 0) {
          allPaths.push({ moves: [...path, mv], board: nextBoard });
        } else {
          dfs(nextBoard, nextDice, [...path, mv]);
        }
      }
    }

    if (!extended && path.length > 0) {
      allPaths.push({ moves: path, board: curBoard });
    }
  }

  dfs(cloneBoard(board), remainingDice, []);

  if (allPaths.length === 0) {
    return [];
  }

  // Enforce maximum number of dice used
  const maxLen = Math.max(...allPaths.map((p) => p.moves.length));
  let filtered = allPaths.filter((p) => p.moves.length === maxLen);

  // If maxLen === 1 and two distinct dice were available, enforce playing the larger die
  if (maxLen === 1 && remainingDice.length === 2 && remainingDice[0] !== remainingDice[1]) {
    const maxDie = Math.max(remainingDice[0], remainingDice[1]);
    const hasMaxDie = filtered.some((p) => p.moves[0].die === maxDie);
    if (hasMaxDie) {
      filtered = filtered.filter((p) => p.moves[0].die === maxDie);
    }
  }

  // Deduplicate by final resulting board signature
  const uniqueMap = new Map<string, LegalTurnSequence>();
  for (const p of filtered) {
    const sig = boardSignature(p.board);
    if (!uniqueMap.has(sig)) {
      uniqueMap.set(sig, {
        moves: p.moves,
        resultingBoard: p.board,
        signature: sig,
      });
    }
  }

  return Array.from(uniqueMap.values());
}

/**
 * Returns the legal immediate single-die sub-moves from the current GamaoGameState
 * that are guaranteed to allow completing the maximum possible dice usage.
 */
export function getLegalSubMoves(state: GamaoGameState): GamaoMove[] {
  if (state.winner || !state.dice || state.remainingDice.length === 0) return [];
  const sequences = getLegalTurnSequences(state, state.turn, state.remainingDice);
  if (sequences.length === 0) return [];

  const seen = new Set<string>();
  const validFirstMoves: GamaoMove[] = [];
  for (const seq of sequences) {
    const first = seq.moves[0];
    if (!first) continue;
    const key = `${first.from}->${first.to}:${first.die}`;
    if (!seen.has(key)) {
      seen.add(key);
      validFirstMoves.push(first);
    }
  }
  return validFirstMoves;
}

export function formatGamaoMove(m: GamaoMove): string {
  const fromStr = m.from === 'bar' ? 'Barra' : String(m.from + 1);
  const toStr = m.to === 'off' ? 'Fora' : String(m.to + 1);
  return `${fromStr}→${toStr}${m.isHit ? '*' : ''}`;
}

export function formatGamaoSequence(moves: GamaoMove[]): string {
  if (moves.length === 0) return 'Sem lance possível';
  return moves.map(formatGamaoMove).join(' · ');
}

export function computeWinOutcome(
  board: Pick<GamaoGameState, 'points' | 'bar' | 'off'>,
  winner: GamaoColor
): { multiplier: 1 | 2 | 3; reason: string } {
  const loser = otherGamaoColor(winner);
  if (board.off[loser] > 0) {
    return { multiplier: 1, reason: 'Vitória simples (1 pt)' };
  }
  // Check if loser has checker on bar or inside winner's home board
  let hasInWinnerHome = board.bar[loser] > 0;
  if (!hasInWinnerHome) {
    if (winner === 'w') {
      // White home: indices 0..5
      for (let i = 0; i <= 5; i++) {
        if (board.points[i] < 0) {
          hasInWinnerHome = true;
          break;
        }
      }
    } else {
      // Black home: indices 18..23
      for (let i = 18; i <= 23; i++) {
        if (board.points[i] > 0) {
          hasInWinnerHome = true;
          break;
        }
      }
    }
  }
  if (hasInWinnerHome) {
    return { multiplier: 3, reason: 'Backgammon! Vitória tripla (3 pts)' };
  }
  return { multiplier: 2, reason: 'Gamão! Vitória dupla (2 pts)' };
}

/**
 * Heuristic board evaluator returning 0..100 score from White's perspective.
 * Combines Pip Race, Anchors/Made Points, Primes, Blot Safety, Bar Advantage & Bear-Off.
 */
export function evaluateGamaoBoard(
  board: Pick<GamaoGameState, 'points' | 'bar' | 'off'>,
  perspective: GamaoColor = 'w'
): number {
  if (board.off.w === 15) return perspective === 'w' ? 100 : 0;
  if (board.off.b === 15) return perspective === 'w' ? 0 : 100;

  const pipW = getPipCount(board, 'w');
  const pipB = getPipCount(board, 'b');

  // Determine whether it's a pure non-contact race
  let furthestWhite = -1;
  let furthestBlack = 24;
  for (let i = 0; i < 24; i++) {
    if (board.points[i] > 0 && i > furthestWhite) furthestWhite = i;
    if (board.points[i] < 0 && i < furthestBlack) furthestBlack = i;
  }
  if (board.bar.w > 0) furthestWhite = 24;
  if (board.bar.b > 0) furthestBlack = -1;
  const isPureRace = furthestWhite < furthestBlack;

  // Pip race edge (positive favors White)
  let whiteScore = (pipB - pipW) * (isPureRace ? 1.45 : 0.65);

  // Checkers on bar
  whiteScore += board.bar.b * 20;
  whiteScore -= board.bar.w * 20;

  // Checkers borne off
  whiteScore += board.off.w * 7.5;
  whiteScore -= board.off.b * 7.5;

  if (!isPureRace) {
    let wConsecutive = 0;
    let bConsecutive = 0;
    let wBestPrime = 0;
    let bBestPrime = 0;

    for (let i = 0; i < 24; i++) {
      const cnt = board.points[i];
      if (cnt >= 2) {
        wConsecutive++;
        if (wConsecutive > wBestPrime) wBestPrime = wConsecutive;
        bConsecutive = 0;
        // Home board made points (especially 5, 4, 3, 6) are super valuable
        if (i <= 5) whiteScore += 8.5;
        else if (i <= 11) whiteScore += 4.5;
        else if (i >= 18) whiteScore += 6.5; // High anchor inside opponent home
        else whiteScore += 2;
      } else if (cnt <= -2) {
        bConsecutive++;
        if (bConsecutive > bBestPrime) bBestPrime = bConsecutive;
        wConsecutive = 0;
        if (i >= 18) whiteScore -= 8.5;
        else if (i >= 12) whiteScore -= 4.5;
        else if (i <= 5) whiteScore -= 6.5;
        else whiteScore -= 2;
      } else {
        wConsecutive = 0;
        bConsecutive = 0;
        if (cnt === 1) {
          // Blot penalty weighted by how close to opponent or inside home
          whiteScore -= i <= 5 ? 9.5 : i <= 11 ? 6.5 : 3.5;
        } else if (cnt === -1) {
          whiteScore += i >= 18 ? 9.5 : i >= 12 ? 6.5 : 3.5;
        }
      }
    }

    if (wBestPrime >= 4) whiteScore += wBestPrime * 5;
    if (bBestPrime >= 4) whiteScore -= bBestPrime * 5;
  }

  // Convert advantage into bounded 5..95 probability
  const whiteProb = Math.round(50 + 45 * Math.tanh(whiteScore / 58));
  const clamped = Math.max(5, Math.min(95, whiteProb));
  return perspective === 'w' ? clamped : 100 - clamped;
}

export function startGamaoTurnRoll(state: GamaoGameState): GamaoGameState {
  if (state.winner || state.dice) return state;
  const dice = rollGamaoDice();
  return {
    ...state,
    dice,
    remainingDice: expandDice(dice),
    turnMoves: [],
  };
}

export function applySingleSubMove(
  state: GamaoGameState,
  move: GamaoMove
): GamaoGameState | null {
  if (state.winner || !state.dice) return null;
  const dieIdx = state.remainingDice.indexOf(move.die);
  if (dieIdx === -1) return null;

  const nextBoard = applySubMoveToBoard(state, state.turn, move);
  const nextDice = state.remainingDice
    .slice(0, dieIdx)
    .concat(state.remainingDice.slice(dieIdx + 1));

  let winner: GamaoColor | null = null;
  let winMultiplier: 1 | 2 | 3 = 1;
  let resultReason = '';
  if (nextBoard.off[state.turn] === 15) {
    winner = state.turn;
    const outcome = computeWinOutcome(nextBoard, state.turn);
    winMultiplier = outcome.multiplier;
    resultReason = outcome.reason;
  }

  return {
    ...state,
    points: nextBoard.points,
    bar: nextBoard.bar,
    off: nextBoard.off,
    remainingDice: winner ? [] : nextDice,
    turnMoves: [...state.turnMoves, move],
    winner,
    winMultiplier,
    resultReason,
  };
}

export function buildGamaoSnapshot(state: GamaoGameState): GamaoStudySnapshot {
  return {
    points: [...state.points],
    bar: { w: state.bar.w, b: state.bar.b },
    off: { w: state.off.w, b: state.off.b },
    turn: state.turn,
    dice: state.dice ? [...state.dice] as [number, number] : null,
    turnNumber: state.turnNumber,
  };
}

export function analyzeGamaoPosition(
  state: GamaoGameState,
  perspective?: GamaoColor
): GamaoRecommendation | null {
  if (state.winner || !state.dice || state.remainingDice.length === 0) return null;
  const color = state.turn;
  const sequences = getLegalTurnSequences(state, color, state.remainingDice);
  if (sequences.length === 0) {
    return {
      moves: [],
      actionLabel: 'Sem lances possíveis (passar)',
      evalScore: evaluateGamaoBoard(state, perspective || color),
      explanation: 'Todas as casas de saída ou entrada estão bloqueadas pelo adversário.',
    };
  }

  let bestSeq = sequences[0];
  let bestScore = -1;

  for (const seq of sequences) {
    const score = evaluateGamaoBoard(seq.resultingBoard, color);
    if (score > bestScore) {
      bestScore = score;
      bestSeq = seq;
    }
  }

  const hits = bestSeq.moves.filter((m) => m.isHit).length;
  const bearOffs = bestSeq.moves.filter((m) => m.to === 'off').length;
  const barEntries = bestSeq.moves.filter((m) => m.from === 'bar').length;

  let explanation = 'Equilibra avanço na corrida (pips) com segurança das pedras.';
  if (hits > 0) {
    explanation = 'Captura pedra solitária do adversário enviando-a para a barra central.';
  } else if (barEntries > 0) {
    explanation = 'Reentra com segurança da barra evitando ficar preso atrás de barreiras.';
  } else if (bearOffs > 0) {
    explanation = 'Acelera o recolhimento na casa interna para fechar a corrida.';
  } else {
    // Check if it creates a made point (2+ checkers)
    const madePoints = bestSeq.moves.some(
      (m) => typeof m.to === 'number' && Math.abs(bestSeq.resultingBoard.points[m.to]) >= 2
    );
    if (madePoints) {
      explanation = 'Fecha ponto seguro com 2+ pedras, fortalecendo sua barreira contra o rival.';
    }
  }

  const evalPerspective = evaluateGamaoBoard(bestSeq.resultingBoard, perspective || color);

  return {
    moves: bestSeq.moves,
    actionLabel: formatGamaoSequence(bestSeq.moves),
    evalScore: evalPerspective,
    explanation,
  };
}

export function evaluateGamaoTurn(params: {
  boardBeforeTurn: Pick<GamaoGameState, 'points' | 'bar' | 'off'>;
  dice: [number, number];
  stateAfterTurn: GamaoGameState;
  side: GamaoColor;
  movesPlayed: GamaoMove[];
  turnNumber: number;
}): Omit<GamaoAnalyzedTurn, 'stepNumber'> {
  const { boardBeforeTurn, dice, stateAfterTurn, side, movesPlayed, turnNumber } = params;
  const allDice = expandDice(dice);
  const sequences = getLegalTurnSequences(boardBeforeTurn, side, allDice);

  const actionLabel = formatGamaoSequence(movesPlayed);
  const diceLabel = `${dice[0]}-${dice[1]}`;
  const evalWhiteAfter = evaluateGamaoBoard(stateAfterTurn, 'w');

  if (sequences.length === 0) {
    return {
      turnNumber,
      side,
      diceLabel,
      actionLabel: 'Passou (sem lances)',
      evalScore: evalWhiteAfter,
      classification: 'good',
      bestActionLabel: 'Passou (bloqueado)',
      comment: `Com ${diceLabel}, não havia casas abertas para mover.`,
      snapshot: buildGamaoSnapshot(stateAfterTurn),
    };
  }

  let bestSeq = sequences[0];
  let bestScore = -1;
  for (const seq of sequences) {
    const sc = evaluateGamaoBoard(seq.resultingBoard, side);
    if (sc > bestScore) {
      bestScore = sc;
      bestSeq = seq;
    }
  }

  const playedScore = evaluateGamaoBoard(stateAfterTurn, side);
  const loss = Math.max(0, bestScore - playedScore);
  const bestLabel = formatGamaoSequence(bestSeq.moves);

  let classification: MoveClassification = 'good';
  let comment = '';

  const hadHit = movesPlayed.some((m) => m.isHit);
  const isOptimal = boardSignature(stateAfterTurn) === bestSeq.signature || loss <= 1;

  if (isOptimal && (hadHit || sequences.length >= 6)) {
    classification = 'brilliant';
    comment = hadHit
      ? `Jogada excelente (${diceLabel})! Capturou peça adversária maximizando sua vantagem.`
      : `Escolha ótima para ${diceLabel}: melhor controle posicional e corrida de pips.`;
  } else if (loss <= 3) {
    classification = 'excellent';
    comment = `Ótimo aproveitamento dos dados ${diceLabel}.`;
  } else if (loss <= 7) {
    classification = 'good';
    comment = `Lance sólido com ${diceLabel}. Alternativa forte: ${bestLabel}.`;
  } else if (loss <= 13) {
    classification = 'inaccuracy';
    comment = `Imprecisão leve: ${bestLabel} deixaria menos pedras expostas ou ganharia mais terreno.`;
  } else if (loss <= 22) {
    classification = 'mistake';
    comment = `Erro tático: havia um lance bem mais seguro ou agressivo (${bestLabel}).`;
  } else {
    classification = 'blunder';
    comment = `Erro grave: expôs pedra ou desperdiçou captura/bloqueio importante. Melhor era ${bestLabel}.`;
  }

  return {
    turnNumber,
    side,
    diceLabel,
    actionLabel,
    evalScore: evalWhiteAfter,
    classification,
    bestActionLabel: bestLabel,
    comment,
    snapshot: buildGamaoSnapshot(stateAfterTurn),
  };
}

export function pickGamaoAiTurn(
  board: Pick<GamaoGameState, 'points' | 'bar' | 'off'>,
  color: GamaoColor,
  dice: [number, number],
  difficulty: DifficultyLevel
): GamaoMove[] {
  const sequences = getLegalTurnSequences(board, color, expandDice(dice));
  if (sequences.length === 0) return [];
  if (sequences.length === 1) return sequences[0].moves;

  const ranked = sequences
    .map((seq) => ({
      seq,
      score: evaluateGamaoBoard(seq.resultingBoard, color),
    }))
    .sort((a, b) => b.score - a.score);

  if (difficulty === 'master') {
    return ranked[0].seq.moves;
  }
  if (difficulty === 'advanced') {
    const pool = ranked.slice(0, Math.min(2, ranked.length));
    return (Math.random() < 0.8 ? pool[0] : pool[pool.length - 1]).seq.moves;
  }
  if (difficulty === 'intermediate') {
    const pool = ranked.slice(0, Math.min(4, ranked.length));
    return pool[Math.floor(Math.random() * pool.length)].seq.moves;
  }
  // beginner
  const idx = Math.floor(Math.random() * Math.min(8, ranked.length));
  return ranked[idx].seq.moves;
}

export function computeGamaoAccuracy(history: GamaoAnalyzedTurn[], side: GamaoColor): number {
  const relevant = history.filter((h) => h.side === side);
  if (relevant.length === 0) return 100;
  const weights: Record<MoveClassification, number> = {
    brilliant: 100,
    excellent: 96,
    good: 87,
    book: 95,
    inaccuracy: 70,
    mistake: 45,
    blunder: 15,
  };
  const sum = relevant.reduce((acc, s) => acc + (weights[s.classification] ?? 85), 0);
  return Math.round(sum / relevant.length);
}
