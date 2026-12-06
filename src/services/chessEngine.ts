import { Chess, type Move, type PieceSymbol } from 'chess.js';
import type {
  AnalyzedMove,
  DifficultyLevel,
  EngineRecommendation,
  MoveClassification,
} from '../types/chess';

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from White's perspective (rank 8 at index 0 -> rank 1 at index 7)
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 27, 27, 10, 5, 5],
  [0, 0, 0, 24, 24, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -22, -22, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 12, 16, 16, 12, 0, -30],
  [-30, 6, 16, 22, 22, 16, 6, -30],
  [-30, 0, 16, 22, 22, 16, 0, -30],
  [-30, 6, 12, 16, 16, 12, 6, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 8, 12, 12, 8, 0, -10],
  [-10, 6, 6, 14, 14, 6, 6, -10],
  [-10, 0, 12, 14, 14, 12, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 6, 0, 0, 0, 0, 6, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const ROOK_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [8, 14, 14, 14, 14, 14, 14, 8],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [0, 0, 4, 8, 8, 4, 0, 0],
];

const QUEEN_PST = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 5, 5, 5, 0, -10],
  [-5, 0, 5, 5, 5, 5, 0, -5],
  [0, 0, 5, 5, 5, 5, 0, -5],
  [-10, 5, 5, 5, 5, 5, 0, -10],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

const KING_MID_PST = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 32, 10, 0, 0, 10, 32, 20],
];

const KING_END_PST = [
  [-50, -40, -30, -20, -20, -30, -40, -50],
  [-30, -20, -10, 0, 0, -10, -20, -30],
  [-30, -10, 20, 30, 30, 20, -10, -30],
  [-30, -10, 30, 40, 40, 30, -10, -30],
  [-30, -10, 30, 40, 40, 30, -10, -30],
  [-30, -10, 20, 30, 30, 20, -10, -30],
  [-30, -30, 0, 0, 0, 0, -30, -30],
  [-50, -30, -30, -30, -30, -30, -30, -50],
];

const PST_MAP: Record<PieceSymbol, number[][]> = {
  p: PAWN_PST,
  n: KNIGHT_PST,
  b: BISHOP_PST,
  r: ROOK_PST,
  q: QUEEN_PST,
  k: KING_MID_PST,
};

const PIECE_NAMES_PT: Record<PieceSymbol, string> = {
  p: 'Peão',
  n: 'Cavalo',
  b: 'Bispo',
  r: 'Torre',
  q: 'Dama',
  k: 'Rei',
};

interface SearchBudget {
  count: number;
  maxNodes: number;
  deadline: number;
  aborted: boolean;
}

// Small bounded cache so repeated FEN evaluations (e.g. Learning -> Player move check) are instant
const evalCache = new Map<string, Array<{ move: Move; evalCp: number }>>();
const MAX_CACHE_ENTRIES = 64;

function cacheSet(key: string, val: Array<{ move: Move; evalCp: number }>): void {
  if (evalCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = evalCache.keys().next().value;
    if (firstKey !== undefined) evalCache.delete(firstKey);
  }
  evalCache.set(key, val);
}

/**
 * Pure board-array evaluation in centipawns from White's perspective.
 * Does NOT call chess.isCheckmate()/isDraw()/moves(), so it runs in ~2 microseconds.
 */
function fastStaticEval(chess: Chess): number {
  const board = chess.board();
  let whiteMaterial = 0;
  let blackMaterial = 0;
  let whiteBishops = 0;
  let blackBishops = 0;
  let score = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const val = PIECE_VALUES[piece.type];
      if (piece.type !== 'k') {
        if (piece.color === 'w') whiteMaterial += val;
        else blackMaterial += val;
      }
      if (piece.type === 'b') {
        if (piece.color === 'w') whiteBishops++;
        else blackBishops++;
      }
    }
  }

  const isEndgame = whiteMaterial <= 1300 && blackMaterial <= 1300;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;

      const baseVal = PIECE_VALUES[piece.type];
      const table =
        piece.type === 'k'
          ? isEndgame
            ? KING_END_PST
            : KING_MID_PST
          : PST_MAP[piece.type];

      const rowIdx = piece.color === 'w' ? r : 7 - r;
      const pstBonus = table[rowIdx][c];

      if (piece.color === 'w') {
        score += baseVal + pstBonus;
      } else {
        score -= baseVal + pstBonus;
      }
    }
  }

  if (whiteBishops >= 2) score += 35;
  if (blackBishops >= 2) score -= 35;

  return score;
}

/**
 * Full public static board evaluation in centipawns from White's perspective (+ = White advantage).
 */
export function evaluatePosition(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -99900 : 99900;
  }
  if (
    chess.isInsufficientMaterial() ||
    chess.isThreefoldRepetition() ||
    chess.isStalemate()
  ) {
    return 0;
  }
  let score = fastStaticEval(chess);
  if (chess.inCheck()) {
    score += chess.turn() === 'w' ? -25 : 25;
  }
  return score;
}

function scoreMoveForOrdering(m: Move): number {
  let s = 0;
  if (m.captured) s += 10 * PIECE_VALUES[m.captured] - PIECE_VALUES[m.piece];
  if (m.promotion) s += PIECE_VALUES[m.promotion];
  if (m.san.includes('+')) s += 45;
  if (m.flags.includes('k') || m.flags.includes('q')) s += 35;
  if (m.to === 'd4' || m.to === 'd5' || m.to === 'e4' || m.to === 'e5') s += 12;
  return s;
}

function orderMoves(moves: Move[]): Move[] {
  if (moves.length <= 1) return moves;
  const decorated = moves.map((m) => ({ m, s: scoreMoveForOrdering(m) }));
  decorated.sort((a, b) => b.s - a.s);
  return decorated.map((d) => d.m);
}

function isBudgetExceeded(budget: SearchBudget): boolean {
  if (budget.aborted) return true;
  if (budget.count >= budget.maxNodes) {
    budget.aborted = true;
    return true;
  }
  // Check wall-clock every 64 nodes to keep overhead near zero
  if ((budget.count & 63) === 0 && Date.now() >= budget.deadline) {
    budget.aborted = true;
    return true;
  }
  return false;
}

function quiescence(
  chess: Chess,
  alpha: number,
  beta: number,
  maximizing: boolean,
  qDepth: number,
  budget: SearchBudget
): number {
  budget.count++;
  const standPat = fastStaticEval(chess);
  if (qDepth <= 0 || isBudgetExceeded(budget)) {
    return standPat;
  }

  if (maximizing) {
    if (standPat >= beta) return beta;
    if (alpha < standPat) alpha = standPat;

    const captures = orderMoves(
      chess.moves({ verbose: true }).filter((m) => m.captured || m.promotion)
    );
    for (const move of captures) {
      if (isBudgetExceeded(budget)) break;
      chess.move(move);
      const score = quiescence(chess, alpha, beta, false, qDepth - 1, budget);
      chess.undo();
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  } else {
    if (standPat <= alpha) return alpha;
    if (beta > standPat) beta = standPat;

    const captures = orderMoves(
      chess.moves({ verbose: true }).filter((m) => m.captured || m.promotion)
    );
    for (const move of captures) {
      if (isBudgetExceeded(budget)) break;
      chess.move(move);
      const score = quiescence(chess, alpha, beta, true, qDepth - 1, budget);
      chess.undo();
      if (score <= alpha) return alpha;
      if (score < beta) beta = score;
    }
    return beta;
  }
}

function alphaBeta(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  budget: SearchBudget
): number {
  budget.count++;
  if (isBudgetExceeded(budget)) {
    return fastStaticEval(chess);
  }

  // Fast draw check without move generation
  if (chess.isInsufficientMaterial() || chess.isThreefoldRepetition()) {
    return 0;
  }

  if (depth <= 0) {
    return quiescence(chess, alpha, beta, maximizing, 2, budget);
  }

  const rawMoves = chess.moves({ verbose: true });
  if (rawMoves.length === 0) {
    if (chess.inCheck()) {
      // Checkmate — prefer faster mates
      return maximizing ? -99900 - depth * 10 : 99900 + depth * 10;
    }
    // Stalemate
    return 0;
  }

  const moves = orderMoves(rawMoves);

  if (maximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const ev = alphaBeta(chess, depth - 1, alpha, beta, false, budget);
      chess.undo();
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha || budget.aborted) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      chess.move(move);
      const ev = alphaBeta(chess, depth - 1, alpha, beta, true, budget);
      chess.undo();
      if (ev < minEval) minEval = ev;
      if (ev < beta) beta = ev;
      if (beta <= alpha || budget.aborted) break;
    }
    return minEval;
  }
}

export function getBestMoves(
  fen: string,
  depth = 3,
  maxNodes = 6500,
  maxTimeMs = 140
): Array<{ move: Move; evalCp: number }> {
  const cacheKey = `${fen}|d${depth}`;
  const cached = evalCache.get(cacheKey);
  if (cached) return cached;

  const chess = new Chess(fen);
  const legalMoves = orderMoves(chess.moves({ verbose: true }));
  if (legalMoves.length === 0) return [];

  const maximizing = chess.turn() === 'w';
  const budget: SearchBudget = {
    count: 0,
    maxNodes,
    deadline: Date.now() + maxTimeMs,
    aborted: false,
  };

  let alpha = -Infinity;
  let beta = Infinity;
  const scored: Array<{ move: Move; evalCp: number }> = [];

  for (let i = 0; i < legalMoves.length; i++) {
    const move = legalMoves[i];
    chess.move(move);

    let evalCp: number;
    if (budget.aborted || Date.now() >= budget.deadline) {
      // Fallback fast static evaluation for remaining moves if time budget ran out
      evalCp = fastStaticEval(chess);
    } else {
      evalCp = alphaBeta(
        chess,
        Math.max(0, depth - 1),
        alpha,
        beta,
        !maximizing,
        budget
      );
      if (maximizing) {
        if (evalCp > alpha) alpha = evalCp;
      } else {
        if (evalCp < beta) beta = evalCp;
      }
    }

    chess.undo();
    scored.push({ move, evalCp });
  }

  scored.sort((a, b) => (maximizing ? b.evalCp - a.evalCp : a.evalCp - b.evalCp));
  cacheSet(cacheKey, scored);
  return scored;
}

export function pickEngineMove(fen: string, difficulty: DifficultyLevel): Move | null {
  const depthMap: Record<DifficultyLevel, number> = {
    beginner: 1,
    intermediate: 2,
    advanced: 3,
    master: 3,
  };
  const nodesMap: Record<DifficultyLevel, number> = {
    beginner: 600,
    intermediate: 2200,
    advanced: 5500,
    master: 8500,
  };
  const timeMap: Record<DifficultyLevel, number> = {
    beginner: 30,
    intermediate: 70,
    advanced: 150,
    master: 220,
  };

  const ranked = getBestMoves(
    fen,
    depthMap[difficulty],
    nodesMap[difficulty],
    timeMap[difficulty]
  );
  if (ranked.length === 0) return null;

  if (difficulty === 'beginner') {
    const pool = ranked.slice(0, Math.min(5, ranked.length));
    return pool[Math.floor(Math.random() * pool.length)].move;
  }
  if (difficulty === 'intermediate') {
    const pool = ranked.slice(0, Math.min(2, ranked.length));
    const idx = Math.random() < 0.72 ? 0 : Math.min(1, pool.length - 1);
    return pool[idx].move;
  }
  if (difficulty === 'advanced') {
    const topEval = ranked[0].evalCp;
    const close = ranked.filter((r) => Math.abs(r.evalCp - topEval) <= 25);
    return close[Math.floor(Math.random() * close.length)].move;
  }
  return ranked[0].move;
}

function describeMoveReasoningPt(move: Move, isMate: boolean): string {
  if (isMate || move.san.includes('#')) {
    return `Aplica xeque-mate com ${move.san}!`;
  }
  const reasons: string[] = [];
  if (move.san.includes('+')) reasons.push('aplica xeque no rei adversário');
  if (move.captured) {
    reasons.push(`captura ${PIECE_NAMES_PT[move.captured].toLowerCase()} em ${move.to}`);
  }
  if (move.isKingsideCastle() || move.isQueensideCastle()) {
    reasons.push('protege o rei com o roque e ativa a torre');
  }
  if (move.promotion) {
    reasons.push(`promove o peão a ${PIECE_NAMES_PT[move.promotion]}`);
  }
  if (['d4', 'd5', 'e4', 'e5'].includes(move.to) && reasons.length === 0) {
    reasons.push(`ocupa e controla o centro em ${move.to}`);
  }
  if (['n', 'b'].includes(move.piece) && ['1', '8'].includes(move.from[1]) && reasons.length === 0) {
    reasons.push(`desenvolve ${PIECE_NAMES_PT[move.piece].toLowerCase()} para casa ativa (${move.to})`);
  }
  if (reasons.length === 0) {
    reasons.push(`melhora a coordenação de ${PIECE_NAMES_PT[move.piece].toLowerCase()} em ${move.to}`);
  }
  const joined = reasons.join(' e ');
  return joined.charAt(0).toUpperCase() + joined.slice(1) + '.';
}

export function analyzePositionForLearning(fen: string): EngineRecommendation | null {
  const scored = getBestMoves(fen, 3, 5000, 110);
  if (scored.length === 0) return null;

  const best = scored[0];
  const isMate = Math.abs(best.evalCp) > 90000;
  const mateIn = isMate
    ? Math.max(1, Math.ceil((99950 - Math.abs(best.evalCp)) / 10))
    : undefined;

  return {
    bestMoveSan: best.move.san,
    from: best.move.from,
    to: best.move.to,
    promotion: best.move.promotion,
    evalCp: best.evalCp,
    mateIn,
    explanation: describeMoveReasoningPt(best.move, isMate),
    topLines: scored.slice(0, 3).map((s) => ({
      san: s.move.san,
      from: s.move.from,
      to: s.move.to,
      evalCp: s.evalCp,
    })),
  };
}

export function evaluatePlayedMove(
  fenBefore: string,
  playedMove: Move,
  fenAfter: string
): AnalyzedMove {
  const chessBefore = new Chess(fenBefore);
  const moverColor = chessBefore.turn();
  // Reuse depth-3 cached analysis if available (e.g. from Learning Mode), otherwise fast depth-2 search
  const topBefore =
    evalCache.get(`${fenBefore}|d3`) || getBestMoves(fenBefore, 2, 2200, 50);

  const bestEntry = topBefore[0];
  const bestEval = bestEntry ? bestEntry.evalCp : 0;
  const bestSan = bestEntry ? bestEntry.move.san : playedMove.san;

  const playedEntry = topBefore.find(
    (item) =>
      item.move.from === playedMove.from &&
      item.move.to === playedMove.to &&
      item.move.promotion === playedMove.promotion
  );

  let playedEval = playedEntry ? playedEntry.evalCp : evaluatePosition(new Chess(fenAfter));
  if (!playedEntry) {
    const afterChess = new Chess(fenAfter);
    if (afterChess.isCheckmate()) {
      playedEval = moverColor === 'w' ? 99900 : -99900;
    }
  }

  // Centipawn loss from mover's perspective
  const cpLossRaw = moverColor === 'w' ? bestEval - playedEval : playedEval - bestEval;
  const cpLoss = Math.max(0, cpLossRaw);

  let classification: MoveClassification = 'good';
  if (
    playedMove.san === bestSan &&
    (playedMove.captured || playedMove.san.includes('+') || playedMove.san.includes('#'))
  ) {
    classification = 'brilliant';
  } else if (cpLoss <= 15) {
    classification = 'excellent';
  } else if (cpLoss <= 45) {
    classification = 'good';
  } else if (cpLoss <= 110) {
    classification = 'inaccuracy';
  } else if (cpLoss <= 240) {
    classification = 'mistake';
  } else {
    classification = 'blunder';
  }

  let comment = '';
  if (playedMove.san.includes('#')) {
    classification = 'brilliant';
    comment = 'Xeque-mate decisivo! Finalização impecável da partida.';
  } else if (classification === 'brilliant') {
    comment = `Lance brilhante (${playedMove.san})! ${describeMoveReasoningPt(playedMove, false)}`;
  } else if (classification === 'excellent') {
    comment = `Excelente escolha! ${describeMoveReasoningPt(playedMove, false)}`;
  } else if (classification === 'good') {
    comment = `Bom lance sólido. ${bestSan !== playedMove.san ? `Alternativa principal era ${bestSan}.` : ''}`;
  } else if (classification === 'inaccuracy') {
    comment = `Imprecisão (?!). O lance ${bestSan} mantinha maior pressão posicional (${(cpLoss / 100).toFixed(1)} peões de vantagem cedida).`;
  } else if (classification === 'mistake') {
    comment = `Erro tático (?). Permite resposta forte do adversário. O melhor lance era ${bestSan}.`;
  } else {
    comment = `Erro grave (??)! Perde vantagem significativa ou deixa peça vulnerável. Recomendado: ${bestSan}.`;
  }

  return {
    san: playedMove.san,
    from: playedMove.from,
    to: playedMove.to,
    fenAfter,
    evalCp: playedEval,
    classification,
    bestMoveSan: bestSan,
    bestMoveFrom: bestEntry?.move.from,
    bestMoveTo: bestEntry?.move.to,
    comment,
    cpLoss,
  };
}

export function computeAccuracyFromMoves(
  moves: AnalyzedMove[],
  color: 'w' | 'b'
): number {
  const playerMoves = moves.filter((_, idx) => (idx % 2 === 0 ? 'w' : 'b') === color);
  if (playerMoves.length === 0) return 100;

  let totalScore = 0;
  for (const m of playerMoves) {
    const loss = m.cpLoss ?? 0;
    const moveAcc = Math.max(15, 100 * Math.exp(-0.004 * loss));
    totalScore += moveAcc;
  }
  return Math.round(totalScore / playerMoves.length);
}

export function formatEvalLabel(evalCp: number): string {
  if (Math.abs(evalCp) > 90000) {
    return evalCp > 0 ? '+Mate' : '-Mate';
  }
  const pawns = evalCp / 100;
  return pawns >= 0 ? `+${pawns.toFixed(1)}` : pawns.toFixed(1);
}
