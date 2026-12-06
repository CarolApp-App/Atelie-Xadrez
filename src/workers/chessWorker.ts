import type { Move } from 'chess.js';
import {
  analyzePositionForLearning,
  evaluatePlayedMove,
  pickEngineMove,
} from '../services/chessEngine';
import type { DifficultyLevel } from '../types/chess';

export type ChessWorkerRequest =
  | {
      id: number;
      type: 'pickMove';
      fen: string;
      difficulty: DifficultyLevel;
    }
  | {
      id: number;
      type: 'analyze';
      fen: string;
    }
  | {
      id: number;
      type: 'evaluateMove';
      fenBefore: string;
      playedMove: Move;
      fenAfter: string;
    };

export type ChessWorkerResponse = {
  id: number;
  ok: boolean;
  result?: unknown;
  error?: string;
};

self.onmessage = (event: MessageEvent<ChessWorkerRequest>) => {
  const req = event.data;
  try {
    if (req.type === 'pickMove') {
      const move = pickEngineMove(req.fen, req.difficulty);
      const payload = move
        ? { from: move.from, to: move.to, promotion: move.promotion }
        : null;
      self.postMessage({ id: req.id, ok: true, result: payload } satisfies ChessWorkerResponse);
      return;
    }

    if (req.type === 'analyze') {
      const rec = analyzePositionForLearning(req.fen);
      self.postMessage({ id: req.id, ok: true, result: rec } satisfies ChessWorkerResponse);
      return;
    }

    if (req.type === 'evaluateMove') {
      const evaluated = evaluatePlayedMove(
        req.fenBefore,
        req.playedMove,
        req.fenAfter
      );
      self.postMessage({ id: req.id, ok: true, result: evaluated } satisfies ChessWorkerResponse);
      return;
    }
  } catch (err) {
    self.postMessage({
      id: req.id,
      ok: false,
      error: err instanceof Error ? err.message : 'Worker calculation error',
    } satisfies ChessWorkerResponse);
  }
};
