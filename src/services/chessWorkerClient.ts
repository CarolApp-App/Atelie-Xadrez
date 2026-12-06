import type { Move } from 'chess.js';
import {
  analyzePositionForLearning,
  evaluatePlayedMove,
  pickEngineMove,
} from './chessEngine';
import type {
  AnalyzedMove,
  DifficultyLevel,
  EngineRecommendation,
} from '../types/chess';
import type {
  ChessWorkerRequest,
  ChessWorkerResponse,
} from '../workers/chessWorker';

interface PendingTask<T> {
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
  timer: number;
}

class ChessWorkerClient {
  private worker: Worker | null = null;
  private nextId = 1;
  private pending = new Map<number, PendingTask<unknown>>();
  private workerFailed = false;

  private getWorker(): Worker | null {
    if (this.workerFailed || typeof Worker === 'undefined') return null;
    if (this.worker) return this.worker;

    try {
      const w = new Worker(
        new URL('../workers/chessWorker.ts', import.meta.url),
        { type: 'module' }
      );
      w.onmessage = (event: MessageEvent<ChessWorkerResponse>) => {
        const msg = event.data;
        const entry = this.pending.get(msg.id);
        if (!entry) return;
        this.pending.delete(msg.id);
        window.clearTimeout(entry.timer);
        if (msg.ok) {
          entry.resolve(msg.result);
        } else {
          entry.reject(new Error(msg.error || 'Worker error'));
        }
      };
      w.onerror = () => {
        this.workerFailed = true;
        this.worker?.terminate();
        this.worker = null;
        this.pending.forEach((entry) => {
          window.clearTimeout(entry.timer);
          entry.reject(new Error('Worker failed'));
        });
        this.pending.clear();
      };
      this.worker = w;
      return w;
    } catch {
      this.workerFailed = true;
      return null;
    }
  }

  private runTask<T>(
    payloadBuilder: (id: number) => ChessWorkerRequest,
    fallback: () => T,
    timeoutMs = 2000
  ): Promise<T> {
    const worker = this.getWorker();
    if (!worker) {
      return new Promise((resolve) => {
        window.setTimeout(() => resolve(fallback()), 0);
      });
    }

    const id = this.nextId++;
    return new Promise<T>((resolve) => {
      const timer = window.setTimeout(() => {
        this.pending.delete(id);
        resolve(fallback());
      }, timeoutMs);

      this.pending.set(id, {
        resolve: resolve as (val: unknown) => void,
        reject: () => resolve(fallback()),
        timer,
      });

      worker.postMessage(payloadBuilder(id));
    });
  }

  pickMove(
    fen: string,
    difficulty: DifficultyLevel
  ): Promise<{ from: string; to: string; promotion?: string } | null> {
    return this.runTask(
      (id) => ({ id, type: 'pickMove', fen, difficulty }),
      () => {
        const m = pickEngineMove(fen, difficulty);
        return m ? { from: m.from, to: m.to, promotion: m.promotion } : null;
      }
    );
  }

  analyzePosition(fen: string): Promise<EngineRecommendation | null> {
    return this.runTask(
      (id) => ({ id, type: 'analyze', fen }),
      () => analyzePositionForLearning(fen)
    );
  }

  evaluateMove(
    fenBefore: string,
    playedMove: Move,
    fenAfter: string
  ): Promise<AnalyzedMove> {
    return this.runTask(
      (id) => ({
        id,
        type: 'evaluateMove',
        fenBefore,
        playedMove,
        fenAfter,
      }),
      () => evaluatePlayedMove(fenBefore, playedMove, fenAfter)
    );
  }
}

export const chessWorkerClient = new ChessWorkerClient();
