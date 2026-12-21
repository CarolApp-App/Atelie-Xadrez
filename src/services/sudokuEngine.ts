import type { MoveClassification } from '../types/chess';
import {
  SUDOKU_DIFFICULTIES,
  type SudokuAnalyzedMove,
  type SudokuDifficulty,
  type SudokuDifficultyMeta,
  type SudokuGameState,
  type SudokuHint,
  type SudokuMode,
} from '../types/sudoku';

export function getDifficultyMeta(difficulty: SudokuDifficulty): SudokuDifficultyMeta {
  return (
    SUDOKU_DIFFICULTIES.find((d) => d.id === difficulty) || SUDOKU_DIFFICULTIES[0]
  );
}

export function boardStringToArray(board: string): number[] {
  const arr = new Array<number>(81);
  for (let i = 0; i < 81; i++) {
    const ch = board.charCodeAt(i) - 48;
    arr[i] = ch >= 1 && ch <= 9 ? ch : 0;
  }
  return arr;
}

export function boardArrayToString(arr: number[]): string {
  let s = '';
  for (let i = 0; i < 81; i++) {
    const v = arr[i];
    s += v >= 1 && v <= 9 ? String(v) : '0';
  }
  return s;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function isPlacementValid(grid: number[], index: number, digit: number): boolean {
  const row = Math.floor(index / 9);
  const col = index % 9;
  const rowStart = row * 9;
  for (let c = 0; c < 9; c++) {
    if (grid[rowStart + c] === digit) return false;
  }
  for (let r = 0; r < 9; r++) {
    if (grid[r * 9 + col] === digit) return false;
  }
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      if (grid[(boxRow + dr) * 9 + (boxCol + dc)] === digit) return false;
    }
  }
  return true;
}

function fillBox(grid: number[], boxStartRow: number, boxStartCol: number): void {
  const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  let k = 0;
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      grid[(boxStartRow + dr) * 9 + (boxStartCol + dc)] = digits[k++];
    }
  }
}

function solveRandomized(grid: number[]): boolean {
  // MRV heuristic (choose empty cell with fewest valid candidates) for speed
  let bestCell = -1;
  let bestCandidates: number[] = [];
  for (let i = 0; i < 81; i++) {
    if (grid[i] !== 0) continue;
    const cands: number[] = [];
    for (let d = 1; d <= 9; d++) {
      if (isPlacementValid(grid, i, d)) cands.push(d);
    }
    if (cands.length === 0) return false;
    if (bestCell === -1 || cands.length < bestCandidates.length) {
      bestCell = i;
      bestCandidates = cands;
      if (cands.length === 1) break;
    }
  }
  if (bestCell === -1) return true;

  const order = bestCandidates.length > 1 ? shuffle(bestCandidates) : bestCandidates;
  for (const d of order) {
    grid[bestCell] = d;
    if (solveRandomized(grid)) return true;
    grid[bestCell] = 0;
  }
  return false;
}

function countSolutions(grid: number[], limit = 2, budget = { steps: 0, maxSteps: 18000 }): number {
  if (budget.steps >= budget.maxSteps) return limit;
  budget.steps++;

  let bestCell = -1;
  let bestCandidates: number[] = [];
  for (let i = 0; i < 81; i++) {
    if (grid[i] !== 0) continue;
    const cands: number[] = [];
    for (let d = 1; d <= 9; d++) {
      if (isPlacementValid(grid, i, d)) cands.push(d);
    }
    if (cands.length === 0) return 0;
    if (bestCell === -1 || cands.length < bestCandidates.length) {
      bestCell = i;
      bestCandidates = cands;
      if (cands.length === 1) break;
    }
  }

  if (bestCell === -1) return 1;

  let count = 0;
  for (const d of bestCandidates) {
    grid[bestCell] = d;
    count += countSolutions(grid, limit - count, budget);
    grid[bestCell] = 0;
    if (count >= limit) return count;
    if (budget.steps >= budget.maxSteps) return limit;
  }
  return count;
}

export function generateSudokuPuzzle(difficulty: SudokuDifficulty): {
  puzzle: string;
  solution: string;
} {
  const meta = getDifficultyMeta(difficulty);
  const targetClues = meta.clues;

  // Build valid solved board
  const fullGrid = new Array<number>(81).fill(0);
  // Seed independent diagonal boxes for fast varied solutions
  fillBox(fullGrid, 0, 0);
  fillBox(fullGrid, 3, 3);
  fillBox(fullGrid, 6, 6);
  solveRandomized(fullGrid);

  const solutionStr = boardArrayToString(fullGrid);
  const puzzleGrid = [...fullGrid];
  const indices = shuffle(Array.from({ length: 81 }, (_, i) => i));

  let remainingClues = 81;
  // Remove cells symmetrically or randomly while preserving uniqueness
  for (const idx of indices) {
    if (remainingClues <= targetClues) break;
    if (puzzleGrid[idx] === 0) continue;

    const backup = puzzleGrid[idx];
    puzzleGrid[idx] = 0;

    // For Pro / Expert, ensure uniqueness strictly within budget; fall back gracefully if budget exceeded
    const testGrid = [...puzzleGrid];
    const sols = countSolutions(testGrid, 2, { steps: 0, maxSteps: 14000 });
    if (sols === 1) {
      remainingClues--;
    } else {
      puzzleGrid[idx] = backup;
    }
  }

  // If uniqueness budget prevented reaching target clues on very sparse levels (expert/pro),
  // perform one quick symmetric-free retry once to keep puzzles crisp and close to target.
  if (remainingClues > targetClues + 4 && (difficulty === 'expert' || difficulty === 'pro')) {
    const retryGrid = [...fullGrid];
    const retryIndices = shuffle(Array.from({ length: 81 }, (_, i) => i));
    let retryClues = 81;
    for (const idx of retryIndices) {
      if (retryClues <= targetClues) break;
      const backup = retryGrid[idx];
      retryGrid[idx] = 0;
      const sols = countSolutions([...retryGrid], 2, { steps: 0, maxSteps: 22000 });
      if (sols === 1) {
        retryClues--;
      } else {
        retryGrid[idx] = backup;
      }
    }
    if (retryClues < remainingClues) {
      return { puzzle: boardArrayToString(retryGrid), solution: solutionStr };
    }
  }

  return {
    puzzle: boardArrayToString(puzzleGrid),
    solution: solutionStr,
  };
}

export function createInitialSudokuGame(
  difficulty: SudokuDifficulty,
  mode: SudokuMode
): SudokuGameState {
  const { puzzle, solution } = generateSudokuPuzzle(difficulty);
  return {
    puzzle,
    solution,
    board: puzzle,
    notes: {},
    difficulty,
    mode,
    mistakes: 0,
    maxMistakes: mode === 'learning' ? 0 : 3,
    hintsUsed: 0,
    elapsedSec: 0,
    status: 'active',
    lastHintCell: null,
  };
}

export function getCandidatesForCell(board: string, index: number): number[] {
  const arr = boardStringToArray(board);
  if (arr[index] !== 0) return [];
  const out: number[] = [];
  for (let d = 1; d <= 9; d++) {
    if (isPlacementValid(arr, index, d)) out.push(d);
  }
  return out;
}

export function buildAllAutoNotes(board: string): Record<string, number[]> {
  const arr = boardStringToArray(board);
  const notes: Record<string, number[]> = {};
  for (let i = 0; i < 81; i++) {
    if (arr[i] !== 0) continue;
    const cands: number[] = [];
    for (let d = 1; d <= 9; d++) {
      if (isPlacementValid(arr, i, d)) cands.push(d);
    }
    if (cands.length > 0) {
      notes[String(i)] = cands;
    }
  }
  return notes;
}

export function removePeerNotes(
  notes: Record<string, number[]>,
  cellIndex: number,
  digit: number
): Record<string, number[]> {
  const row = Math.floor(cellIndex / 9);
  const col = cellIndex % 9;
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;

  const next: Record<string, number[]> = {};
  for (const [k, vals] of Object.entries(notes)) {
    const idx = Number(k);
    if (idx === cellIndex) continue;
    const r = Math.floor(idx / 9);
    const c = idx % 9;
    const sameBox = r >= boxRow && r < boxRow + 3 && c >= boxCol && c < boxCol + 3;
    if (r === row || c === col || sameBox) {
      const filtered = vals.filter((v) => v !== digit);
      if (filtered.length > 0) next[k] = filtered;
    } else if (vals.length > 0) {
      next[k] = vals;
    }
  }
  return next;
}

export function getConflictingCells(board: string): Set<number> {
  const arr = boardStringToArray(board);
  const conflicts = new Set<number>();

  const checkGroup = (indices: number[]) => {
    const seen = new Map<number, number[]>();
    for (const idx of indices) {
      const v = arr[idx];
      if (v === 0) continue;
      const list = seen.get(v) || [];
      list.push(idx);
      seen.set(v, list);
    }
    seen.forEach((list) => {
      if (list.length > 1) {
        list.forEach((idx) => conflicts.add(idx));
      }
    });
  };

  for (let r = 0; r < 9; r++) {
    checkGroup(Array.from({ length: 9 }, (_, c) => r * 9 + c));
  }
  for (let c = 0; c < 9; c++) {
    checkGroup(Array.from({ length: 9 }, (_, r) => r * 9 + c));
  }
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      const idxs: number[] = [];
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          idxs.push((br * 3 + dr) * 9 + (bc * 3 + dc));
        }
      }
      checkGroup(idxs);
    }
  }
  return conflicts;
}

export function getPeerCells(cellIndex: number): Set<number> {
  const peers = new Set<number>();
  const row = Math.floor(cellIndex / 9);
  const col = cellIndex % 9;
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;

  for (let i = 0; i < 9; i++) {
    peers.add(row * 9 + i);
    peers.add(i * 9 + col);
  }
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      peers.add((boxRow + dr) * 9 + (boxCol + dc));
    }
  }
  return peers;
}

export function getDigitCounts(board: string): Record<number, number> {
  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  for (let i = 0; i < 81; i++) {
    const d = board.charCodeAt(i) - 48;
    if (d >= 1 && d <= 9) counts[d]++;
  }
  return counts;
}

export function countFilledCells(board: string): number {
  let n = 0;
  for (let i = 0; i < 81; i++) {
    const d = board.charCodeAt(i) - 48;
    if (d >= 1 && d <= 9) n++;
  }
  return n;
}

export function isSudokuSolved(board: string, solution: string): boolean {
  if (board === solution) return true;
  if (countFilledCells(board) !== 81) return false;
  return getConflictingCells(board).size === 0;
}

export function findSmartHint(board: string, solution: string, preferredCell?: number | null): SudokuHint | null {
  const arr = boardStringToArray(board);
  const sol = boardStringToArray(solution);

  // If user selected an empty or wrong cell and asks hint, check if it has a clean Naked Single first
  if (preferredCell !== null && preferredCell !== undefined && preferredCell >= 0 && preferredCell < 81) {
    if (arr[preferredCell] !== sol[preferredCell]) {
      const r = Math.floor(preferredCell / 9);
      const c = preferredCell % 9;
      const val = sol[preferredCell];
      const peers = Array.from(getPeerCells(preferredCell));
      const cands = getCandidatesForCell(board, preferredCell);
      if (arr[preferredCell] === 0 && cands.length === 1) {
        return {
          cell: preferredCell,
          row: r + 1,
          col: c + 1,
          value: val,
          technique: 'Último Candidato (Naked Single)',
          explanation: `A célula L${r + 1}C${c + 1} só aceita o dígito ${val}: todos os outros 8 números já aparecem em sua linha, coluna ou bloco 3×3.`,
          highlightCells: peers,
        };
      }
      return {
        cell: preferredCell,
        row: r + 1,
        col: c + 1,
        value: val,
        technique: 'Dica Direta da Célula',
        explanation: `Na solução única deste tabuleiro, a célula L${r + 1}C${c + 1} recebe o número ${val}. Compare com os candidatos vizinhos para ver o bloqueio.`,
        highlightCells: peers,
      };
    }
  }

  // 1. Scan for Naked Singles (cells with exactly 1 legal candidate)
  for (let i = 0; i < 81; i++) {
    if (arr[i] !== 0) continue;
    const cands = getCandidatesForCell(board, i);
    if (cands.length === 1) {
      const r = Math.floor(i / 9);
      const c = i % 9;
      return {
        cell: i,
        row: r + 1,
        col: c + 1,
        value: cands[0],
        technique: 'Último Candidato (Naked Single)',
        explanation: `Olhando linha ${r + 1}, coluna ${c + 1} e o bloco 3×3 correspondente, o único dígito permitido em L${r + 1}C${c + 1} é ${cands[0]}.`,
        highlightCells: Array.from(getPeerCells(i)),
      };
    }
  }

  // 2. Scan for Hidden Singles in rows, columns, and 3x3 boxes
  const groups: Array<{ name: string; cells: number[] }> = [];
  for (let r = 0; r < 9; r++) {
    groups.push({ name: `linha ${r + 1}`, cells: Array.from({ length: 9 }, (_, c) => r * 9 + c) });
  }
  for (let c = 0; c < 9; c++) {
    groups.push({ name: `coluna ${c + 1}`, cells: Array.from({ length: 9 }, (_, r) => r * 9 + c) });
  }
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      const cells: number[] = [];
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) cells.push((br * 3 + dr) * 9 + (bc * 3 + dc));
      }
      groups.push({ name: `bloco ${br * 3 + bc + 1}`, cells });
    }
  }

  for (const group of groups) {
    for (let d = 1; d <= 9; d++) {
      const alreadyPlaced = group.cells.some((idx) => arr[idx] === d);
      if (alreadyPlaced) continue;
      const spots = group.cells.filter((idx) => arr[idx] === 0 && isPlacementValid(arr, idx, d));
      if (spots.length === 1) {
        const target = spots[0];
        const r = Math.floor(target / 9);
        const c = target % 9;
        return {
          cell: target,
          row: r + 1,
          col: c + 1,
          value: d,
          technique: 'Candidato Escondido (Hidden Single)',
          explanation: `Dentro da ${group.name}, a única posição possível para o dígito ${d} é L${r + 1}C${c + 1}.`,
          highlightCells: group.cells,
        };
      }
    }
  }

  // 3. Fallback: pick empty/wrong cell with fewest remaining candidates and explain with solution
  let bestIdx = -1;
  let bestLen = 10;
  for (let i = 0; i < 81; i++) {
    if (arr[i] === sol[i]) continue;
    const len = arr[i] === 0 ? getCandidatesForCell(board, i).length : 0;
    if (len < bestLen) {
      bestLen = len;
      bestIdx = i;
    }
  }

  if (bestIdx === -1) return null;
  const r = Math.floor(bestIdx / 9);
  const c = bestIdx % 9;
  const val = sol[bestIdx];
  return {
    cell: bestIdx,
    row: r + 1,
    col: c + 1,
    value: val,
    technique: 'Dedução Avançada Guiada',
    explanation: `Este é um ponto de ramificação avançado (pares ou interseções). O valor correto em L${r + 1}C${c + 1} é ${val} — use-o para destravar as próximas casas.`,
    highlightCells: Array.from(getPeerCells(bestIdx)),
  };
}

export function evaluateSudokuMove(params: {
  boardBefore: string;
  solution: string;
  cell: number;
  prevValue: number;
  newValue: number;
  usedHint: boolean;
  elapsedSec: number;
  stepNumber: number;
  techniqueOverride?: string;
}): SudokuAnalyzedMove {
  const { boardBefore, solution, cell, prevValue, newValue, usedHint, elapsedSec, stepNumber, techniqueOverride } = params;
  const row = Math.floor(cell / 9) + 1;
  const col = (cell % 9) + 1;
  const expected = solution.charCodeAt(cell) - 48;
  const isCorrect = newValue === expected;

  const cands = getCandidatesForCell(boardBefore, cell);
  let technique = techniqueOverride || 'Preenchimento lógico';
  let classification: MoveClassification = 'good';
  let comment = '';

  if (usedHint) {
    classification = 'inaccuracy';
    technique = techniqueOverride || 'Dica pedagógica';
    comment = `Dica aplicada em L${row}C${col}: dígito ${newValue}. Observe como esse valor reduz os candidatos da linha ${row} e coluna ${col}.`;
  } else if (!isCorrect) {
    classification = 'mistake';
    technique = 'Conflito na solução';
    const arr = boardStringToArray(boardBefore);
    const breaksBasicRule = !isPlacementValid(arr, cell, newValue);
    comment = breaksBasicRule
      ? `O dígito ${newValue} já existe na mesma linha, coluna ou bloco 3×3 de L${row}C${col}.`
      : `O dígito ${newValue} não gera conflito imediato, mas bloqueia a solução única desta grade. Revise os candidatos da região.`;
  } else if (cands.length === 1) {
    classification = 'good';
    technique = 'Último Candidato';
    comment = `Boa leitura em L${row}C${col}! O ${newValue} era o único candidato livre nessa célula.`;
  } else if (cands.length === 2) {
    classification = 'excellent';
    technique = 'Leitura de Par';
    comment = `Excelente dedução em L${row}C${col}! Você escolheu ${newValue} entre duas possibilidades.`;
  } else {
    classification = 'brilliant';
    technique = 'Candidato Escondido';
    comment = `Jogada brilhante! Mesmo com ${cands.length} candidatos em L${row}C${col}, você encontrou o ${newValue}.`;
  }

  return {
    stepNumber,
    cell,
    row,
    col,
    prevValue,
    newValue,
    isCorrect,
    usedHint,
    technique,
    comment,
    classification,
    elapsedSec,
  };
}

export function computeSudokuAccuracy(history: SudokuAnalyzedMove[]): number {
  if (history.length === 0) return 100;
  const correct = history.filter((h) => h.isCorrect).length;
  return Math.round((correct / history.length) * 100);
}

export function formatSudokuTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
