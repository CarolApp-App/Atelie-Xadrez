import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Chess, type Move, type Square } from 'chess.js';
import { BottomDock } from './components/BottomDock';
import { ChessBoard2D } from './components/ChessBoard2D';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LearningCoachBar } from './components/LearningCoachBar';
import { MatchDrawer } from './components/MatchDrawer';
import { PlayerBar } from './components/PlayerBar';
import { PromotionModal } from './components/PromotionModal';
import { TopBar } from './components/TopBar';
import { AndroidAppModal } from './components/AndroidAppModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { chessAudio } from './services/audio';
import {
  computeAccuracyFromMoves,
  evaluatePosition,
} from './services/chessEngine';
import { chessWorkerClient } from './services/chessWorkerClient';
import {
  auth,
  cancelWaitingMatch,
  createOnlineMatch,
  deleteCloudGame,
  ensureUserProfile,
  findAndJoinMatchByCode,
  saveCloudGame,
  signInWithGoogle,
  signOutUser,
  submitOnlineMove,
  subscribeOnlineMatch,
  subscribeUserGames,
  subscribeUserOnlineMatches,
  updateOnlineMatchOutcome,
  updateUserPreferences,
} from './services/firebase';
import type {
  AnalyzedMove,
  BoardTheme,
  DifficultyLevel,
  EngineRecommendation,
  GameMode,
  GameRecord,
  OnlineMatchRecord,
  PieceColor,
  PieceType,
  TurnNotificationItem,
} from './types/chess';

const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const LOCAL_AUTOSAVE_KEY = 'atelier_xadrez_autosave_v1';

const PIECE_WEIGHTS: Record<PieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

function createGameId(): string {
  return `game_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function getGameOutcome(chess: Chess): {
  status: 'active' | 'completed';
  result: 'ongoing' | 'white_win' | 'black_win' | 'draw';
  reason: string;
} {
  if (!chess.isGameOver()) {
    return { status: 'active', result: 'ongoing', reason: '' };
  }
  if (chess.isCheckmate()) {
    return {
      status: 'completed',
      result: chess.turn() === 'w' ? 'black_win' : 'white_win',
      reason: 'Xeque-mate',
    };
  }
  if (chess.isStalemate()) {
    return { status: 'completed', result: 'draw', reason: 'Afogamento (empate)' };
  }
  if (chess.isThreefoldRepetition()) {
    return { status: 'completed', result: 'draw', reason: 'Repetição tripla' };
  }
  if (chess.isInsufficientMaterial()) {
    return { status: 'completed', result: 'draw', reason: 'Material insuficiente' };
  }
  return { status: 'completed', result: 'draw', reason: 'Regra dos 50 lances' };
}

function findCheckKingSquare(chess: Chess): Square | null {
  if (!chess.inCheck()) return null;
  const turn = chess.turn();
  const board = chess.board();
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = board[r][f];
      if (p && p.type === 'k' && p.color === turn) {
        return `${files[f]}${8 - r}` as Square;
      }
    }
  }
  return null;
}

function computeCapturedAndMaterial(chess: Chess): {
  capturedByWhite: PieceType[];
  capturedByBlack: PieceType[];
  whiteAdv: number;
  blackAdv: number;
} {
  const startCounts: Record<PieceType, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
  const currentWhite: Record<PieceType, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
  const currentBlack: Record<PieceType, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };

  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = board[r][f];
      if (!p) continue;
      if (p.color === 'w') currentWhite[p.type]++;
      else currentBlack[p.type]++;
    }
  }

  const order: PieceType[] = ['q', 'r', 'b', 'n', 'p'];
  const capturedByWhite: PieceType[] = [];
  const capturedByBlack: PieceType[] = [];
  let whiteMat = 0;
  let blackMat = 0;

  for (const t of order) {
    whiteMat += currentWhite[t] * PIECE_WEIGHTS[t];
    blackMat += currentBlack[t] * PIECE_WEIGHTS[t];

    const missingBlack = Math.max(0, startCounts[t] - currentBlack[t]);
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push(t);

    const missingWhite = Math.max(0, startCounts[t] - currentWhite[t]);
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push(t);
  }

  return {
    capturedByWhite,
    capturedByBlack,
    whiteAdv: Math.max(0, whiteMat - blackMat),
    blackAdv: Math.max(0, blackMat - whiteMat),
  };
}

export default function App() {
  // Auth & Cloud State
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudGames, setCloudGames] = useState<GameRecord[]>([]);
  const [onlineMatches, setOnlineMatches] = useState<OnlineMatchRecord[]>([]);

  // UI & Visual Settings
  const [theme, setTheme] = useState<BoardTheme>('walnut');
  const [boardOrientation, setBoardOrientation] = useState<PieceColor>('w');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'new' | 'history' | 'study'>('new');
  const [topTab, setTopTab] = useState<'play' | 'matches' | 'learn'>('play');
  const [androidModalOpen, setAndroidModalOpen] = useState(false);

  // Active Game State
  const [gameId, setGameId] = useState<string>(() => createGameId());
  const [isSavedInCloud, setIsSavedInCloud] = useState(false);
  const [mode, setMode] = useState<GameMode>('learning');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('intermediate');
  const [playerColor, setPlayerColor] = useState<PieceColor>('w');
  const [fen, setFen] = useState<string>(INITIAL_FEN);
  const [pgn, setPgn] = useState<string>('');
  const [analyzedMoves, setAnalyzedMoves] = useState<AnalyzedMove[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [isProcessingMove, setIsProcessingMove] = useState(false);

  // Time Controls
  const [timeControl, setTimeControl] = useState<string>('10m');
  const [whiteTimeLeft, setWhiteTimeLeft] = useState<number>(600);
  const [blackTimeLeft, setBlackTimeLeft] = useState<number>(600);
  const [clockResultOverride, setClockResultOverride] = useState<{
    result: 'white_win' | 'black_win' | 'draw';
    reason: string;
  } | null>(null);

  // Learning & Hint State
  const [evalCp, setEvalCp] = useState<number>(0);
  const [recommendation, setRecommendation] = useState<EngineRecommendation | null>(null);
  const [showHintArrow, setShowHintArrow] = useState<boolean>(false);

  // Online Match State
  const [activeOnlineMatchId, setActiveOnlineMatchId] = useState<string | null>(null);
  const [activeOnlineMatch, setActiveOnlineMatch] = useState<OnlineMatchRecord | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);

  // Study Mode State
  const [studyGame, setStudyGame] = useState<{
    title: string;
    moves: AnalyzedMove[];
    pgn: string;
    whiteAccuracy: number;
    blackAccuracy: number;
  } | null>(null);
  const [studyIndex, setStudyIndex] = useState<number>(0);

  // Notifications & Toast
  const [notifications, setNotifications] = useState<TurnNotificationItem[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [browserNotifPermission, setBrowserNotifPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => (typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'));

  const prevOnlineTurnMapRef = useRef<Map<string, { turn: PieceColor; moveCount: number; status: string }>>(
    new Map()
  );
  const whiteTimeLeftRef = useRef(whiteTimeLeft);
  const blackTimeLeftRef = useRef(blackTimeLeft);
  whiteTimeLeftRef.current = whiteTimeLeft;
  blackTimeLeftRef.current = blackTimeLeft;
  const moveLockRef = useRef(false);
  const analyzedMovesRef = useRef(analyzedMoves);
  analyzedMovesRef.current = analyzedMoves;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3800);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  // Restore unfinished local game on initial mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('match')) return;

    try {
      const raw = localStorage.getItem(LOCAL_AUTOSAVE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as GameRecord;
      if (saved && saved.fen && saved.status === 'active') {
        const testChess = new Chess(saved.fen);
        setGameId(saved.id || createGameId());
        setMode(saved.mode || 'learning');
        setDifficulty(saved.difficulty || 'intermediate');
        setPlayerColor(saved.playerColor || 'w');
        setBoardOrientation(saved.playerColor || 'w');
        setFen(testChess.fen());
        setPgn(saved.pgn || '');
        setAnalyzedMoves(Array.isArray(saved.moves) ? saved.moves : []);
        setTimeControl(saved.timeControl || '10m');
        setWhiteTimeLeft(typeof saved.whiteTimeLeft === 'number' ? saved.whiteTimeLeft : 600);
        setBlackTimeLeft(typeof saved.blackTimeLeft === 'number' ? saved.blackTimeLeft : 600);
        const last = saved.moves?.[saved.moves.length - 1];
        if (last) setLastMove({ from: last.from, to: last.to });
        if (saved.mode === 'learning') setTopTab('learn');
      }
    } catch {
      // Ignore corrupted local autosave
    }
  }, []);

  // Firebase Auth Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        try {
          const profile = await ensureUserProfile(firebaseUser);
          if (profile.preferredTheme) setTheme(profile.preferredTheme);
          if (typeof profile.soundEnabled === 'boolean') {
            setSoundEnabled(profile.soundEnabled);
            chessAudio.enabled = profile.soundEnabled;
          }
        } catch (err) {
          console.error(err);
        }
      }
    });
    return () => unsub();
  }, []);

  // Subscribe to user's Cloud Games & Online Matches
  useEffect(() => {
    if (!user) {
      setCloudGames([]);
      setOnlineMatches([]);
      return;
    }
    const unsubGames = subscribeUserGames(user.uid, (games) => {
      setCloudGames(games);
    });
    const unsubOnline = subscribeUserOnlineMatches(user.uid, (matches) => {
      setOnlineMatches(matches);

      let anyMyTurn = false;
      matches.forEach((m) => {
        const myColor: PieceColor | null =
          m.whitePlayerId === user.uid ? 'w' : m.blackPlayerId === user.uid ? 'b' : null;
        if (m.status === 'active' && myColor && m.turn === myColor) {
          anyMyTurn = true;
        }

        const prev = prevOnlineTurnMapRef.current.get(m.id);
        if (prev && (prev.moveCount !== m.moveCount || prev.status !== m.status)) {
          if (prev.status === 'waiting' && m.status === 'active') {
            const title = 'Amigo entrou na partida!';
            const msg = `${m.guestName || 'Seu amigo'} aceitou o convite (${m.inviteCode}).`;
            setNotifications((cur) => [
              { id: `${m.id}_${Date.now()}`, matchId: m.id, title, message: msg, timestamp: Date.now(), read: false },
              ...cur.slice(0, 19),
            ]);
            showToast(title);
            chessAudio.playTurnNotification();
          } else if (m.status === 'active' && myColor) {
            if (m.turn === myColor && m.lastMoveBy !== user.uid) {
              const opponentName = myColor === 'w' ? m.blackPlayerName : m.whitePlayerName;
              const title = 'Sua vez de jogar!';
              const msg = `${opponentName} jogou ${m.lastMoveSan} na sala ${m.inviteCode}.`;
              setNotifications((cur) => [
                { id: `${m.id}_${Date.now()}`, matchId: m.id, title, message: msg, timestamp: Date.now(), read: false },
                ...cur.slice(0, 19),
              ]);
              showToast(`${title} (${m.lastMoveSan})`);
              chessAudio.playTurnNotification();
              if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
                new Notification(title, { body: msg });
              }
            }
          }
        }
        prevOnlineTurnMapRef.current.set(m.id, {
          turn: m.turn,
          moveCount: m.moveCount,
          status: m.status,
        });
      });

      document.title = anyMyTurn ? '(Sua vez!) Atelier Xadrez' : 'Atelier Xadrez';
    });

    return () => {
      unsubGames();
      unsubOnline();
    };
  }, [user, showToast]);

  // Handle ?match=<id> URL invite links
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const matchParam = params.get('match');
    if (!matchParam || !authReady) return;

    if (!user) {
      showToast('Entre com Google para acessar a sala de partida online.');
      return;
    }

    findAndJoinMatchByCode(matchParam, user)
      .then((joined) => {
        if (joined) {
          setActiveOnlineMatchId(joined.id);
          setMode('online');
          setStudyGame(null);
          const myColor: PieceColor = joined.blackPlayerId === user.uid ? 'b' : 'w';
          setPlayerColor(myColor);
          setBoardOrientation(myColor);
          showToast('Conectado à partida online em tempo real!');
        }
      })
      .catch((err) => {
        showToast(err instanceof Error ? err.message : 'Não foi possível entrar na sala.');
      });
  }, [authReady, user, showToast]);

  // Real-time Active Online Match Subscription
  useEffect(() => {
    if (!activeOnlineMatchId) {
      setActiveOnlineMatch(null);
      return;
    }
    const unsub = subscribeOnlineMatch(activeOnlineMatchId, (match) => {
      if (!match) {
        setActiveOnlineMatch(null);
        setActiveOnlineMatchId(null);
        showToast('A partida online foi encerrada.');
        return;
      }
      setActiveOnlineMatch(match);
      setFen(match.fen);
      setPgn(match.pgn);
      setAnalyzedMoves(match.moves || []);
      setTimeControl(match.timeControl);
      setWhiteTimeLeft(match.whiteTimeLeft);
      setBlackTimeLeft(match.blackTimeLeft);
      if (match.lastMoveFrom && match.lastMoveTo) {
        setLastMove({ from: match.lastMoveFrom, to: match.lastMoveTo });
      } else {
        setLastMove(null);
      }
      if (user) {
        const myColor: PieceColor = match.blackPlayerId === user.uid ? 'b' : 'w';
        setPlayerColor(myColor);
        setBoardOrientation(myColor);
      }
    });
    return () => unsub();
  }, [activeOnlineMatchId, user, showToast]);

  // Derived Chess Instance & State
  const displayedFen = useMemo(() => {
    if (studyGame) {
      if (studyIndex === 0) return INITIAL_FEN;
      return studyGame.moves[studyIndex - 1]?.fenAfter || INITIAL_FEN;
    }
    return fen;
  }, [studyGame, studyIndex, fen]);

  const chess = useMemo(() => new Chess(displayedFen), [displayedFen]);
  const turn = chess.turn();
  const isCheck = chess.inCheck();
  const checkSquare = useMemo(() => findCheckKingSquare(chess), [chess]);
  const materialStats = useMemo(() => computeCapturedAndMaterial(chess), [chess]);

  const outcome = useMemo(() => {
    if (clockResultOverride) {
      return {
        status: 'completed' as const,
        result: clockResultOverride.result,
        reason: clockResultOverride.reason,
      };
    }
    if (mode === 'online' && activeOnlineMatch && activeOnlineMatch.status === 'completed') {
      return {
        status: 'completed' as const,
        result: activeOnlineMatch.result,
        reason: activeOnlineMatch.resultReason,
      };
    }
    return getGameOutcome(chess);
  }, [chess, clockResultOverride, mode, activeOnlineMatch]);

  const isGameOver = outcome.status === 'completed';

  const gameOverText = useMemo(() => {
    if (!isGameOver) return '';
    if (outcome.result === 'white_win') return `Brancas vencem · ${outcome.reason}`;
    if (outcome.result === 'black_win') return `Pretas vencem · ${outcome.reason}`;
    return `Empate · ${outcome.reason}`;
  }, [isGameOver, outcome]);

  // Legal targets for currently selected square
  const legalTargets = useMemo(() => {
    if (!selectedSquare || isGameOver || studyGame) return [];
    const moves = chess.moves({ square: selectedSquare, verbose: true });
    return moves.map((m) => ({
      to: m.to as Square,
      isCapture: Boolean(m.captured),
    }));
  }, [chess, selectedSquare, isGameOver, studyGame]);

  // Evaluate position for Learning Mode or Study Mode asynchronously off the UI thread
  useEffect(() => {
    let cancelled = false;

    if (studyGame) {
      const m = studyIndex > 0 ? studyGame.moves[studyIndex - 1] : null;
      setEvalCp(m ? m.evalCp : 0);
      chessWorkerClient.analyzePosition(displayedFen).then((rec) => {
        if (!cancelled) setRecommendation(rec);
      });
      return () => {
        cancelled = true;
      };
    }

    if (mode === 'learning' && !isGameOver) {
      setEvalCp(evaluatePosition(new Chess(displayedFen)));
      chessWorkerClient.analyzePosition(displayedFen).then((rec) => {
        if (!cancelled) {
          setRecommendation(rec);
          if (rec) setEvalCp(rec.evalCp);
        }
      });
    } else {
      setEvalCp(evaluatePosition(new Chess(displayedFen)));
      if (mode !== 'learning') {
        setRecommendation(null);
      }
    }

    return () => {
      cancelled = true;
    };
  }, [displayedFen, mode, isGameOver, studyGame, studyIndex]);

  // Active Game Countdown Clock
  useEffect(() => {
    if (studyGame || timeControl === 'none' || isGameOver) return;
    if (mode === 'online' && (!activeOnlineMatch || activeOnlineMatch.status !== 'active')) return;
    if (analyzedMoves.length === 0) return;

    const timer = window.setInterval(() => {
      if (turn === 'w') {
        setWhiteTimeLeft((prev) => {
          if (prev <= 1) {
            setClockResultOverride({ result: 'black_win', reason: 'Tempo esgotado' });
            return 0;
          }
          return prev - 1;
        });
      } else {
        setBlackTimeLeft((prev) => {
          if (prev <= 1) {
            setClockResultOverride({ result: 'white_win', reason: 'Tempo esgotado' });
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [studyGame, timeControl, isGameOver, mode, activeOnlineMatch, analyzedMoves.length, turn]);

  // Persist Game Helper
  const persistSinglePlayerGame = useCallback(
    async (params: {
      id: string;
      modeVal: 'ai' | 'learning' | 'local';
      fenVal: string;
      pgnVal: string;
      turnVal: PieceColor;
      movesVal: AnalyzedMove[];
      outcomeVal: ReturnType<typeof getGameOutcome>;
      wTime: number;
      bTime: number;
      isNewDoc: boolean;
    }) => {
      const wAcc = computeAccuracyFromMoves(params.movesVal, 'w');
      const bAcc = computeAccuracyFromMoves(params.movesVal, 'b');

      const record: GameRecord = {
        id: params.id,
        ownerId: user?.uid || 'local_guest',
        mode: params.modeVal,
        difficulty,
        playerColor,
        fen: params.fenVal,
        pgn: params.pgnVal,
        turn: params.turnVal,
        status: params.outcomeVal.status,
        result: params.outcomeVal.result,
        resultReason: params.outcomeVal.reason,
        moveCount: params.movesVal.length,
        moves: params.movesVal,
        whiteAccuracy: wAcc,
        blackAccuracy: bAcc,
        whiteTimeLeft: params.wTime,
        blackTimeLeft: params.bTime,
        timeControl,
      };

      try {
        localStorage.setItem(LOCAL_AUTOSAVE_KEY, JSON.stringify(record));
      } catch {
        // Ignore storage quota issues
      }

      if (user) {
        try {
          await saveCloudGame(record, params.isNewDoc);
          setIsSavedInCloud(true);
        } catch (err) {
          console.error(err);
        }
      }
    },
    [user, difficulty, playerColor, timeControl]
  );

  // Execute Move (instant board update + off-thread worker analysis)
  const executeMove = useCallback(
    async (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n') => {
      if (moveLockRef.current) return false;
      const gameCopy = new Chess(fen);
      const fenBefore = gameCopy.fen();
      let moveResult: Move;
      try {
        moveResult = gameCopy.move({ from, to, promotion: promotion || 'q' });
      } catch {
        return false;
      }

      moveLockRef.current = true;
      setIsProcessingMove(true);

      const fenAfter = gameCopy.fen();
      const pgnAfter = gameCopy.pgn();
      const nextOutcome = getGameOutcome(gameCopy);

      if (nextOutcome.status === 'completed') {
        const isWin =
          (nextOutcome.result === 'white_win' && playerColor === 'w') ||
          (nextOutcome.result === 'black_win' && playerColor === 'b');
        chessAudio.playGameEnd(isWin);
      } else if (gameCopy.inCheck()) {
        chessAudio.playCheck();
      } else if (moveResult.isKingsideCastle() || moveResult.isQueensideCastle()) {
        chessAudio.playCastle();
      } else if (moveResult.captured) {
        chessAudio.playCapture();
      } else {
        chessAudio.playMove();
      }

      // Snap UI immediately on the board before off-thread evaluation
      setFen(fenAfter);
      setPgn(pgnAfter);
      setLastMove({ from: moveResult.from, to: moveResult.to });
      setSelectedSquare(null);
      setShowHintArrow(false);

      const wTime = whiteTimeLeftRef.current;
      const bTime = blackTimeLeftRef.current;

      try {
        const evaluated = await chessWorkerClient.evaluateMove(
          fenBefore,
          moveResult,
          fenAfter
        );
        const updatedMoves = [...analyzedMovesRef.current, evaluated];
        analyzedMovesRef.current = updatedMoves;
        setAnalyzedMoves(updatedMoves);

        if (mode === 'online' && activeOnlineMatch && user) {
          submitOnlineMove({
            matchId: activeOnlineMatch.id,
            userId: user.uid,
            fen: fenAfter,
            pgn: pgnAfter,
            turn: gameCopy.turn(),
            status: nextOutcome.status,
            result: nextOutcome.result,
            resultReason: nextOutcome.reason,
            lastMoveFrom: moveResult.from,
            lastMoveTo: moveResult.to,
            lastMoveSan: moveResult.san,
            moveCount: updatedMoves.length,
            moves: updatedMoves,
            whiteTimeLeft: wTime,
            blackTimeLeft: bTime,
          })
            .then(() => {
              const opponentName =
                playerColor === 'w'
                  ? activeOnlineMatch.blackPlayerName
                  : activeOnlineMatch.whitePlayerName;
              if (nextOutcome.status === 'active') {
                showToast(`Lance ${moveResult.san} enviado · Vez de ${opponentName}`);
              }
            })
            .catch((err) => {
              showToast(err instanceof Error ? err.message : 'Erro ao enviar jogada.');
            });
          return true;
        }

        if (mode !== 'online') {
          persistSinglePlayerGame({
            id: gameId,
            modeVal: mode,
            fenVal: fenAfter,
            pgnVal: pgnAfter,
            turnVal: gameCopy.turn(),
            movesVal: updatedMoves,
            outcomeVal: nextOutcome,
            wTime,
            bTime,
            isNewDoc: !isSavedInCloud,
          }).catch(() => {});
        }
        return true;
      } finally {
        moveLockRef.current = false;
        setIsProcessingMove(false);
      }
    },
    [
      fen,
      mode,
      activeOnlineMatch,
      user,
      playerColor,
      gameId,
      isSavedInCloud,
      persistSinglePlayerGame,
      showToast,
    ]
  );

  // Trigger AI Move in Web Worker (unaffected by 1s clock ticks)
  useEffect(() => {
    if (studyGame || isGameOver || isProcessingMove) return;
    if (mode !== 'ai' && mode !== 'learning') return;
    if (turn === playerColor) return;

    let cancelled = false;
    setIsAiThinking(true);

    const timer = window.setTimeout(async () => {
      try {
        const aiMove = await chessWorkerClient.pickMove(fen, difficulty);
        if (cancelled) return;
        setIsAiThinking(false);
        if (aiMove) {
          executeMove(
            aiMove.from as Square,
            aiMove.to as Square,
            aiMove.promotion as 'q' | 'r' | 'b' | 'n' | undefined
          );
        }
      } catch {
        if (!cancelled) setIsAiThinking(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      setIsAiThinking(false);
    };
  }, [fen, turn, playerColor, mode, difficulty, isGameOver, studyGame, isProcessingMove, executeMove]);

  const canHumanInteract = useMemo(() => {
    if (studyGame || isGameOver || isAiThinking || isProcessingMove) return false;
    if ((mode === 'ai' || mode === 'learning') && turn !== playerColor) return false;
    if (mode === 'online') {
      if (!activeOnlineMatch || activeOnlineMatch.status !== 'active') return false;
      if (turn !== playerColor) return false;
    }
    return true;
  }, [studyGame, isGameOver, isAiThinking, isProcessingMove, mode, turn, playerColor, activeOnlineMatch]);

  // Handle 2D Board Tap
  const handleSquareClick = useCallback(
    (sq: Square) => {
      if (!canHumanInteract) {
        if (mode === 'online' && activeOnlineMatch?.status === 'active' && turn !== playerColor) {
          showToast('Aguarde a jogada do adversário.');
        }
        return;
      }

      if (selectedSquare) {
        if (selectedSquare === sq) {
          setSelectedSquare(null);
          return;
        }

        const candidates = chess.moves({ square: selectedSquare, verbose: true });
        const matching = candidates.filter((m) => m.to === sq);
        if (matching.length > 0) {
          if (matching.some((m) => m.promotion)) {
            setPendingPromotion({ from: selectedSquare, to: sq });
            return;
          }
          executeMove(selectedSquare, sq);
          return;
        }
      }

      const piece = chess.get(sq);
      if (piece && piece.color === turn) {
        setSelectedSquare(sq);
      } else {
        setSelectedSquare(null);
      }
    },
    [
      canHumanInteract,
      mode,
      activeOnlineMatch,
      turn,
      playerColor,
      selectedSquare,
      chess,
      executeMove,
      showToast,
    ]
  );

  // Handle 2D Touch / Mouse Drag-and-Drop Direct Move
  const handleDirectMove = useCallback(
    (from: Square, to: Square) => {
      if (!canHumanInteract) return;
      const candidates = chess.moves({ square: from, verbose: true });
      const matching = candidates.filter((m) => m.to === to);
      if (matching.length > 0) {
        if (matching.some((m) => m.promotion)) {
          setPendingPromotion({ from, to });
          return;
        }
        executeMove(from, to);
      } else {
        setSelectedSquare(from);
      }
    },
    [canHumanInteract, chess, executeMove]
  );

  // Undo last move(s)
  const handleUndo = useCallback(() => {
    if (mode === 'online' || studyGame || analyzedMoves.length === 0 || isAiThinking || isProcessingMove) return;

    const stepsToUndo =
      (mode === 'ai' || mode === 'learning') && turn === playerColor && analyzedMoves.length >= 2
        ? 2
        : 1;

    const remainingMoves = analyzedMoves.slice(0, analyzedMoves.length - stepsToUndo);
    const rebuild = new Chess();
    remainingMoves.forEach((m) => {
      rebuild.move({ from: m.from, to: m.to, promotion: 'q' });
    });

    const newFen = rebuild.fen();
    const newPgn = rebuild.pgn();
    const last = remainingMoves[remainingMoves.length - 1];

    setFen(newFen);
    setPgn(newPgn);
    setAnalyzedMoves(remainingMoves);
    setLastMove(last ? { from: last.from, to: last.to } : null);
    setSelectedSquare(null);
    setClockResultOverride(null);
    setShowHintArrow(false);

    persistSinglePlayerGame({
      id: gameId,
      modeVal: mode,
      fenVal: newFen,
      pgnVal: newPgn,
      turnVal: rebuild.turn(),
      movesVal: remainingMoves,
      outcomeVal: getGameOutcome(rebuild),
      wTime: whiteTimeLeft,
      bTime: blackTimeLeft,
      isNewDoc: !isSavedInCloud,
    });
  }, [
    mode,
    studyGame,
    analyzedMoves,
    isAiThinking,
    isProcessingMove,
    turn,
    playerColor,
    gameId,
    whiteTimeLeft,
    blackTimeLeft,
    isSavedInCloud,
    persistSinglePlayerGame,
  ]);

  // Start New Local / AI / Learning Game
  const handleStartLocalOrAi = useCallback(
    (params: {
      mode: 'ai' | 'learning' | 'local';
      difficulty: DifficultyLevel;
      playerColor: PieceColor;
      timeControl: string;
      initialSeconds: number;
    }) => {
      if (activeOnlineMatch && activeOnlineMatch.status === 'waiting') {
        cancelWaitingMatch(activeOnlineMatch.id).catch(() => {});
      }
      setActiveOnlineMatchId(null);
      setActiveOnlineMatch(null);
      setStudyGame(null);
      setStudyIndex(0);

      const newId = createGameId();
      setGameId(newId);
      setIsSavedInCloud(false);
      setMode(params.mode);
      setDifficulty(params.difficulty);
      setPlayerColor(params.playerColor);
      setBoardOrientation(params.playerColor);
      setFen(INITIAL_FEN);
      setPgn('');
      setAnalyzedMoves([]);
      setLastMove(null);
      setSelectedSquare(null);
      setClockResultOverride(null);
      setShowHintArrow(false);
      setTimeControl(params.timeControl);
      setWhiteTimeLeft(params.initialSeconds);
      setBlackTimeLeft(params.initialSeconds);
      setTopTab(params.mode === 'learning' ? 'learn' : 'play');

      if (window.location.search) {
        window.history.replaceState({}, '', window.location.pathname);
      }
    },
    [activeOnlineMatch]
  );

  // Create Online Match
  const handleCreateOnlineMatch = useCallback(
    async (params: {
      colorChoice: 'w' | 'b' | 'random';
      timeControl: string;
      initialSeconds: number;
    }) => {
      if (!user) return;
      const matchId = `match_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const created = await createOnlineMatch({
        matchId,
        host: user,
        hostColorChoice: params.colorChoice,
        timeControl: params.timeControl,
        initialSeconds: params.initialSeconds,
      });

      setStudyGame(null);
      setMode('online');
      setActiveOnlineMatchId(created.id);
      setActiveOnlineMatch(created);
      setFen(created.fen);
      setPgn('');
      setAnalyzedMoves([]);
      setLastMove(null);
      setSelectedSquare(null);
      setClockResultOverride(null);
      const myColor: PieceColor = created.blackPlayerId === user.uid ? 'b' : 'w';
      setPlayerColor(myColor);
      setBoardOrientation(myColor);
      setDrawerOpen(false);
      showToast(`Sala ${created.inviteCode} criada! Compartilhe o link com seu amigo.`);
    },
    [user, showToast]
  );

  const handleJoinOnlineMatch = useCallback(
    async (code: string) => {
      if (!user) return;
      const joined = await findAndJoinMatchByCode(code, user);
      if (!joined) {
        throw new Error('Código não encontrado ou sala já ocupada.');
      }
      setStudyGame(null);
      setMode('online');
      setActiveOnlineMatchId(joined.id);
      const myColor: PieceColor = joined.blackPlayerId === user.uid ? 'b' : 'w';
      setPlayerColor(myColor);
      setBoardOrientation(myColor);
      showToast(`Você entrou na partida (${joined.inviteCode})!`);
    },
    [user, showToast]
  );

  const handleCopyInviteLink = useCallback(() => {
    if (!activeOnlineMatch) return;
    const url = `${window.location.origin}${window.location.pathname}?match=${activeOnlineMatch.id}`;
    navigator.clipboard?.writeText(url);
    setInviteCopied(true);
    window.setTimeout(() => setInviteCopied(false), 2000);
  }, [activeOnlineMatch]);

  const handleResumeCloudGame = useCallback(
    (g: GameRecord) => {
      setActiveOnlineMatchId(null);
      setActiveOnlineMatch(null);
      setStudyGame(null);
      setGameId(g.id);
      setIsSavedInCloud(true);
      setMode(g.mode);
      setDifficulty(g.difficulty);
      setPlayerColor(g.playerColor);
      setBoardOrientation(g.playerColor);
      setFen(g.fen);
      setPgn(g.pgn);
      setAnalyzedMoves(g.moves || []);
      setTimeControl(g.timeControl);
      setWhiteTimeLeft(g.whiteTimeLeft);
      setBlackTimeLeft(g.blackTimeLeft);
      setClockResultOverride(null);
      setSelectedSquare(null);
      const last = g.moves?.[g.moves.length - 1];
      setLastMove(last ? { from: last.from, to: last.to } : null);
      showToast('Partida restaurada da nuvem!');
    },
    [showToast]
  );

  const handleStudyCloudGame = useCallback((g: GameRecord) => {
    setStudyGame({
      title:
        g.mode === 'learning'
          ? 'Aprendizado'
          : g.mode === 'ai'
            ? `Vs. IA (${g.difficulty})`
            : 'Local 2P',
      moves: g.moves || [],
      pgn: g.pgn || '',
      whiteAccuracy: g.whiteAccuracy,
      blackAccuracy: g.blackAccuracy,
    });
    setStudyIndex(g.moves?.length || 0);
    setSelectedSquare(null);
    setShowHintArrow(true);
  }, []);

  const handleStudyJump = useCallback(
    (idx: number) => {
      if (!studyGame) {
        setStudyGame({
          title: 'Revisão Atual',
          moves: analyzedMoves,
          pgn,
          whiteAccuracy: computeAccuracyFromMoves(analyzedMoves, 'w'),
          blackAccuracy: computeAccuracyFromMoves(analyzedMoves, 'b'),
        });
      }
      setStudyIndex(idx);
    },
    [studyGame, analyzedMoves, pgn]
  );

  const handleContinueFromStudy = useCallback(() => {
    const targetFen = displayedFen;
    const movesUpToHere = studyGame ? studyGame.moves.slice(0, studyIndex) : analyzedMoves;
    setStudyGame(null);
    setActiveOnlineMatchId(null);
    setActiveOnlineMatch(null);
    setGameId(createGameId());
    setIsSavedInCloud(false);
    setMode('learning');
    setFen(targetFen);
    setAnalyzedMoves(movesUpToHere);
    setSelectedSquare(null);
    setClockResultOverride(null);
    showToast('Continuando partida no Modo Aprendizado.');
  }, [displayedFen, studyGame, studyIndex, analyzedMoves, showToast]);

  const handleChangeTheme = useCallback(
    (nextTheme: BoardTheme) => {
      setTheme(nextTheme);
      if (user) {
        updateUserPreferences(user.uid, { preferredTheme: nextTheme }).catch(() => {});
      }
    },
    [user]
  );

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      chessAudio.enabled = next;
      if (user) {
        updateUserPreferences(user.uid, { soundEnabled: next }).catch(() => {});
      }
      return next;
    });
  }, [user]);

  const handleEnableBrowserNotifications = useCallback(async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setBrowserNotifPermission(perm);
    if (perm === 'granted') {
      showToast('Notificações de turno ativadas!');
    }
  }, [showToast]);

  const handleShowHint = useCallback(() => {
    if (isGameOver) return;
    setShowHintArrow((prev) => !prev);
    if (!recommendation) {
      chessWorkerClient.analyzePosition(displayedFen).then((rec) => {
        if (rec) setRecommendation(rec);
      });
    }
  }, [isGameOver, recommendation, displayedFen]);

  // Derived display metrics
  const currentMoves = studyGame ? studyGame.moves : analyzedMoves;
  const currentLastMove = studyGame
    ? studyIndex > 0 && studyGame.moves[studyIndex - 1]
      ? {
          from: studyGame.moves[studyIndex - 1].from,
          to: studyGame.moves[studyIndex - 1].to,
        }
      : null
    : lastMove;

  const lastAnalyzedMove = studyGame
    ? studyIndex > 0
      ? studyGame.moves[studyIndex - 1] || null
      : null
    : analyzedMoves[analyzedMoves.length - 1] || null;

  const whiteAccuracy = studyGame
    ? studyGame.whiteAccuracy
    : computeAccuracyFromMoves(analyzedMoves, 'w');
  const blackAccuracy = studyGame
    ? studyGame.blackAccuracy
    : computeAccuracyFromMoves(analyzedMoves, 'b');

  const hintArrow = useMemo(() => {
    if (!showHintArrow || !recommendation) return null;
    return { from: recommendation.from, to: recommendation.to };
  }, [showHintArrow, recommendation]);

  // Player bar identities (Top = opposite of boardOrientation, Bottom = boardOrientation)
  const topColor: PieceColor = boardOrientation === 'w' ? 'b' : 'w';
  const bottomColor: PieceColor = boardOrientation;

  const getPlayerLabel = (c: PieceColor) => {
    if (mode === 'online' && activeOnlineMatch) {
      return c === 'w' ? activeOnlineMatch.whitePlayerName : activeOnlineMatch.blackPlayerName;
    }
    if (mode === 'local') {
      return c === 'w' ? 'Brancas' : 'Pretas';
    }
    if (c === playerColor) {
      return user?.displayName || 'Você';
    }
    const diffNames: Record<DifficultyLevel, string> = {
      beginner: 'Iniciante',
      intermediate: 'Intermediário',
      advanced: 'Avançado',
      master: 'Mestre',
    };
    return `Computador (${diffNames[difficulty]})`;
  };

  return (
    <ErrorBoundary>
      <div className="w-full min-h-[100dvh] lg:h-[100dvh] bg-[#0e1014] flex flex-col select-none">
        {/* Top Bar */}
        <TopBar
          user={user}
          authReady={authReady}
          activeTab={topTab}
          notifications={notifications}
          browserNotifPermission={browserNotifPermission}
          onSelectTab={(tab) => {
            setTopTab(tab);
            if (tab === 'matches') {
              setDrawerTab('history');
              setDrawerOpen(true);
            } else if (tab === 'learn') {
              if (mode !== 'online') {
                setMode('learning');
                setShowHintArrow(true);
              }
              setDrawerOpen(false);
            } else {
              setDrawerOpen(false);
            }
          }}
          onSignIn={() => {
            signInWithGoogle().catch((err) => {
              showToast(err instanceof Error ? err.message : 'Falha ao entrar com Google.');
            });
          }}
          onSignOut={() => {
            signOutUser().catch(() => {});
          }}
          onEnableBrowserNotifications={handleEnableBrowserNotifications}
          onOpenMatchFromNotif={(mId) => {
            setActiveOnlineMatchId(mId);
            setMode('online');
            setStudyGame(null);
            setNotifications((cur) =>
              cur.map((n) => (n.matchId === mId ? { ...n, read: true } : n))
            );
          }}
          onClearNotifications={() => setNotifications([])}
          onOpenAndroidModal={() => setAndroidModalOpen(true)}
        />

        {/* Toast Notification Banner */}
        {toastMsg && (
          <div className="fixed top-15 left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:right-5 z-40 max-w-[92vw] lg:max-w-xs bg-[#181c24] border border-[#c89d54]/50 text-[#f3f1ec] text-xs font-medium px-4 py-2.5 rounded-xl shadow-2xl">
            {toastMsg}
          </div>
        )}

        {/* Main Responsive 2D Play & Coaching Workspace */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-2.5 sm:px-5 pt-2 pb-20 lg:pb-4 lg:py-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_370px] gap-3 lg:gap-7 items-center lg:items-start lg:overflow-y-auto">
          {/* Left / Center Stage: Opponent Bar + Square 2D Board + Player Bar + Desktop Controls */}
          <section className="w-full max-w-[min(96vw,540px)] lg:max-w-[min(70vh,580px)] mx-auto flex flex-col items-center">
            <PlayerBar
              name={getPlayerLabel(topColor)}
              color={topColor}
              isActiveTurn={turn === topColor}
              isGameOver={isGameOver}
              capturedPieces={
                topColor === 'w'
                  ? materialStats.capturedByWhite
                  : materialStats.capturedByBlack
              }
              materialAdvantage={
                topColor === 'w' ? materialStats.whiteAdv : materialStats.blackAdv
              }
              timeLeft={topColor === 'w' ? whiteTimeLeft : blackTimeLeft}
              hasClock={timeControl !== 'none' && !studyGame}
              theme={theme}
            />

            <ChessBoard2D
              fen={displayedFen}
              selectedSquare={selectedSquare}
              legalTargets={legalTargets}
              lastMove={currentLastMove}
              checkSquare={checkSquare}
              hintArrow={hintArrow}
              theme={theme}
              orientation={boardOrientation}
              interactive={canHumanInteract}
              onSquareClick={handleSquareClick}
              onDirectMove={handleDirectMove}
            />

            <PlayerBar
              name={getPlayerLabel(bottomColor)}
              color={bottomColor}
              isActiveTurn={turn === bottomColor}
              isGameOver={isGameOver}
              capturedPieces={
                bottomColor === 'w'
                  ? materialStats.capturedByWhite
                  : materialStats.capturedByBlack
              }
              materialAdvantage={
                bottomColor === 'w' ? materialStats.whiteAdv : materialStats.blackAdv
              }
              timeLeft={bottomColor === 'w' ? whiteTimeLeft : blackTimeLeft}
              hasClock={timeControl !== 'none' && !studyGame}
              theme={theme}
            />

            <BottomDock
              theme={theme}
              onChangeTheme={handleChangeTheme}
              onFlipBoard={() => setBoardOrientation((prev) => (prev === 'w' ? 'b' : 'w'))}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
              canUndo={mode !== 'online' && !studyGame && analyzedMoves.length > 0 && !isAiThinking && !isProcessingMove}
              onUndo={handleUndo}
              onShowHint={handleShowHint}
              onNewGame={() => {
                setDrawerTab('new');
                setDrawerOpen(true);
              }}
              onOpenHistory={() => {
                setDrawerTab('history');
                setDrawerOpen(true);
              }}
              hintActive={showHintArrow}
            />
          </section>

          {/* Right Column (Desktop) / Below Board (Mobile): Coach Reactions, Evaluation & Study Controls */}
          <aside className="w-full max-w-[min(96vw,540px)] lg:max-w-none mx-auto">
            <LearningCoachBar
              mode={mode}
              turn={turn}
              isCheck={isCheck}
              isGameOver={isGameOver}
              gameOverText={gameOverText}
              isAiThinking={isAiThinking}
              evalCp={evalCp}
              lastAnalyzedMove={lastAnalyzedMove}
              recommendation={recommendation}
              showingHintArrow={showHintArrow}
              onToggleHintArrow={handleShowHint}
              onUndoMistake={handleUndo}
              canUndo={mode !== 'online' && analyzedMoves.length > 0 && !isAiThinking && !isProcessingMove}
              isStudying={Boolean(studyGame)}
              studyTitle={studyGame?.title || ''}
              studyIndex={studyIndex}
              studyTotal={studyGame?.moves.length || 0}
              onStudyStep={(idx) => setStudyIndex(idx)}
              onExitStudy={() => {
                setStudyGame(null);
                setShowHintArrow(false);
              }}
              onlineInviteCode={activeOnlineMatch?.inviteCode}
              onlineWaiting={activeOnlineMatch?.status === 'waiting'}
              onlineMyColor={playerColor}
              onCopyInviteLink={handleCopyInviteLink}
              inviteCopied={inviteCopied}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
              onOpenDetails={() => {
                setDrawerTab('study');
                setDrawerOpen(true);
              }}
            />
          </aside>
        </main>

        {/* Slide-Over Drawer / Mobile Bottom Sheet */}
        <MatchDrawer
          open={drawerOpen}
          activeSubTab={drawerTab}
          onChangeSubTab={setDrawerTab}
          onClose={() => {
            setDrawerOpen(false);
            setTopTab(mode === 'learning' ? 'learn' : 'play');
          }}
          user={user}
          onSignIn={() => {
            signInWithGoogle().catch((err) => {
              showToast(err instanceof Error ? err.message : 'Falha ao entrar com Google.');
            });
          }}
          theme={theme}
          onChangeTheme={handleChangeTheme}
          onStartLocalOrAi={handleStartLocalOrAi}
          onCreateOnlineMatch={handleCreateOnlineMatch}
          onJoinOnlineMatch={handleJoinOnlineMatch}
          cloudGames={cloudGames}
          onlineMatches={onlineMatches}
          onResumeCloudGame={handleResumeCloudGame}
          onStudyCloudGame={handleStudyCloudGame}
          onDeleteCloudGame={(id) => {
            deleteCloudGame(id).catch(() => {});
          }}
          onOpenOnlineMatch={(m) => {
            setActiveOnlineMatchId(m.id);
            setMode('online');
            setStudyGame(null);
            if (user) {
              const myColor: PieceColor = m.blackPlayerId === user.uid ? 'b' : 'w';
              setPlayerColor(myColor);
              setBoardOrientation(myColor);
            }
          }}
          currentMode={mode}
          currentMoves={currentMoves}
          currentPgn={studyGame ? studyGame.pgn : pgn}
          currentFen={displayedFen}
          whiteAccuracy={whiteAccuracy}
          blackAccuracy={blackAccuracy}
          isStudying={Boolean(studyGame)}
          studyIndex={studyIndex}
          onStudyJump={handleStudyJump}
          onContinueFromCurrentFen={handleContinueFromStudy}
          activeOnlineMatch={activeOnlineMatch}
          onOfferDraw={() => {
            if (!activeOnlineMatch || !user) return;
            updateOnlineMatchOutcome({
              matchId: activeOnlineMatch.id,
              status: 'active',
              result: 'ongoing',
              resultReason: '',
              drawOfferBy: user.uid,
              whiteTimeLeft,
              blackTimeLeft,
            }).catch(() => {});
            showToast('Oferta de empate enviada.');
          }}
          onAcceptDraw={() => {
            if (!activeOnlineMatch) return;
            updateOnlineMatchOutcome({
              matchId: activeOnlineMatch.id,
              status: 'completed',
              result: 'draw',
              resultReason: 'Empate por acordo',
              drawOfferBy: '',
              whiteTimeLeft,
              blackTimeLeft,
            }).catch(() => {});
          }}
          onDeclineDraw={() => {
            if (!activeOnlineMatch) return;
            updateOnlineMatchOutcome({
              matchId: activeOnlineMatch.id,
              status: 'active',
              result: 'ongoing',
              resultReason: '',
              drawOfferBy: '',
              whiteTimeLeft,
              blackTimeLeft,
            }).catch(() => {});
          }}
          onResignOnline={() => {
            if (!activeOnlineMatch || !user) return;
            const res = playerColor === 'w' ? 'black_win' : 'white_win';
            updateOnlineMatchOutcome({
              matchId: activeOnlineMatch.id,
              status: 'completed',
              result: res,
              resultReason: 'Desistência',
              drawOfferBy: '',
              whiteTimeLeft,
              blackTimeLeft,
            }).catch(() => {});
          }}
          onCopyInviteLink={handleCopyInviteLink}
          inviteCopied={inviteCopied}
        />

        {/* Pawn Promotion Modal */}
        {pendingPromotion && (
          <PromotionModal
            color={turn}
            theme={theme}
            onSelect={(piece) => {
              const { from, to } = pendingPromotion;
              setPendingPromotion(null);
              executeMove(from, to, piece);
            }}
            onCancel={() => setPendingPromotion(null)}
          />
        )}

        {/* Android App Download & Install Modal */}
        <AndroidAppModal
          open={androidModalOpen}
          onClose={() => setAndroidModalOpen(false)}
        />

        {/* Offline Connectivity Indicator */}
        <OfflineIndicator />
      </div>
    </ErrorBoundary>
  );
}
