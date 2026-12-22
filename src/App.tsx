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
import { HomeHub } from './components/HomeHub';
import { OfflineIndicator } from './components/OfflineIndicator';
import { TrucoCoachBar } from './components/TrucoCoachBar';
import { TrucoDrawer } from './components/TrucoDrawer';
import { TrucoTable2D } from './components/TrucoTable2D';
import { GamaoBoard2D } from './components/GamaoBoard2D';
import { GamaoCoachBar } from './components/GamaoCoachBar';
import { GamaoDrawer } from './components/GamaoDrawer';
import { QuizBoard2D } from './components/QuizBoard2D';
import { QuizCoachBar } from './components/QuizCoachBar';
import { QuizDrawer } from './components/QuizDrawer';
import { SudokuBoard2D } from './components/SudokuBoard2D';
import { SudokuCoachBar } from './components/SudokuCoachBar';
import { SudokuDrawer } from './components/SudokuDrawer';
import { AssociationsBoard2D } from './components/AssociationsBoard2D';
import { AssociationsCoachBar } from './components/AssociationsCoachBar';
import { AssociationsDrawer } from './components/AssociationsDrawer';
import { chessAudio } from './services/audio';
import {
  computeAccuracyFromMoves,
  evaluatePosition,
} from './services/chessEngine';
import { chessWorkerClient } from './services/chessWorkerClient';
import {
  auth,
  cancelWaitingGamaoMatch,
  cancelWaitingMatch,
  cancelWaitingTrucoMatch,
  createGamaoOnlineMatch,
  createOnlineMatch,
  createTrucoOnlineMatch,
  deleteCloudGamaoGame,
  deleteCloudGame,
  deleteCloudQuizGame,
  deleteCloudSudokuGame,
  deleteCloudAssociationsGame,
  deleteCloudTrucoGame,
  ensureUserProfile,
  findAndJoinGamaoMatchByCode,
  findAndJoinMatchByCode,
  findAndJoinTrucoMatchByCode,
  resignGamaoOnlineMatch,
  resignTrucoOnlineMatch,
  saveCloudGamaoGame,
  saveCloudGame,
  saveCloudQuizGame,
  saveCloudSudokuGame,
  saveCloudAssociationsGame,
  saveCloudTrucoGame,
  signInWithGoogle,
  signOutUser,
  submitGamaoOnlineTurn,
  submitOnlineMove,
  submitTrucoOnlineAction,
  subscribeGamaoOnlineMatch,
  subscribeOnlineMatch,
  subscribeTrucoOnlineMatch,
  subscribeUserGamaoGames,
  subscribeUserGamaoOnlineMatches,
  subscribeUserGames,
  subscribeUserOnlineMatches,
  subscribeUserQuizGames,
  subscribeUserSudokuGames,
  subscribeUserAssociationsGames,
  subscribeUserTrucoGames,
  subscribeUserTrucoOnlineMatches,
  updateOnlineMatchOutcome,
  updateUserPreferences,
} from './services/firebase';
import {
  analyzeTrucoPosition,
  askTrucoRaise,
  computeTrucoAccuracy,
  createInitialTrucoGame,
  evaluateTrucoHandScore,
  evaluateTrucoPlayerAction,
  getActiveActor,
  otherSide,
  pickTrucoAiAction,
  playTrucoCard,
  respondToMaoDe11,
  respondToTrucoBet,
} from './services/trucoEngine';
import {
  analyzeGamaoPosition,
  applySingleSubMove,
  computeGamaoAccuracy,
  createInitialGamaoGame,
  evaluateGamaoBoard,
  evaluateGamaoTurn,
  formatGamaoSequence,
  getLegalSubMoves,
  getPipCount,
  otherGamaoColor,
  pickGamaoAiTurn,
  rollGamaoDice,
  startGamaoTurnRoll,
} from './services/gamaoEngine';
import {
  advanceQuizQuestion,
  computeQuizAccuracy,
  createInitialQuizState,
  revealQuizHint5050,
  submitQuizAnswer,
} from './services/quizEngine';
import {
  boardArrayToString,
  boardStringToArray,
  buildAllAutoNotes,
  computeSudokuAccuracy,
  countFilledCells,
  createInitialSudokuGame,
  evaluateSudokuMove,
  findSmartHint,
  formatSudokuTime,
  getDifficultyMeta,
  isSudokuSolved,
  removePeerNotes,
} from './services/sudokuEngine';
import {
  applyAssociationsMove,
  computeAssociationsAccuracy,
  createInitialAssociationsGame,
  drawOrRecycleStock,
  findAssociationsHint,
  findAutoDestination,
  formatAssociationsTime,
  getAssociationsDifficultyMeta,
} from './services/associationsEngine';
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
import type {
  TrucoAnalyzedStep,
  TrucoGameRecord,
  TrucoGameState,
  TrucoMode,
  TrucoOnlineMatchRecord,
  TrucoSide,
} from './types/truco';
import type {
  GamaoAnalyzedTurn,
  GamaoColor,
  GamaoGameRecord,
  GamaoGameState,
  GamaoMode,
  GamaoMove,
  GamaoOnlineMatchRecord,
} from './types/gamao';
import type {
  CustomQuizDeck,
  QuizAnalyzedStep,
  QuizGameRecord,
  QuizGameState,
  QuizMode,
  QuizThemeId,
} from './types/quiz';
import type {
  SudokuAnalyzedMove,
  SudokuDifficulty,
  SudokuGameRecord,
  SudokuGameState,
  SudokuHint,
  SudokuMode,
} from './types/sudoku';
import type {
  AssociationsAnalyzedMove,
  AssociationsDestination,
  AssociationsDifficulty,
  AssociationsGameRecord,
  AssociationsGameState,
  AssociationsHint,
  AssociationsMode,
  AssociationsPackId,
  AssociationsSelection,
} from './types/associations';

const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const LOCAL_AUTOSAVE_KEY = 'atelier_xadrez_autosave_v1';
const TRUCO_AUTOSAVE_KEY = 'atelier_truco_autosave_v1';
const GAMAO_AUTOSAVE_KEY = 'atelier_gamao_autosave_v1';
const QUIZ_AUTOSAVE_KEY = 'atelier_quiz_autosave_v1';
const QUIZ_CUSTOM_DECKS_KEY = 'atelier_quiz_custom_decks_v1';
const SUDOKU_AUTOSAVE_KEY = 'atelier_sudoku_autosave_v1';
const ASSOCIATIONS_AUTOSAVE_KEY = 'atelier_associations_autosave_v1';
const ACTIVE_GAME_STORAGE_KEY = 'atelier_active_game_v1';

function createTrucoGameId(): string {
  return `truco_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function createGamaoGameId(): string {
  return `gamao_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function createQuizGameId(): string {
  return `quiz_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function createSudokuGameId(): string {
  return `sudoku_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function createAssociationsGameId(): string {
  return `assoc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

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
  const [activeGame, setActiveGame] = useState<'home' | 'chess' | 'truco' | 'gamao' | 'quiz' | 'sudoku' | 'associations'>(() => {
    if (typeof window === 'undefined') return 'home';
    const params = new URLSearchParams(window.location.search);
    if (params.get('gamao')) return 'gamao';
    if (params.get('truco')) return 'truco';
    if (params.get('match')) return 'chess';
    return 'home';
  });
  const [theme, setTheme] = useState<BoardTheme>('walnut');
  const [boardOrientation, setBoardOrientation] = useState<PieceColor>('w');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'new' | 'history' | 'study'>('new');
  const [topTab, setTopTab] = useState<'play' | 'matches' | 'learn'>('play');
  const [androidModalOpen, setAndroidModalOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('install') === '1';
  });

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has('install')) {
      url.searchParams.delete('install');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  // Truco State
  const [trucoGameId, setTrucoGameId] = useState<string>(() => createTrucoGameId());
  const [trucoSavedInCloud, setTrucoSavedInCloud] = useState(false);
  const [trucoMode, setTrucoMode] = useState<TrucoMode>('learning');
  const [trucoDifficulty, setTrucoDifficulty] = useState<DifficultyLevel>('intermediate');
  const [trucoState, setTrucoState] = useState<TrucoGameState>(() => createInitialTrucoGame('player'));
  const [trucoHistory, setTrucoHistory] = useState<TrucoAnalyzedStep[]>([]);
  const [trucoUndoStack, setTrucoUndoStack] = useState<
    Array<{ state: TrucoGameState; historyLen: number }>
  >([]);
  const [trucoShowHint, setTrucoShowHint] = useState(false);
  const [trucoAiThinking, setTrucoAiThinking] = useState(false);
  const [trucoCloudGames, setTrucoCloudGames] = useState<TrucoGameRecord[]>([]);
  const [trucoOnlineMatches, setTrucoOnlineMatches] = useState<TrucoOnlineMatchRecord[]>([]);
  const [trucoOnlineMatchId, setTrucoOnlineMatchId] = useState<string | null>(null);
  const [trucoOnlineMatch, setTrucoOnlineMatch] = useState<TrucoOnlineMatchRecord | null>(null);
  const [trucoInviteCopied, setTrucoInviteCopied] = useState(false);
  const [trucoDrawerOpen, setTrucoDrawerOpen] = useState(false);
  const [trucoDrawerTab, setTrucoDrawerTab] = useState<'new' | 'lessons' | 'history' | 'study'>('new');
  const [trucoStudyGame, setTrucoStudyGame] = useState<{
    title: string;
    history: TrucoAnalyzedStep[];
    accuracy: number;
  } | null>(null);
  const [trucoStudyIndex, setTrucoStudyIndex] = useState(0);

  // Gamão State
  const [gamaoGameId, setGamaoGameId] = useState<string>(() => createGamaoGameId());
  const [gamaoSavedInCloud, setGamaoSavedInCloud] = useState(false);
  const [gamaoMode, setGamaoMode] = useState<GamaoMode>('learning');
  const [gamaoDifficulty, setGamaoDifficulty] = useState<DifficultyLevel>('intermediate');
  const [gamaoState, setGamaoState] = useState<GamaoGameState>(() => createInitialGamaoGame('w'));
  const [gamaoHistory, setGamaoHistory] = useState<GamaoAnalyzedTurn[]>([]);
  const [gamaoTurnBaseBoard, setGamaoTurnBaseBoard] = useState<Pick<
    GamaoGameState,
    'points' | 'bar' | 'off'
  > | null>(null);
  const [gamaoSubUndoStack, setGamaoSubUndoStack] = useState<GamaoGameState[]>([]);
  const [gamaoUndoStack, setGamaoUndoStack] = useState<
    Array<{ state: GamaoGameState; historyLen: number }>
  >([]);
  const [gamaoShowHint, setGamaoShowHint] = useState(false);
  const [gamaoAiThinking, setGamaoAiThinking] = useState(false);
  const [gamaoCloudGames, setGamaoCloudGames] = useState<GamaoGameRecord[]>([]);
  const [gamaoOnlineMatches, setGamaoOnlineMatches] = useState<GamaoOnlineMatchRecord[]>([]);
  const [gamaoOnlineMatchId, setGamaoOnlineMatchId] = useState<string | null>(null);
  const [gamaoOnlineMatch, setGamaoOnlineMatch] = useState<GamaoOnlineMatchRecord | null>(null);
  const [gamaoInviteCopied, setGamaoInviteCopied] = useState(false);
  const [gamaoDrawerOpen, setGamaoDrawerOpen] = useState(false);
  const [gamaoDrawerTab, setGamaoDrawerTab] = useState<'new' | 'lessons' | 'history' | 'study'>('new');
  const [gamaoStudyGame, setGamaoStudyGame] = useState<{
    title: string;
    history: GamaoAnalyzedTurn[];
    accuracy: number;
  } | null>(null);
  const [gamaoStudyIndex, setGamaoStudyIndex] = useState(0);

  // Quiz State
  const [quizGameId, setQuizGameId] = useState<string>(() => createQuizGameId());
  const [quizSavedInCloud, setQuizSavedInCloud] = useState(false);
  const [quizState, setQuizState] = useState<QuizGameState>(() =>
    createInitialQuizState({
      selectedThemes: ['aleatorio'],
      customTopicQuery: '',
      mode: 'learning',
      difficulty: 'intermediate',
      questionCount: 10,
      timeLimitSec: 0,
    })
  );
  const [quizHistory, setQuizHistory] = useState<QuizAnalyzedStep[]>([]);
  const [quizSetupOpen, setQuizSetupOpen] = useState(false);
  const [quizLastStartParams, setQuizLastStartParams] = useState<{
    selectedThemes: QuizThemeId[];
    customTopicQuery: string;
    mode: QuizMode;
    difficulty: DifficultyLevel;
    questionCount: number;
    timeLimitSec: number;
    activeCustomDeckId?: string | null;
  }>({
    selectedThemes: ['aleatorio'],
    customTopicQuery: '',
    mode: 'learning',
    difficulty: 'intermediate',
    questionCount: 10,
    timeLimitSec: 0,
    activeCustomDeckId: null,
  });
  const [quizCustomDecks, setQuizCustomDecks] = useState<CustomQuizDeck[]>([]);
  const [quizCloudGames, setQuizCloudGames] = useState<QuizGameRecord[]>([]);
  const [quizDrawerOpen, setQuizDrawerOpen] = useState(false);
  const [quizDrawerTab, setQuizDrawerTab] = useState<'new' | 'lessons' | 'history' | 'study'>('new');
  const [quizStudyGame, setQuizStudyGame] = useState<{
    title: string;
    history: QuizAnalyzedStep[];
    accuracy: number;
  } | null>(null);
  const [quizStudyIndex, setQuizStudyIndex] = useState(0);
  const quizCompletedSavedRef = useRef(false);

  // Sudoku State
  const [sudokuGameId, setSudokuGameId] = useState<string>(() => createSudokuGameId());
  const [sudokuSavedInCloud, setSudokuSavedInCloud] = useState(false);
  const [sudokuState, setSudokuState] = useState<SudokuGameState>(() =>
    createInitialSudokuGame('amateur', 'learning')
  );
  const [sudokuHistory, setSudokuHistory] = useState<SudokuAnalyzedMove[]>([]);
  const [sudokuUndoStack, setSudokuUndoStack] = useState<
    Array<{ state: SudokuGameState; historyLen: number }>
  >([]);
  const [sudokuSelectedCell, setSudokuSelectedCell] = useState<number | null>(null);
  const [sudokuNotesMode, setSudokuNotesMode] = useState(false);
  const [sudokuPaused, setSudokuPaused] = useState(false);
  const [sudokuActiveHint, setSudokuActiveHint] = useState<SudokuHint | null>(null);
  const [sudokuCloudGames, setSudokuCloudGames] = useState<SudokuGameRecord[]>([]);
  const [sudokuDrawerOpen, setSudokuDrawerOpen] = useState(false);
  const [sudokuDrawerTab, setSudokuDrawerTab] = useState<'new' | 'lessons' | 'history' | 'study'>('new');
  const [sudokuStudyGame, setSudokuStudyGame] = useState<{
    title: string;
    history: SudokuAnalyzedMove[];
    accuracy: number;
  } | null>(null);
  const [sudokuStudyIndex, setSudokuStudyIndex] = useState(0);
  const sudokuCompletedSavedRef = useRef(false);

  // Solitaire Associations State
  const [assocGameId, setAssocGameId] = useState<string>(() => createAssociationsGameId());
  const [assocSavedInCloud, setAssocSavedInCloud] = useState(false);
  const [assocState, setAssocState] = useState<AssociationsGameState>(() =>
    createInitialAssociationsGame('amateur', 'learning', 'mixed')
  );
  const [assocHistory, setAssocHistory] = useState<AssociationsAnalyzedMove[]>([]);
  const [assocUndoStack, setAssocUndoStack] = useState<
    Array<{ state: AssociationsGameState; historyLen: number }>
  >([]);
  const [assocSelection, setAssocSelection] = useState<AssociationsSelection | null>(null);
  const [assocPaused, setAssocPaused] = useState(false);
  const [assocActiveHint, setAssocActiveHint] = useState<AssociationsHint | null>(null);
  const [assocShakeKey, setAssocShakeKey] = useState(0);
  const [assocCloudGames, setAssocCloudGames] = useState<AssociationsGameRecord[]>([]);
  const [assocDrawerOpen, setAssocDrawerOpen] = useState(false);
  const [assocDrawerTab, setAssocDrawerTab] = useState<'new' | 'lessons' | 'history' | 'study'>('new');
  const [assocStudyGame, setAssocStudyGame] = useState<{
    title: string;
    history: AssociationsAnalyzedMove[];
    accuracy: number;
  } | null>(null);
  const [assocStudyIndex, setAssocStudyIndex] = useState(0);
  const assocCompletedSavedRef = useRef(false);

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
  const prevTrucoTurnMapRef = useRef<Map<string, { turn: 'host' | 'guest'; moveCount: number; status: string }>>(
    new Map()
  );
  const prevGamaoTurnMapRef = useRef<Map<string, { turn: 'host' | 'guest'; moveCount: number; status: string }>>(
    new Map()
  );
  const whiteTimeLeftRef = useRef(whiteTimeLeft);
  const blackTimeLeftRef = useRef(blackTimeLeft);
  whiteTimeLeftRef.current = whiteTimeLeft;
  blackTimeLeftRef.current = blackTimeLeft;
  const moveLockRef = useRef(false);
  const analyzedMovesRef = useRef(analyzedMoves);
  analyzedMovesRef.current = analyzedMoves;
  const chessMyTurnRef = useRef(false);
  const trucoMyTurnRef = useRef(false);
  const gamaoMyTurnRef = useRef(false);

  const handleSelectGame = useCallback((game: 'home' | 'chess' | 'truco' | 'gamao' | 'quiz' | 'sudoku' | 'associations') => {
    setActiveGame(game);
    try {
      localStorage.setItem(ACTIVE_GAME_STORAGE_KEY, game);
    } catch {
      // Ignore storage failures
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3800);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  // Restore unfinished local Chess, Truco, and Gamão games on initial mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.get('match')) {
      try {
        const raw = localStorage.getItem(LOCAL_AUTOSAVE_KEY);
        if (raw) {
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
        }
      } catch {
        // Ignore corrupted local autosave
      }
    }

    if (!params.get('truco')) {
      try {
        const rawTruco = localStorage.getItem(TRUCO_AUTOSAVE_KEY);
        if (rawTruco) {
          const savedTruco = JSON.parse(rawTruco) as TrucoGameRecord;
          if (savedTruco && savedTruco.gameState && savedTruco.status === 'active') {
            setTrucoGameId(savedTruco.id || createTrucoGameId());
            setTrucoMode(savedTruco.mode || 'learning');
            setTrucoDifficulty(savedTruco.difficulty || 'intermediate');
            setTrucoState(savedTruco.gameState);
            setTrucoHistory(Array.isArray(savedTruco.history) ? savedTruco.history : []);
          }
        }
      } catch {
        // Ignore corrupted local Truco autosave
      }
    }

    if (!params.get('gamao')) {
      try {
        const rawGamao = localStorage.getItem(GAMAO_AUTOSAVE_KEY);
        if (rawGamao) {
          const savedGamao = JSON.parse(rawGamao) as GamaoGameRecord;
          if (savedGamao && savedGamao.gameState && savedGamao.status === 'active') {
            setGamaoGameId(savedGamao.id || createGamaoGameId());
            setGamaoMode(savedGamao.mode || 'learning');
            setGamaoDifficulty(savedGamao.difficulty || 'intermediate');
            // Ensure restored gameState never starts mid-turn stuck without dice base
            setGamaoState({
              ...savedGamao.gameState,
              dice: null,
              remainingDice: [],
              turnMoves: [],
            });
            setGamaoHistory(Array.isArray(savedGamao.history) ? savedGamao.history : []);
          }
        }
      } catch {
        // Ignore corrupted local Gamão autosave
      }
    }

    try {
      const rawQuiz = localStorage.getItem(QUIZ_AUTOSAVE_KEY);
      if (rawQuiz) {
        const savedQuiz = JSON.parse(rawQuiz) as QuizGameRecord;
        if (
          savedQuiz &&
          savedQuiz.gameState &&
          Array.isArray(savedQuiz.gameState.questions) &&
          savedQuiz.gameState.questions.length > 0 &&
          savedQuiz.status === 'active'
        ) {
          setQuizGameId(savedQuiz.id || createQuizGameId());
          setQuizState(savedQuiz.gameState);
          setQuizHistory(Array.isArray(savedQuiz.history) ? savedQuiz.history : []);
          setQuizLastStartParams({
            selectedThemes: savedQuiz.gameState.selectedThemes || ['aleatorio'],
            customTopicQuery: savedQuiz.gameState.customTopicQuery || '',
            mode: savedQuiz.gameState.mode || 'learning',
            difficulty: savedQuiz.gameState.difficulty || 'intermediate',
            questionCount: savedQuiz.gameState.questions.length,
            timeLimitSec: savedQuiz.gameState.timeLimitSec || 0,
            activeCustomDeckId: null,
          });
        }
      }
    } catch {
      // Ignore corrupted local Quiz autosave
    }

    try {
      const rawDecks = localStorage.getItem(QUIZ_CUSTOM_DECKS_KEY);
      if (rawDecks) {
        const parsedDecks = JSON.parse(rawDecks) as CustomQuizDeck[];
        if (Array.isArray(parsedDecks)) {
          setQuizCustomDecks(parsedDecks);
        }
      }
    } catch {
      // Ignore corrupted local Quiz custom decks
    }

    try {
      const rawSudoku = localStorage.getItem(SUDOKU_AUTOSAVE_KEY);
      if (rawSudoku) {
        const savedSudoku = JSON.parse(rawSudoku) as SudokuGameRecord;
        if (
          savedSudoku &&
          savedSudoku.gameState &&
          typeof savedSudoku.gameState.puzzle === 'string' &&
          savedSudoku.gameState.puzzle.length === 81 &&
          typeof savedSudoku.gameState.solution === 'string' &&
          savedSudoku.gameState.solution.length === 81 &&
          typeof savedSudoku.gameState.board === 'string' &&
          savedSudoku.gameState.board.length === 81 &&
          savedSudoku.status === 'active'
        ) {
          setSudokuGameId(savedSudoku.id || createSudokuGameId());
          setSudokuState({
            ...savedSudoku.gameState,
            notes: savedSudoku.gameState.notes || {},
            status: savedSudoku.gameState.status === 'active' ? 'active' : 'active',
          });
          setSudokuHistory(Array.isArray(savedSudoku.history) ? savedSudoku.history : []);
        }
      }
    } catch {
      // Ignore corrupted local Sudoku autosave
    }

    try {
      const rawAssoc = localStorage.getItem(ASSOCIATIONS_AUTOSAVE_KEY);
      if (rawAssoc) {
        const savedAssoc = JSON.parse(rawAssoc) as AssociationsGameRecord;
        if (
          savedAssoc &&
          savedAssoc.gameState &&
          Array.isArray(savedAssoc.gameState.tableau) &&
          savedAssoc.gameState.tableau.length >= 4 &&
          Array.isArray(savedAssoc.gameState.categories) &&
          savedAssoc.status === 'active'
        ) {
          setAssocGameId(savedAssoc.id || createAssociationsGameId());
          setAssocState({ ...savedAssoc.gameState, status: 'active' });
          setAssocHistory(Array.isArray(savedAssoc.history) ? savedAssoc.history : []);
        }
      }
    } catch {
      // Ignore corrupted local Associations autosave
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

  // Subscribe to user's Cloud Games & Online Matches (Chess + Truco + Gamão)
  useEffect(() => {
    if (!user) {
      setCloudGames([]);
      setOnlineMatches([]);
      setTrucoCloudGames([]);
      setTrucoOnlineMatches([]);
      setGamaoCloudGames([]);
      setGamaoOnlineMatches([]);
      setQuizCloudGames([]);
      setSudokuCloudGames([]);
      setAssocCloudGames([]);
      return;
    }

    const updateDocTitle = () => {
      const anyTurn = chessMyTurnRef.current || trucoMyTurnRef.current || gamaoMyTurnRef.current;
      document.title = anyTurn ? '(Sua vez!) Atelier Jogos' : 'Atelier Jogos';
    };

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
            const title = 'Amigo entrou no Xadrez!';
            const msg = `${m.guestName || 'Seu amigo'} aceitou o convite (${m.inviteCode}).`;
            setNotifications((cur) => [
              { id: `${m.id}_${Date.now()}`, matchId: m.id, gameType: 'chess', title, message: msg, timestamp: Date.now(), read: false },
              ...cur.slice(0, 19),
            ]);
            showToast(title);
            chessAudio.playTurnNotification();
          } else if (m.status === 'active' && myColor) {
            if (m.turn === myColor && m.lastMoveBy !== user.uid) {
              const opponentName = myColor === 'w' ? m.blackPlayerName : m.whitePlayerName;
              const title = 'Sua vez no Xadrez!';
              const msg = `${opponentName} jogou ${m.lastMoveSan} na sala ${m.inviteCode}.`;
              setNotifications((cur) => [
                { id: `${m.id}_${Date.now()}`, matchId: m.id, gameType: 'chess', title, message: msg, timestamp: Date.now(), read: false },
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

      chessMyTurnRef.current = anyMyTurn;
      updateDocTitle();
    });

    const unsubTrucoGames = subscribeUserTrucoGames(user.uid, (games) => {
      setTrucoCloudGames(games);
    });

    const unsubTrucoOnline = subscribeUserTrucoOnlineMatches(user.uid, (matches) => {
      setTrucoOnlineMatches(matches);

      let anyMyTrucoTurn = false;
      matches.forEach((m) => {
        const myRole: 'host' | 'guest' | null =
          m.hostId === user.uid ? 'host' : m.guestId === user.uid ? 'guest' : null;
        if (m.status === 'active' && myRole && m.turn === myRole) {
          anyMyTrucoTurn = true;
        }

        const prev = prevTrucoTurnMapRef.current.get(m.id);
        if (prev && (prev.moveCount !== m.moveCount || prev.status !== m.status)) {
          if (prev.status === 'waiting' && m.status === 'active') {
            const title = 'Amigo entrou no Truco!';
            const msg = `${m.guestName || 'Seu amigo'} entrou na sala ${m.inviteCode}.`;
            setNotifications((cur) => [
              { id: `${m.id}_${Date.now()}`, matchId: m.id, gameType: 'truco', title, message: msg, timestamp: Date.now(), read: false },
              ...cur.slice(0, 19),
            ]);
            showToast(title);
            chessAudio.playTurnNotification();
          } else if (m.status === 'active' && myRole) {
            if (m.turn === myRole && m.lastMoveBy !== user.uid) {
              const opponentName = myRole === 'host' ? m.guestName : m.hostName;
              const title = 'Sua vez no Truco!';
              const msg = `${opponentName}: ${m.lastActionLabel || 'jogou'} (${m.inviteCode}).`;
              setNotifications((cur) => [
                { id: `${m.id}_${Date.now()}`, matchId: m.id, gameType: 'truco', title, message: msg, timestamp: Date.now(), read: false },
                ...cur.slice(0, 19),
              ]);
              showToast(`${title} ${m.lastActionLabel}`);
              chessAudio.playTurnNotification();
              if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
                new Notification(title, { body: msg });
              }
            }
          }
        }
        prevTrucoTurnMapRef.current.set(m.id, {
          turn: m.turn,
          moveCount: m.moveCount,
          status: m.status,
        });
      });

      trucoMyTurnRef.current = anyMyTrucoTurn;
      updateDocTitle();
    });

    const unsubGamaoGames = subscribeUserGamaoGames(user.uid, (games) => {
      setGamaoCloudGames(games);
    });

    const unsubGamaoOnline = subscribeUserGamaoOnlineMatches(user.uid, (matches) => {
      setGamaoOnlineMatches(matches);

      let anyMyGamaoTurn = false;
      matches.forEach((m) => {
        const myRole: 'host' | 'guest' | null =
          m.hostId === user.uid ? 'host' : m.guestId === user.uid ? 'guest' : null;
        if (m.status === 'active' && myRole && m.turn === myRole) {
          anyMyGamaoTurn = true;
        }

        const prev = prevGamaoTurnMapRef.current.get(m.id);
        if (prev && (prev.moveCount !== m.moveCount || prev.status !== m.status)) {
          if (prev.status === 'waiting' && m.status === 'active') {
            const title = 'Amigo entrou no Gamão!';
            const msg = `${m.guestName || 'Seu amigo'} entrou na sala ${m.inviteCode}.`;
            setNotifications((cur) => [
              { id: `${m.id}_${Date.now()}`, matchId: m.id, gameType: 'gamao', title, message: msg, timestamp: Date.now(), read: false },
              ...cur.slice(0, 19),
            ]);
            showToast(title);
            chessAudio.playTurnNotification();
          } else if (m.status === 'active' && myRole) {
            if (m.turn === myRole && m.lastMoveBy !== user.uid) {
              const opponentName = myRole === 'host' ? m.guestName : m.hostName;
              const title = 'Sua vez no Gamão!';
              const msg = `${opponentName}: ${m.lastActionLabel || 'jogou'} (${m.inviteCode}).`;
              setNotifications((cur) => [
                { id: `${m.id}_${Date.now()}`, matchId: m.id, gameType: 'gamao', title, message: msg, timestamp: Date.now(), read: false },
                ...cur.slice(0, 19),
              ]);
              showToast(`${title} ${m.lastActionLabel}`);
              chessAudio.playTurnNotification();
              if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
                new Notification(title, { body: msg });
              }
            }
          }
        }
        prevGamaoTurnMapRef.current.set(m.id, {
          turn: m.turn,
          moveCount: m.moveCount,
          status: m.status,
        });
      });

      gamaoMyTurnRef.current = anyMyGamaoTurn;
      updateDocTitle();
    });

    const unsubQuizGames = subscribeUserQuizGames(user.uid, (games) => {
      setQuizCloudGames(games);
    });

    const unsubSudokuGames = subscribeUserSudokuGames(user.uid, (games) => {
      setSudokuCloudGames(games);
    });

    const unsubAssocGames = subscribeUserAssociationsGames(user.uid, (games) => {
      setAssocCloudGames(games);
    });

    return () => {
      unsubGames();
      unsubOnline();
      unsubTrucoGames();
      unsubTrucoOnline();
      unsubGamaoGames();
      unsubGamaoOnline();
      unsubQuizGames();
      unsubSudokuGames();
      unsubAssocGames();
    };
  }, [user, showToast]);

  // Handle ?match=<id>, ?truco=<id>, and ?gamao=<id> URL invite links
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const matchParam = params.get('match');
    const trucoParam = params.get('truco');
    const gamaoParam = params.get('gamao');
    if ((!matchParam && !trucoParam && !gamaoParam) || !authReady) return;

    if (!user) {
      showToast('Entre com Google para acessar a sala de partida online.');
      return;
    }

    if (gamaoParam) {
      handleSelectGame('gamao');
      findAndJoinGamaoMatchByCode(gamaoParam, user)
        .then((joined) => {
          if (joined) {
            setGamaoOnlineMatchId(joined.id);
            setGamaoMode('online');
            setGamaoStudyGame(null);
            showToast('Conectado à mesa de Gamão online!');
          }
        })
        .catch((err) => {
          showToast(err instanceof Error ? err.message : 'Não foi possível entrar na sala de Gamão.');
        });
      return;
    }

    if (trucoParam) {
      handleSelectGame('truco');
      findAndJoinTrucoMatchByCode(trucoParam, user)
        .then((joined) => {
          if (joined) {
            setTrucoOnlineMatchId(joined.id);
            setTrucoMode('online');
            setTrucoStudyGame(null);
            showToast('Conectado à mesa de Truco online!');
          }
        })
        .catch((err) => {
          showToast(err instanceof Error ? err.message : 'Não foi possível entrar na sala de Truco.');
        });
      return;
    }

    if (matchParam) {
      handleSelectGame('chess');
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
    }
  }, [authReady, user, showToast, handleSelectGame]);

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

  // ============================================================================
  // Truco Real-Time Online Subscription, Persistence, AI & Handlers
  // ============================================================================

  useEffect(() => {
    if (!trucoOnlineMatchId) {
      setTrucoOnlineMatch(null);
      return;
    }
    const unsub = subscribeTrucoOnlineMatch(trucoOnlineMatchId, (match) => {
      if (!match) {
        setTrucoOnlineMatch(null);
        setTrucoOnlineMatchId(null);
        showToast('A sala de Truco foi encerrada.');
        return;
      }
      setTrucoOnlineMatch(match);
      if (match.gameState) setTrucoState(match.gameState);
      setTrucoHistory(match.history || []);
    });
    return () => unsub();
  }, [trucoOnlineMatchId, showToast]);

  const trucoMySide: TrucoSide = useMemo(() => {
    if (trucoMode === 'online' && trucoOnlineMatch && user) {
      return trucoOnlineMatch.guestId === user.uid ? 'opponent' : 'player';
    }
    return 'player';
  }, [trucoMode, trucoOnlineMatch, user]);

  const persistSinglePlayerTruco = useCallback(
    async (params: {
      id: string;
      modeVal: 'ai' | 'learning' | 'local';
      nextState: TrucoGameState;
      nextHistory: TrucoAnalyzedStep[];
      isNewDoc: boolean;
    }) => {
      const accuracy = computeTrucoAccuracy(params.nextHistory, 'player');
      const status: 'active' | 'completed' = params.nextState.matchWinner ? 'completed' : 'active';
      const result: 'ongoing' | 'player_win' | 'opponent_win' =
        params.nextState.matchWinner === 'player'
          ? 'player_win'
          : params.nextState.matchWinner === 'opponent'
            ? 'opponent_win'
            : 'ongoing';

      const record: TrucoGameRecord = {
        id: params.id,
        ownerId: user?.uid || 'local_guest',
        mode: params.modeVal,
        difficulty: trucoDifficulty,
        status,
        result,
        resultReason: params.nextState.resultReason,
        playerScore: params.nextState.playerScore,
        opponentScore: params.nextState.opponentScore,
        handNumber: params.nextState.handNumber,
        moveCount: params.nextHistory.length,
        accuracy,
        gameState: params.nextState,
        history: params.nextHistory,
      };

      try {
        localStorage.setItem(TRUCO_AUTOSAVE_KEY, JSON.stringify(record));
      } catch {
        // Ignore quota limits
      }

      if (user) {
        try {
          await saveCloudTrucoGame(record, params.isNewDoc);
          setTrucoSavedInCloud(true);
        } catch (err) {
          console.error(err);
        }
      }
    },
    [user, trucoDifficulty]
  );

  const commitTrucoTransition = useCallback(
    (params: {
      stateBefore: TrucoGameState;
      nextState: TrucoGameState;
      side: TrucoSide;
      actionType: 'play_card' | 'ask_truco' | 'accept_bet' | 'raise_bet' | 'fold_bet' | 'accept_11' | 'fold_11';
      cardId?: string;
      playHidden?: boolean;
      actionLabel: string;
    }) => {
      const { stateBefore, nextState, side, actionType, cardId, playHidden, actionLabel } = params;

      if (nextState.matchWinner) {
        chessAudio.playGameEnd(nextState.matchWinner === trucoMySide);
      } else if (actionType === 'ask_truco' || actionType === 'raise_bet') {
        chessAudio.playTrucoCall();
      } else if (nextState.handNumber > stateBefore.handNumber) {
        chessAudio.playHandWin();
      } else {
        chessAudio.playCard();
      }

      const analyzed = evaluateTrucoPlayerAction({
        stateBefore,
        stateAfter: nextState,
        side,
        actionType,
        cardId,
        playHidden,
        actionLabel,
      });
      const step: TrucoAnalyzedStep = {
        ...analyzed,
        stepNumber: trucoHistory.length + 1,
      };
      const updatedHistory = [...trucoHistory, step];

      if (trucoMode !== 'online') {
        setTrucoUndoStack((prev) => [
          ...prev.slice(-24),
          { state: stateBefore, historyLen: trucoHistory.length },
        ]);
      }

      setTrucoState(nextState);
      setTrucoHistory(updatedHistory);

      if (trucoMode === 'online' && trucoOnlineMatch && user) {
        const nextActor = getActiveActor(nextState);
        const turnRole: 'host' | 'guest' = nextActor === 'opponent' ? 'guest' : 'host';
        const status: 'active' | 'completed' = nextState.matchWinner ? 'completed' : 'active';
        const result: 'ongoing' | 'host_win' | 'guest_win' =
          nextState.matchWinner === 'player'
            ? 'host_win'
            : nextState.matchWinner === 'opponent'
              ? 'guest_win'
              : 'ongoing';

        submitTrucoOnlineAction({
          matchId: trucoOnlineMatch.id,
          userId: user.uid,
          turn: turnRole,
          status,
          result,
          resultReason: nextState.resultReason,
          hostScore: nextState.playerScore,
          guestScore: nextState.opponentScore,
          handNumber: nextState.handNumber,
          lastActionLabel: actionLabel,
          moveCount: updatedHistory.length,
          gameState: nextState,
          history: updatedHistory,
        }).catch((err) => {
          showToast(err instanceof Error ? err.message : 'Erro ao sincronizar jogada.');
        });
        return;
      }

      if (trucoMode !== 'online') {
        persistSinglePlayerTruco({
          id: trucoGameId,
          modeVal: trucoMode,
          nextState,
          nextHistory: updatedHistory,
          isNewDoc: !trucoSavedInCloud,
        }).catch(() => {});
      }
    },
    [
      trucoHistory,
      trucoMode,
      trucoMySide,
      trucoOnlineMatch,
      user,
      trucoGameId,
      trucoSavedInCloud,
      persistSinglePlayerTruco,
      showToast,
    ]
  );

  // Truco AI Turn Effect
  useEffect(() => {
    if (activeGame !== 'truco' || trucoStudyGame || trucoState.matchWinner) return;
    if (trucoMode !== 'ai' && trucoMode !== 'learning') return;
    const actor = getActiveActor(trucoState);
    if (actor !== 'opponent') return;

    setTrucoAiThinking(true);
    const timer = window.setTimeout(() => {
      setTrucoAiThinking(false);
      const decision = pickTrucoAiAction(trucoState, trucoDifficulty);
      if (!decision) return;

      if (decision.kind === 'play') {
        const res = playTrucoCard(trucoState, 'opponent', decision.cardId, decision.hidden);
        if (res) {
          commitTrucoTransition({
            stateBefore: trucoState,
            nextState: res.nextState,
            side: 'opponent',
            actionType: 'play_card',
            cardId: decision.cardId,
            playHidden: decision.hidden,
            actionLabel: res.actionLabel,
          });
        }
      } else if (decision.kind === 'ask_truco') {
        const res = askTrucoRaise(trucoState, 'opponent');
        if (res) {
          commitTrucoTransition({
            stateBefore: trucoState,
            nextState: res.nextState,
            side: 'opponent',
            actionType: 'ask_truco',
            actionLabel: res.actionLabel,
          });
        }
      } else if (decision.kind === 'respond_bet') {
        const res = respondToTrucoBet(trucoState, 'opponent', decision.decision);
        if (res) {
          commitTrucoTransition({
            stateBefore: trucoState,
            nextState: res.nextState,
            side: 'opponent',
            actionType:
              decision.decision === 'accept'
                ? 'accept_bet'
                : decision.decision === 'raise'
                  ? 'raise_bet'
                  : 'fold_bet',
            actionLabel: res.actionLabel,
          });
        }
      } else if (decision.kind === 'respond_11') {
        const res = respondToMaoDe11(trucoState, 'opponent', decision.decision);
        if (res) {
          commitTrucoTransition({
            stateBefore: trucoState,
            nextState: res.nextState,
            side: 'opponent',
            actionType: decision.decision === 'accept' ? 'accept_11' : 'fold_11',
            actionLabel: res.actionLabel,
          });
        }
      }
    }, 620);

    return () => {
      window.clearTimeout(timer);
      setTrucoAiThinking(false);
    };
  }, [
    activeGame,
    trucoStudyGame,
    trucoState,
    trucoMode,
    trucoDifficulty,
    commitTrucoTransition,
  ]);

  const handleTrucoUndo = useCallback(() => {
    if (trucoMode === 'online' || trucoStudyGame || trucoUndoStack.length === 0 || trucoAiThinking) return;

    // Pop back to player's turn if AI acted last
    let targetIdx = trucoUndoStack.length - 1;
    if (
      (trucoMode === 'ai' || trucoMode === 'learning') &&
      targetIdx > 0 &&
      getActiveActor(trucoUndoStack[targetIdx].state) === 'opponent'
    ) {
      targetIdx -= 1;
    }

    const entry = trucoUndoStack[targetIdx];
    const nextStack = trucoUndoStack.slice(0, targetIdx);
    const nextHistory = trucoHistory.slice(0, entry.historyLen);

    setTrucoUndoStack(nextStack);
    setTrucoState(entry.state);
    setTrucoHistory(nextHistory);

    persistSinglePlayerTruco({
      id: trucoGameId,
      modeVal: trucoMode,
      nextState: entry.state,
      nextHistory,
      isNewDoc: !trucoSavedInCloud,
    }).catch(() => {});
  }, [
    trucoMode,
    trucoStudyGame,
    trucoUndoStack,
    trucoAiThinking,
    trucoHistory,
    trucoGameId,
    trucoSavedInCloud,
    persistSinglePlayerTruco,
  ]);

  const handleStartTrucoLocalOrAi = useCallback(
    (params: { mode: 'ai' | 'learning' | 'local'; difficulty: DifficultyLevel }) => {
      if (trucoOnlineMatch && trucoOnlineMatch.status === 'waiting') {
        cancelWaitingTrucoMatch(trucoOnlineMatch.id).catch(() => {});
      }
      setTrucoOnlineMatchId(null);
      setTrucoOnlineMatch(null);
      setTrucoStudyGame(null);
      setTrucoStudyIndex(0);
      setTrucoGameId(createTrucoGameId());
      setTrucoSavedInCloud(false);
      setTrucoMode(params.mode);
      setTrucoDifficulty(params.difficulty);
      setTrucoState(createInitialTrucoGame('player'));
      setTrucoHistory([]);
      setTrucoUndoStack([]);
      setTrucoShowHint(params.mode === 'learning');
      setTopTab(params.mode === 'learning' ? 'learn' : 'play');
    },
    [trucoOnlineMatch]
  );

  const handleCreateTrucoOnlineMatch = useCallback(async () => {
    if (!user) return;
    const matchId = `truco_m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const created = await createTrucoOnlineMatch({ matchId, host: user });
    setTrucoStudyGame(null);
    setTrucoMode('online');
    setTrucoOnlineMatchId(created.id);
    setTrucoOnlineMatch(created);
    setTrucoState(created.gameState);
    setTrucoHistory([]);
    setTrucoUndoStack([]);
    setTrucoDrawerOpen(false);
    showToast(`Sala de Truco ${created.inviteCode} criada! Compartilhe o link.`);
  }, [user, showToast]);

  const handleJoinTrucoOnlineMatch = useCallback(
    async (code: string) => {
      if (!user) return;
      const joined = await findAndJoinTrucoMatchByCode(code, user);
      if (!joined) {
        throw new Error('Código não encontrado ou sala ocupada.');
      }
      setTrucoStudyGame(null);
      setTrucoMode('online');
      setTrucoOnlineMatchId(joined.id);
      setTrucoUndoStack([]);
      showToast(`Você entrou na mesa de Truco (${joined.inviteCode})!`);
    },
    [user, showToast]
  );

  const handleCopyTrucoInviteLink = useCallback(() => {
    if (!trucoOnlineMatch) return;
    const url = `${window.location.origin}${window.location.pathname}?truco=${trucoOnlineMatch.id}`;
    navigator.clipboard?.writeText(url);
    setTrucoInviteCopied(true);
    window.setTimeout(() => setTrucoInviteCopied(false), 2000);
  }, [trucoOnlineMatch]);

  const trucoDisplayState: TrucoGameState = useMemo(() => {
    if (!trucoStudyGame) return trucoState;
    const step =
      trucoStudyIndex > 0
        ? trucoStudyGame.history[trucoStudyIndex - 1]
        : trucoStudyGame.history[0];
    if (!step?.snapshot) return trucoState;
    const snap = step.snapshot;
    return {
      handNumber: snap.handNumber,
      playerScore: snap.playerScore,
      opponentScore: snap.opponentScore,
      vira: snap.vira,
      manilhaRank: snap.manilhaRank,
      playerHand: snap.playerHand,
      opponentHand: snap.opponentHand,
      handStarter: 'player',
      roundStarter: 'player',
      turn: snap.turn,
      roundNumber: snap.roundNumber,
      currentRoundCards: snap.currentRoundCards,
      completedRounds: snap.completedRounds,
      stake: snap.stake,
      lastBetBy: null,
      pendingBet: null,
      pendingMaoDe11: null,
      maoDe11Accepted: false,
      isMaoDeFerro: snap.playerScore === 11 && snap.opponentScore === 11,
      matchWinner: null,
      resultReason: '',
      lastHandSummary: null,
    };
  }, [trucoStudyGame, trucoStudyIndex, trucoState]);

  const trucoRecommendation = useMemo(() => {
    if (trucoStudyGame || trucoState.matchWinner) return null;
    if (trucoMode !== 'learning' && !trucoShowHint) return null;
    const perspective: TrucoSide = trucoMode === 'local' ? getActiveActor(trucoState) : trucoMySide;
    return analyzeTrucoPosition(trucoState, perspective);
  }, [trucoStudyGame, trucoState, trucoMode, trucoShowHint, trucoMySide]);

  const trucoEvalScore = useMemo(() => {
    if (trucoStudyGame) {
      const s = trucoStudyIndex > 0 ? trucoStudyGame.history[trucoStudyIndex - 1] : null;
      return s ? s.evalScore : 50;
    }
    return evaluateTrucoHandScore(trucoState, trucoMySide);
  }, [trucoStudyGame, trucoStudyIndex, trucoState, trucoMySide]);

  const trucoCurrentHistory = trucoStudyGame ? trucoStudyGame.history : trucoHistory;
  const trucoLastAnalyzed = trucoStudyGame
    ? trucoStudyIndex > 0
      ? trucoStudyGame.history[trucoStudyIndex - 1] || null
      : null
    : trucoHistory[trucoHistory.length - 1] || null;
  const trucoAccuracy = trucoStudyGame
    ? trucoStudyGame.accuracy
    : computeTrucoAccuracy(trucoHistory, trucoMySide);

  const trucoMyName =
    trucoMode === 'online' && trucoOnlineMatch
      ? trucoMySide === 'player'
        ? trucoOnlineMatch.hostName
        : trucoOnlineMatch.guestName || 'Você'
      : user?.displayName || 'Você';

  const trucoOppName =
    trucoMode === 'online' && trucoOnlineMatch
      ? trucoMySide === 'player'
        ? trucoOnlineMatch.guestName || 'Aguardando amigo...'
        : trucoOnlineMatch.hostName
      : `Bot (${
          trucoDifficulty === 'beginner'
            ? 'Iniciante'
            : trucoDifficulty === 'intermediate'
              ? 'Intermediário'
              : trucoDifficulty === 'advanced'
                ? 'Avançado'
                : 'Mestre'
        })`;

  // ============================================================================
  // Gamão Real-Time Online Subscription, Persistence, AI & Handlers
  // ============================================================================

  useEffect(() => {
    if (!gamaoOnlineMatchId) {
      setGamaoOnlineMatch(null);
      return;
    }
    const unsub = subscribeGamaoOnlineMatch(gamaoOnlineMatchId, (match) => {
      if (!match) {
        setGamaoOnlineMatch(null);
        setGamaoOnlineMatchId(null);
        showToast('A sala de Gamão foi encerrada.');
        return;
      }
      setGamaoOnlineMatch(match);
      if (match.gameState) {
        setGamaoState(match.gameState);
      }
      setGamaoHistory(match.history || []);
      setGamaoTurnBaseBoard(null);
      setGamaoSubUndoStack([]);
    });
    return () => unsub();
  }, [gamaoOnlineMatchId, showToast]);

  const gamaoMyColor: GamaoColor = useMemo(() => {
    if (gamaoMode === 'online' && gamaoOnlineMatch && user) {
      return gamaoOnlineMatch.guestId === user.uid ? 'b' : 'w';
    }
    return 'w';
  }, [gamaoMode, gamaoOnlineMatch, user]);

  const persistSinglePlayerGamao = useCallback(
    async (params: {
      id: string;
      modeVal: 'ai' | 'learning' | 'local';
      nextState: GamaoGameState;
      nextHistory: GamaoAnalyzedTurn[];
      isNewDoc: boolean;
    }) => {
      const accuracy = computeGamaoAccuracy(params.nextHistory, 'w');
      const status: 'active' | 'completed' = params.nextState.winner ? 'completed' : 'active';
      const result: 'ongoing' | 'white_win' | 'black_win' =
        params.nextState.winner === 'w'
          ? 'white_win'
          : params.nextState.winner === 'b'
            ? 'black_win'
            : 'ongoing';

      const cleanState: GamaoGameState = {
        ...params.nextState,
        dice: null,
        remainingDice: [],
        turnMoves: [],
      };

      const record: GamaoGameRecord = {
        id: params.id,
        ownerId: user?.uid || 'local_guest',
        mode: params.modeVal,
        difficulty: gamaoDifficulty,
        status,
        result,
        resultReason: params.nextState.resultReason,
        pipWhite: getPipCount(cleanState, 'w'),
        pipBlack: getPipCount(cleanState, 'b'),
        moveCount: params.nextHistory.length,
        accuracy,
        gameState: cleanState,
        history: params.nextHistory,
      };

      try {
        localStorage.setItem(GAMAO_AUTOSAVE_KEY, JSON.stringify(record));
      } catch {
        // Ignore quota limits
      }

      if (user) {
        try {
          await saveCloudGamaoGame(record, params.isNewDoc);
          setGamaoSavedInCloud(true);
        } catch (err) {
          console.error(err);
        }
      }
    },
    [user, gamaoDifficulty]
  );

  const finalizeGamaoTurn = useCallback(
    (params: {
      boardBeforeTurn: Pick<GamaoGameState, 'points' | 'bar' | 'off'>;
      dice: [number, number];
      completedState: GamaoGameState;
      side: GamaoColor;
      movesPlayed: GamaoMove[];
      turnNumber: number;
    }) => {
      const { boardBeforeTurn, dice, completedState, side, movesPlayed, turnNumber } = params;

      if (completedState.winner) {
        chessAudio.playGameEnd(completedState.winner === gamaoMyColor);
      }

      const analyzed = evaluateGamaoTurn({
        boardBeforeTurn,
        dice,
        stateAfterTurn: completedState,
        side,
        movesPlayed,
        turnNumber,
      });

      const step: GamaoAnalyzedTurn = {
        ...analyzed,
        stepNumber: gamaoHistory.length + 1,
      };
      const updatedHistory = [...gamaoHistory, step];

      const nextTurnState: GamaoGameState = {
        ...completedState,
        turn: completedState.winner ? completedState.turn : otherGamaoColor(side),
        dice: null,
        remainingDice: [],
        turnMoves: [],
        turnNumber: completedState.winner ? turnNumber : turnNumber + 1,
      };

      if (gamaoMode !== 'online') {
        const preTurnSnapshot: GamaoGameState = {
          points: [...boardBeforeTurn.points],
          bar: { w: boardBeforeTurn.bar.w, b: boardBeforeTurn.bar.b },
          off: { w: boardBeforeTurn.off.w, b: boardBeforeTurn.off.b },
          turn: side,
          dice: null,
          remainingDice: [],
          turnMoves: [],
          turnNumber,
          winner: null,
          winMultiplier: 1,
          resultReason: '',
        };
        setGamaoUndoStack((prev) => [
          ...prev.slice(-24),
          { state: preTurnSnapshot, historyLen: gamaoHistory.length },
        ]);
      }

      setGamaoTurnBaseBoard(null);
      setGamaoSubUndoStack([]);
      setGamaoState(nextTurnState);
      setGamaoHistory(updatedHistory);
      setGamaoShowHint(false);

      if (gamaoMode === 'online' && gamaoOnlineMatch && user) {
        const turnRole: 'host' | 'guest' = nextTurnState.turn === 'b' ? 'guest' : 'host';
        const status: 'active' | 'completed' = nextTurnState.winner ? 'completed' : 'active';
        const result: 'ongoing' | 'host_win' | 'guest_win' =
          nextTurnState.winner === 'w'
            ? 'host_win'
            : nextTurnState.winner === 'b'
              ? 'guest_win'
              : 'ongoing';

        submitGamaoOnlineTurn({
          matchId: gamaoOnlineMatch.id,
          userId: user.uid,
          turn: turnRole,
          status,
          result,
          resultReason: nextTurnState.resultReason,
          hostPip: getPipCount(nextTurnState, 'w'),
          guestPip: getPipCount(nextTurnState, 'b'),
          lastActionLabel: `(${dice[0]}-${dice[1]}) ${formatGamaoSequence(movesPlayed)}`,
          moveCount: updatedHistory.length,
          gameState: nextTurnState,
          history: updatedHistory,
        }).catch((err) => {
          showToast(err instanceof Error ? err.message : 'Erro ao sincronizar turno do Gamão.');
        });
        return;
      }

      if (gamaoMode !== 'online') {
        persistSinglePlayerGamao({
          id: gamaoGameId,
          modeVal: gamaoMode,
          nextState: nextTurnState,
          nextHistory: updatedHistory,
          isNewDoc: !gamaoSavedInCloud,
        }).catch(() => {});
      }
    },
    [
      gamaoHistory,
      gamaoMode,
      gamaoMyColor,
      gamaoOnlineMatch,
      user,
      gamaoGameId,
      gamaoSavedInCloud,
      persistSinglePlayerGamao,
      showToast,
    ]
  );

  // Gamão AI Turn Effect (rolls dice, displays briefly, and plays chosen sequence)
  useEffect(() => {
    if (activeGame !== 'gamao' || gamaoStudyGame || gamaoState.winner) return;
    if (gamaoMode !== 'ai' && gamaoMode !== 'learning') return;
    if (gamaoState.turn !== 'b') return;

    setGamaoAiThinking(true);
    const timer = window.setTimeout(() => {
      const boardBefore = {
        points: [...gamaoState.points],
        bar: { w: gamaoState.bar.w, b: gamaoState.bar.b },
        off: { w: gamaoState.off.w, b: gamaoState.off.b },
      };
      const dice = rollGamaoDice();
      chessAudio.playDiceRoll();
      const rolledState = startGamaoTurnRoll({ ...gamaoState, dice });
      const aiMoves = pickGamaoAiTurn(boardBefore, 'b', dice, gamaoDifficulty);

      let cur = rolledState;
      for (const mv of aiMoves) {
        const applied = applySingleSubMove(cur, mv);
        if (applied) cur = applied;
      }

      setGamaoAiThinking(false);
      if (aiMoves.some((m) => m.isHit)) {
        chessAudio.playCheckerMove(true);
      } else if (aiMoves.length > 0) {
        chessAudio.playCheckerMove(false);
      }

      finalizeGamaoTurn({
        boardBeforeTurn: boardBefore,
        dice,
        completedState: cur,
        side: 'b',
        movesPlayed: aiMoves,
        turnNumber: gamaoState.turnNumber,
      });
    }, 680);

    return () => {
      window.clearTimeout(timer);
      setGamaoAiThinking(false);
    };
  }, [
    activeGame,
    gamaoStudyGame,
    gamaoState,
    gamaoMode,
    gamaoDifficulty,
    finalizeGamaoTurn,
  ]);

  const handleGamaoRollDice = useCallback(() => {
    if (gamaoStudyGame || gamaoState.winner || gamaoState.dice || gamaoAiThinking) return;
    if (gamaoMode === 'online' && gamaoState.turn !== gamaoMyColor) return;
    if ((gamaoMode === 'ai' || gamaoMode === 'learning') && gamaoState.turn !== 'w') return;

    chessAudio.playDiceRoll();
    setGamaoTurnBaseBoard({
      points: [...gamaoState.points],
      bar: { w: gamaoState.bar.w, b: gamaoState.bar.b },
      off: { w: gamaoState.off.w, b: gamaoState.off.b },
    });
    setGamaoSubUndoStack([]);
    setGamaoState(startGamaoTurnRoll(gamaoState));
  }, [gamaoStudyGame, gamaoState, gamaoAiThinking, gamaoMode, gamaoMyColor]);

  const handleGamaoSubMove = useCallback(
    (move: GamaoMove) => {
      if (gamaoStudyGame || gamaoState.winner || !gamaoState.dice) return;

      chessAudio.playCheckerMove(Boolean(move.isHit));
      const baseBoard = gamaoTurnBaseBoard || {
        points: [...gamaoState.points],
        bar: { w: gamaoState.bar.w, b: gamaoState.bar.b },
        off: { w: gamaoState.off.w, b: gamaoState.off.b },
      };

      const next = applySingleSubMove(gamaoState, move);
      if (!next) return;

      const nextLegal = getLegalSubMoves(next);
      const turnFinished =
        Boolean(next.winner) || next.remainingDice.length === 0 || nextLegal.length === 0;

      if (!turnFinished) {
        setGamaoSubUndoStack((prev) => [...prev, gamaoState]);
        setGamaoState(next);
        return;
      }

      finalizeGamaoTurn({
        boardBeforeTurn: baseBoard,
        dice: gamaoState.dice,
        completedState: next,
        side: gamaoState.turn,
        movesPlayed: next.turnMoves,
        turnNumber: gamaoState.turnNumber,
      });
    },
    [gamaoStudyGame, gamaoState, gamaoTurnBaseBoard, finalizeGamaoTurn]
  );

  const handleGamaoUndoSubMove = useCallback(() => {
    if (gamaoSubUndoStack.length === 0 || gamaoStudyGame) return;
    const prev = gamaoSubUndoStack[gamaoSubUndoStack.length - 1];
    setGamaoSubUndoStack((s) => s.slice(0, -1));
    setGamaoState(prev);
  }, [gamaoSubUndoStack, gamaoStudyGame]);

  const handleGamaoPassBlockedTurn = useCallback(() => {
    if (gamaoStudyGame || !gamaoState.dice || gamaoState.winner) return;
    const baseBoard = gamaoTurnBaseBoard || {
      points: [...gamaoState.points],
      bar: { w: gamaoState.bar.w, b: gamaoState.bar.b },
      off: { w: gamaoState.off.w, b: gamaoState.off.b },
    };
    finalizeGamaoTurn({
      boardBeforeTurn: baseBoard,
      dice: gamaoState.dice,
      completedState: gamaoState,
      side: gamaoState.turn,
      movesPlayed: gamaoState.turnMoves,
      turnNumber: gamaoState.turnNumber,
    });
  }, [gamaoStudyGame, gamaoState, gamaoTurnBaseBoard, finalizeGamaoTurn]);

  const handleGamaoUndoTurn = useCallback(() => {
    if (gamaoMode === 'online' || gamaoStudyGame || gamaoUndoStack.length === 0 || gamaoAiThinking) {
      return;
    }

    let targetIdx = gamaoUndoStack.length - 1;
    if (
      (gamaoMode === 'ai' || gamaoMode === 'learning') &&
      targetIdx > 0 &&
      gamaoUndoStack[targetIdx].state.turn === 'b'
    ) {
      targetIdx -= 1;
    }

    const entry = gamaoUndoStack[targetIdx];
    const nextStack = gamaoUndoStack.slice(0, targetIdx);
    const nextHistory = gamaoHistory.slice(0, entry.historyLen);

    setGamaoUndoStack(nextStack);
    setGamaoSubUndoStack([]);
    setGamaoTurnBaseBoard(null);
    setGamaoState(entry.state);
    setGamaoHistory(nextHistory);

    persistSinglePlayerGamao({
      id: gamaoGameId,
      modeVal: gamaoMode,
      nextState: entry.state,
      nextHistory,
      isNewDoc: !gamaoSavedInCloud,
    }).catch(() => {});
  }, [
    gamaoMode,
    gamaoStudyGame,
    gamaoUndoStack,
    gamaoAiThinking,
    gamaoHistory,
    gamaoGameId,
    gamaoSavedInCloud,
    persistSinglePlayerGamao,
  ]);

  const handleStartGamaoLocalOrAi = useCallback(
    (params: { mode: 'ai' | 'learning' | 'local'; difficulty: DifficultyLevel }) => {
      if (gamaoOnlineMatch && gamaoOnlineMatch.status === 'waiting') {
        cancelWaitingGamaoMatch(gamaoOnlineMatch.id).catch(() => {});
      }
      setGamaoOnlineMatchId(null);
      setGamaoOnlineMatch(null);
      setGamaoStudyGame(null);
      setGamaoStudyIndex(0);
      setGamaoGameId(createGamaoGameId());
      setGamaoSavedInCloud(false);
      setGamaoMode(params.mode);
      setGamaoDifficulty(params.difficulty);
      setGamaoState(createInitialGamaoGame('w'));
      setGamaoHistory([]);
      setGamaoUndoStack([]);
      setGamaoSubUndoStack([]);
      setGamaoTurnBaseBoard(null);
      setGamaoShowHint(params.mode === 'learning');
      setTopTab(params.mode === 'learning' ? 'learn' : 'play');
    },
    [gamaoOnlineMatch]
  );

  const handleCreateGamaoOnlineMatch = useCallback(async () => {
    if (!user) return;
    const matchId = `gamao_m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const created = await createGamaoOnlineMatch({ matchId, host: user });
    setGamaoStudyGame(null);
    setGamaoMode('online');
    setGamaoOnlineMatchId(created.id);
    setGamaoOnlineMatch(created);
    setGamaoState(created.gameState);
    setGamaoHistory([]);
    setGamaoUndoStack([]);
    setGamaoSubUndoStack([]);
    setGamaoTurnBaseBoard(null);
    setGamaoDrawerOpen(false);
    showToast(`Sala de Gamão ${created.inviteCode} criada! Compartilhe o link.`);
  }, [user, showToast]);

  const handleJoinGamaoOnlineMatch = useCallback(
    async (code: string) => {
      if (!user) return;
      const joined = await findAndJoinGamaoMatchByCode(code, user);
      if (!joined) {
        throw new Error('Código não encontrado ou sala já ocupada.');
      }
      setGamaoStudyGame(null);
      setGamaoMode('online');
      setGamaoOnlineMatchId(joined.id);
      setGamaoUndoStack([]);
      setGamaoSubUndoStack([]);
      setGamaoTurnBaseBoard(null);
      showToast(`Você entrou na mesa de Gamão (${joined.inviteCode})!`);
    },
    [user, showToast]
  );

  const handleCopyGamaoInviteLink = useCallback(() => {
    if (!gamaoOnlineMatch) return;
    const url = `${window.location.origin}${window.location.pathname}?gamao=${gamaoOnlineMatch.id}`;
    navigator.clipboard?.writeText(url);
    setGamaoInviteCopied(true);
    window.setTimeout(() => setGamaoInviteCopied(false), 2000);
  }, [gamaoOnlineMatch]);

  const gamaoDisplayState: GamaoGameState = useMemo(() => {
    if (!gamaoStudyGame) return gamaoState;
    if (gamaoStudyIndex === 0) return createInitialGamaoGame('w');
    const step = gamaoStudyGame.history[gamaoStudyIndex - 1];
    if (!step?.snapshot) return gamaoState;
    const snap = step.snapshot;
    return {
      points: snap.points,
      bar: snap.bar,
      off: snap.off,
      turn: snap.turn,
      dice: snap.dice,
      remainingDice: [],
      turnMoves: [],
      turnNumber: snap.turnNumber,
      winner: snap.off.w === 15 ? 'w' : snap.off.b === 15 ? 'b' : null,
      winMultiplier: 1,
      resultReason: '',
    };
  }, [gamaoStudyGame, gamaoStudyIndex, gamaoState]);

  const gamaoRecommendation = useMemo(() => {
    if (gamaoStudyGame || gamaoState.winner || !gamaoState.dice) return null;
    if (gamaoMode !== 'learning' && !gamaoShowHint) return null;
    const perspective: GamaoColor =
      gamaoMode === 'local' ? gamaoState.turn : gamaoMyColor;
    return analyzeGamaoPosition(gamaoState, perspective);
  }, [gamaoStudyGame, gamaoState, gamaoMode, gamaoShowHint, gamaoMyColor]);

  const gamaoEvalScore = useMemo(() => {
    if (gamaoStudyGame) {
      const s = gamaoStudyIndex > 0 ? gamaoStudyGame.history[gamaoStudyIndex - 1] : null;
      if (!s) return 50;
      return gamaoMyColor === 'w' ? s.evalScore : 100 - s.evalScore;
    }
    return evaluateGamaoBoard(gamaoState, gamaoMyColor);
  }, [gamaoStudyGame, gamaoStudyIndex, gamaoState, gamaoMyColor]);

  const gamaoCurrentHistory = gamaoStudyGame ? gamaoStudyGame.history : gamaoHistory;
  const gamaoLastAnalyzed = gamaoStudyGame
    ? gamaoStudyIndex > 0
      ? gamaoStudyGame.history[gamaoStudyIndex - 1] || null
      : null
    : gamaoHistory[gamaoHistory.length - 1] || null;
  const gamaoAccuracy = gamaoStudyGame
    ? gamaoStudyGame.accuracy
    : computeGamaoAccuracy(gamaoHistory, gamaoMyColor);

  const gamaoMyName =
    gamaoMode === 'online' && gamaoOnlineMatch
      ? gamaoMyColor === 'w'
        ? gamaoOnlineMatch.hostName
        : gamaoOnlineMatch.guestName || 'Você'
      : user?.displayName || 'Você (Brancas)';

  const gamaoOppName =
    gamaoMode === 'online' && gamaoOnlineMatch
      ? gamaoMyColor === 'w'
        ? gamaoOnlineMatch.guestName || 'Aguardando amigo...'
        : gamaoOnlineMatch.hostName
      : `Bot (${
          gamaoDifficulty === 'beginner'
            ? 'Iniciante'
            : gamaoDifficulty === 'intermediate'
              ? 'Intermediário'
              : gamaoDifficulty === 'advanced'
                ? 'Avançado'
                : 'Mestre'
        })`;

  // ============================================================================
  // Quiz Temático Persistence & Handlers
  // ============================================================================

  const persistQuizGame = useCallback(
    async (params: {
      id: string;
      nextState: QuizGameState;
      nextHistory: QuizAnalyzedStep[];
      isNewDoc: boolean;
    }) => {
      const accuracy = computeQuizAccuracy(params.nextHistory);
      const isCompleted = params.nextState.phase === 'completed';
      const status: 'active' | 'completed' = isCompleted ? 'completed' : 'active';
      const result: 'ongoing' | 'completed' = isCompleted ? 'completed' : 'ongoing';
      const totalQ = Math.max(1, params.nextState.questions.length);
      const totalScore = params.nextState.scoreP1 + params.nextState.scoreP2;
      const totalCorrect = params.nextState.correctP1 + params.nextState.correctP2;
      const resultReason = isCompleted
        ? params.nextState.mode === 'local'
          ? `J1 ${params.nextState.scoreP1} × ${params.nextState.scoreP2} J2 (${totalCorrect}/${totalQ} acertos)`
          : `${totalCorrect}/${totalQ} acertos (${accuracy}%) · ${totalScore} pts`
        : '';

      const record: QuizGameRecord = {
        id: params.id,
        ownerId: user?.uid || 'local_guest',
        themeId: params.nextState.themeId,
        themeLabel: params.nextState.themeLabel,
        mode: params.nextState.mode,
        difficulty: params.nextState.difficulty,
        status,
        result,
        resultReason,
        score: totalScore,
        correctCount: totalCorrect,
        totalQuestions: totalQ,
        bestStreak: params.nextState.bestStreak,
        accuracy,
        gameState: params.nextState,
        history: params.nextHistory,
      };

      try {
        localStorage.setItem(QUIZ_AUTOSAVE_KEY, JSON.stringify(record));
      } catch {
        // Ignore storage quota issues
      }

      if (user && !quizCompletedSavedRef.current) {
        try {
          await saveCloudQuizGame(record, params.isNewDoc);
          setQuizSavedInCloud(true);
          if (isCompleted) {
            quizCompletedSavedRef.current = true;
          }
        } catch (err) {
          console.error(err);
        }
      }
    },
    [user]
  );

  const handleStartQuiz = useCallback(
    (params: {
      selectedThemes: QuizThemeId[];
      customTopicQuery: string;
      mode: QuizMode;
      difficulty: DifficultyLevel;
      questionCount: number;
      timeLimitSec: number;
      activeCustomDeckId?: string | null;
    }) => {
      const nextState = createInitialQuizState({
        ...params,
        customDecks: quizCustomDecks,
      });
      const newId = createQuizGameId();
      quizCompletedSavedRef.current = false;
      setQuizGameId(newId);
      setQuizSavedInCloud(false);
      setQuizLastStartParams(params);
      setQuizStudyGame(null);
      setQuizStudyIndex(0);
      setQuizState(nextState);
      setQuizHistory([]);
      setQuizSetupOpen(false);
      setQuizDrawerOpen(false);
      setTopTab(params.mode === 'learning' ? 'learn' : 'play');

      try {
        localStorage.removeItem(QUIZ_AUTOSAVE_KEY);
      } catch {
        // Ignore
      }
    },
    [quizCustomDecks]
  );

  const handleQuizAnswer = useCallback(
    (chosenIndex: number | null, timeSpentSec: number) => {
      if (quizStudyGame || quizState.phase !== 'answering') return;
      const { nextState, nextHistory, isCorrect } = submitQuizAnswer({
        state: quizState,
        history: quizHistory,
        chosenIndex,
        timeSpentSec,
      });
      if (isCorrect) {
        chessAudio.playHandWin();
      } else {
        chessAudio.playCapture();
      }
      setQuizState(nextState);
      setQuizHistory(nextHistory);
      persistQuizGame({
        id: quizGameId,
        nextState,
        nextHistory,
        isNewDoc: !quizSavedInCloud,
      }).catch(() => {});
    },
    [quizStudyGame, quizState, quizHistory, persistQuizGame, quizGameId, quizSavedInCloud]
  );

  const handleQuizNext = useCallback(() => {
    if (quizStudyGame || quizState.phase !== 'feedback') return;
    const nextState = advanceQuizQuestion(quizState);
    if (nextState.phase === 'completed') {
      const acc = computeQuizAccuracy(quizHistory);
      chessAudio.playGameEnd(acc >= 50);
    } else {
      chessAudio.playMove();
    }
    setQuizState(nextState);
    persistQuizGame({
      id: quizGameId,
      nextState,
      nextHistory: quizHistory,
      isNewDoc: !quizSavedInCloud,
    }).catch(() => {});
  }, [quizStudyGame, quizState, quizHistory, persistQuizGame, quizGameId, quizSavedInCloud]);

  const handleQuizHint = useCallback(() => {
    if (quizStudyGame || quizState.phase !== 'answering') return;
    chessAudio.playCheck();
    setQuizState((prev) => revealQuizHint5050(prev));
  }, [quizStudyGame, quizState.phase]);

  const handleCreateQuizCustomDeck = useCallback((deck: CustomQuizDeck) => {
    setQuizCustomDecks((prev) => {
      const updated = [deck, ...prev.filter((d) => d.id !== deck.id)].slice(0, 20);
      try {
        localStorage.setItem(QUIZ_CUSTOM_DECKS_KEY, JSON.stringify(updated));
      } catch {
        // Ignore quota errors
      }
      return updated;
    });
    showToast(`Quiz "${deck.title}" criado (${deck.questions.length} perguntas)!`);
  }, [showToast]);

  const handleDeleteQuizCustomDeck = useCallback((deckId: string) => {
    setQuizCustomDecks((prev) => {
      const updated = prev.filter((d) => d.id !== deckId);
      try {
        localStorage.setItem(QUIZ_CUSTOM_DECKS_KEY, JSON.stringify(updated));
      } catch {
        // Ignore quota errors
      }
      return updated;
    });
  }, []);

  const quizCurrentHistory = quizStudyGame ? quizStudyGame.history : quizHistory;
  const quizLastStep = quizStudyGame
    ? quizStudyIndex > 0
      ? quizStudyGame.history[quizStudyIndex - 1] || null
      : null
    : quizHistory[quizHistory.length - 1] || null;
  const quizAccuracy = quizStudyGame
    ? quizStudyGame.accuracy
    : computeQuizAccuracy(quizHistory);
  const quizActiveStudyStep = quizStudyGame
    ? quizStudyGame.history[Math.max(0, Math.min(quizStudyGame.history.length - 1, quizStudyIndex - 1))] || null
    : null;

  // ============================================================================
  // Sudoku Clássico Timer, Persistence & Handlers
  // ============================================================================

  useEffect(() => {
    if (
      activeGame !== 'sudoku' ||
      sudokuPaused ||
      sudokuStudyGame ||
      sudokuState.status !== 'active'
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setSudokuState((prev) => {
        if (prev.status !== 'active') return prev;
        return { ...prev, elapsedSec: prev.elapsedSec + 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeGame, sudokuPaused, sudokuStudyGame, sudokuState.status]);

  const persistSudokuGame = useCallback(
    async (params: {
      id: string;
      nextState: SudokuGameState;
      nextHistory: SudokuAnalyzedMove[];
      isNewDoc: boolean;
    }) => {
      const accuracy = computeSudokuAccuracy(params.nextHistory);
      const isOver = params.nextState.status !== 'active';
      const status: 'active' | 'completed' = isOver ? 'completed' : 'active';
      const result: 'ongoing' | 'win' | 'loss' =
        params.nextState.status === 'completed'
          ? 'win'
          : params.nextState.status === 'failed'
            ? 'loss'
            : 'ongoing';
      const diffMeta = getDifficultyMeta(params.nextState.difficulty);
      const filled = countFilledCells(params.nextState.board);
      const resultReason =
        params.nextState.status === 'completed'
          ? `Concluído (${diffMeta.label}) em ${formatSudokuTime(params.nextState.elapsedSec)} · ${accuracy}% precisão`
          : params.nextState.status === 'failed'
            ? `Limite de erros atingido (${params.nextState.mistakes}/${params.nextState.maxMistakes})`
            : '';

      const record: SudokuGameRecord = {
        id: params.id,
        ownerId: user?.uid || 'local_guest',
        mode: params.nextState.mode,
        difficulty: params.nextState.difficulty,
        status,
        result,
        resultReason,
        elapsedSec: params.nextState.elapsedSec,
        mistakes: params.nextState.mistakes,
        hintsUsed: params.nextState.hintsUsed,
        filledCount: filled,
        accuracy,
        gameState: params.nextState,
        history: params.nextHistory,
      };

      try {
        localStorage.setItem(SUDOKU_AUTOSAVE_KEY, JSON.stringify(record));
      } catch {
        // Ignore storage quota issues
      }

      if (user && !sudokuCompletedSavedRef.current) {
        try {
          await saveCloudSudokuGame(record, params.isNewDoc);
          setSudokuSavedInCloud(true);
          if (isOver) {
            sudokuCompletedSavedRef.current = true;
          }
        } catch (err) {
          console.error(err);
        }
      }
    },
    [user]
  );

  const handleStartSudoku = useCallback(
    (params: { difficulty: SudokuDifficulty; mode: SudokuMode }) => {
      const nextState = createInitialSudokuGame(params.difficulty, params.mode);
      const newId = createSudokuGameId();
      sudokuCompletedSavedRef.current = false;
      setSudokuGameId(newId);
      setSudokuSavedInCloud(false);
      setSudokuState(nextState);
      setSudokuHistory([]);
      setSudokuUndoStack([]);
      setSudokuSelectedCell(null);
      setSudokuNotesMode(false);
      setSudokuPaused(false);
      setSudokuActiveHint(null);
      setSudokuStudyGame(null);
      setSudokuStudyIndex(0);
      setSudokuDrawerOpen(false);
      setTopTab(params.mode === 'learning' ? 'learn' : 'play');

      try {
        localStorage.removeItem(SUDOKU_AUTOSAVE_KEY);
      } catch {
        // Ignore
      }
      showToast(`Novo Sudoku · ${getDifficultyMeta(params.difficulty).label}`);
    },
    [showToast]
  );

  const commitSudokuDigit = useCallback(
    (cell: number, digit: number, usedHint: boolean, techniqueOverride?: string) => {
      if (sudokuStudyGame || sudokuPaused || sudokuState.status !== 'active') return;
      if (sudokuState.puzzle[cell] !== '0') return;

      const prevValue = sudokuState.board.charCodeAt(cell) - 48;
      if (prevValue === digit) return;

      const boardArr = boardStringToArray(sudokuState.board);
      boardArr[cell] = digit;
      const nextBoard = boardArrayToString(boardArr);
      const expected = sudokuState.solution.charCodeAt(cell) - 48;
      const isCorrect = digit === expected;

      const move = evaluateSudokuMove({
        boardBefore: sudokuState.board,
        solution: sudokuState.solution,
        cell,
        prevValue,
        newValue: digit,
        usedHint,
        elapsedSec: sudokuState.elapsedSec,
        stepNumber: sudokuHistory.length + 1,
        techniqueOverride,
      });

      const nextNotes = { ...sudokuState.notes };
      delete nextNotes[String(cell)];
      const cleanedNotes = isCorrect ? removePeerNotes(nextNotes, cell, digit) : nextNotes;

      const nextMistakes = isCorrect ? sudokuState.mistakes : sudokuState.mistakes + 1;
      const failed =
        sudokuState.maxMistakes > 0 && nextMistakes >= sudokuState.maxMistakes;
      const solved = !failed && isSudokuSolved(nextBoard, sudokuState.solution);

      const nextStatus: 'active' | 'completed' | 'failed' = solved
        ? 'completed'
        : failed
          ? 'failed'
          : 'active';

      const nextState: SudokuGameState = {
        ...sudokuState,
        board: nextBoard,
        notes: cleanedNotes,
        mistakes: nextMistakes,
        hintsUsed: usedHint ? sudokuState.hintsUsed + 1 : sudokuState.hintsUsed,
        status: nextStatus,
        lastHintCell: usedHint ? cell : sudokuState.lastHintCell,
      };
      const nextHistory = [...sudokuHistory, move];

      setSudokuUndoStack((prev) => [
        ...prev.slice(-80),
        { state: sudokuState, historyLen: sudokuHistory.length },
      ]);
      setSudokuState(nextState);
      setSudokuHistory(nextHistory);
      setSudokuActiveHint(null);

      if (solved) {
        chessAudio.playGameEnd(true);
        showToast('Parabéns! Sudoku concluído!');
      } else if (failed) {
        chessAudio.playGameEnd(false);
        showToast('Limite de erros atingido.');
      } else if (!isCorrect) {
        chessAudio.playCapture();
      } else if (usedHint) {
        chessAudio.playHandWin();
      } else {
        chessAudio.playMove();
      }

      persistSudokuGame({
        id: sudokuGameId,
        nextState,
        nextHistory,
        isNewDoc: !sudokuSavedInCloud,
      }).catch(() => {});
    },
    [
      sudokuStudyGame,
      sudokuPaused,
      sudokuState,
      sudokuHistory,
      sudokuGameId,
      sudokuSavedInCloud,
      persistSudokuGame,
      showToast,
    ]
  );

  const handleSudokuInputDigit = useCallback(
    (digit: number) => {
      if (
        sudokuSelectedCell === null ||
        sudokuStudyGame ||
        sudokuPaused ||
        sudokuState.status !== 'active'
      ) {
        return;
      }
      if (sudokuState.puzzle[sudokuSelectedCell] !== '0') return;

      if (sudokuNotesMode) {
        const key = String(sudokuSelectedCell);
        const existing = sudokuState.notes[key] || [];
        const hasDigit = existing.includes(digit);
        const updatedVals = hasDigit
          ? existing.filter((d) => d !== digit)
          : [...existing, digit].sort((a, b) => a - b);
        const nextNotes = { ...sudokuState.notes };
        if (updatedVals.length > 0) nextNotes[key] = updatedVals;
        else delete nextNotes[key];

        chessAudio.playMove();
        setSudokuState((prev) => ({ ...prev, notes: nextNotes }));
        return;
      }

      commitSudokuDigit(sudokuSelectedCell, digit, false);
    },
    [
      sudokuSelectedCell,
      sudokuStudyGame,
      sudokuPaused,
      sudokuState,
      sudokuNotesMode,
      commitSudokuDigit,
    ]
  );

  const handleSudokuErase = useCallback(() => {
    if (
      sudokuSelectedCell === null ||
      sudokuStudyGame ||
      sudokuPaused ||
      sudokuState.status !== 'active'
    ) {
      return;
    }
    if (sudokuState.puzzle[sudokuSelectedCell] !== '0') return;

    const key = String(sudokuSelectedCell);
    const hasVal = sudokuState.board[sudokuSelectedCell] !== '0';
    const hasNotes = Boolean(sudokuState.notes[key]?.length);
    if (!hasVal && !hasNotes) return;

    const boardArr = boardStringToArray(sudokuState.board);
    boardArr[sudokuSelectedCell] = 0;
    const nextNotes = { ...sudokuState.notes };
    delete nextNotes[key];

    const nextState: SudokuGameState = {
      ...sudokuState,
      board: boardArrayToString(boardArr),
      notes: nextNotes,
    };

    setSudokuUndoStack((prev) => [
      ...prev.slice(-80),
      { state: sudokuState, historyLen: sudokuHistory.length },
    ]);
    setSudokuState(nextState);
    setSudokuActiveHint(null);
    chessAudio.playMove();
  }, [sudokuSelectedCell, sudokuStudyGame, sudokuPaused, sudokuState, sudokuHistory.length]);

  const handleSudokuUndo = useCallback(() => {
    if (
      sudokuStudyGame ||
      sudokuPaused ||
      sudokuState.status !== 'active' ||
      sudokuUndoStack.length === 0
    ) {
      return;
    }
    const last = sudokuUndoStack[sudokuUndoStack.length - 1];
    setSudokuUndoStack((prev) => prev.slice(0, -1));
    setSudokuState({
      ...last.state,
      elapsedSec: sudokuState.elapsedSec,
    });
    setSudokuHistory((prev) => prev.slice(0, last.historyLen));
    setSudokuActiveHint(null);
    chessAudio.playMove();
  }, [sudokuStudyGame, sudokuPaused, sudokuState.status, sudokuState.elapsedSec, sudokuUndoStack]);

  const handleSudokuHint = useCallback(() => {
    if (sudokuStudyGame || sudokuPaused || sudokuState.status !== 'active') return;
    const hint = findSmartHint(sudokuState.board, sudokuState.solution, sudokuSelectedCell);
    if (!hint) {
      showToast('Todas as células já estão corretas!');
      return;
    }
    setSudokuSelectedCell(hint.cell);
    setSudokuActiveHint(hint);
    chessAudio.playCheck();
  }, [sudokuStudyGame, sudokuPaused, sudokuState, sudokuSelectedCell, showToast]);

  const handleSudokuApplyHint = useCallback(() => {
    if (!sudokuActiveHint) return;
    commitSudokuDigit(
      sudokuActiveHint.cell,
      sudokuActiveHint.value,
      true,
      sudokuActiveHint.technique
    );
  }, [sudokuActiveHint, commitSudokuDigit]);

  const handleSudokuAutoNotes = useCallback(() => {
    if (sudokuStudyGame || sudokuPaused || sudokuState.status !== 'active') return;
    const notes = buildAllAutoNotes(sudokuState.board);
    setSudokuState((prev) => ({ ...prev, notes }));
    chessAudio.playCheck();
    showToast('Notas automáticas preenchidas!');
  }, [sudokuStudyGame, sudokuPaused, sudokuState.board, sudokuState.status, showToast]);

  const sudokuCurrentHistory = sudokuStudyGame ? sudokuStudyGame.history : sudokuHistory;
  const sudokuLastMove = sudokuStudyGame
    ? sudokuStudyIndex > 0
      ? sudokuStudyGame.history[sudokuStudyIndex - 1] || null
      : null
    : sudokuHistory[sudokuHistory.length - 1] || null;
  const sudokuAccuracy = sudokuStudyGame
    ? sudokuStudyGame.accuracy
    : computeSudokuAccuracy(sudokuHistory);
  const sudokuActiveStudyMove = sudokuStudyGame
    ? sudokuStudyGame.history[
        Math.max(0, Math.min(sudokuStudyGame.history.length - 1, sudokuStudyIndex - 1))
      ] || null
    : null;

  // ============================================================================
  // Solitaire Associations Timer, Persistence & Handlers
  // ============================================================================

  useEffect(() => {
    if (
      activeGame !== 'associations' ||
      assocPaused ||
      assocStudyGame ||
      assocState.status !== 'active'
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setAssocState((prev) => {
        if (prev.status !== 'active') return prev;
        return { ...prev, elapsedSec: prev.elapsedSec + 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeGame, assocPaused, assocStudyGame, assocState.status]);

  const persistAssociationsGame = useCallback(
    async (params: {
      id: string;
      nextState: AssociationsGameState;
      nextHistory: AssociationsAnalyzedMove[];
      isNewDoc: boolean;
    }) => {
      const accuracy = computeAssociationsAccuracy(params.nextHistory);
      const isOver = params.nextState.status !== 'active';
      const status: 'active' | 'completed' = isOver ? 'completed' : 'active';
      const result: 'ongoing' | 'win' | 'loss' =
        params.nextState.status === 'completed'
          ? 'win'
          : params.nextState.status === 'failed'
            ? 'loss'
            : 'ongoing';
      const diffMeta = getAssociationsDifficultyMeta(params.nextState.difficulty);
      const completedCount = params.nextState.completedCategoryIds.length;
      const totalCategories = params.nextState.categories.length;
      const resultReason =
        params.nextState.status === 'completed'
          ? `Concluído (${diffMeta.label}) · ${params.nextState.score} pts`
          : params.nextState.status === 'failed'
            ? `Fim dos movimentos (${completedCount}/${totalCategories})`
            : '';

      const record: AssociationsGameRecord = {
        id: params.id,
        ownerId: user?.uid || 'local_guest',
        mode: params.nextState.mode,
        difficulty: params.nextState.difficulty,
        packId: params.nextState.packId,
        status,
        result,
        resultReason,
        elapsedSec: params.nextState.elapsedSec,
        movesUsed: params.nextState.movesUsed,
        mistakes: params.nextState.mistakes,
        hintsUsed: params.nextState.hintsUsed,
        completedCount,
        totalCategories,
        score: params.nextState.score,
        accuracy,
        gameState: params.nextState,
        history: params.nextHistory,
      };

      try {
        localStorage.setItem(ASSOCIATIONS_AUTOSAVE_KEY, JSON.stringify(record));
      } catch {
        // Ignore storage quota issues
      }

      if (user && !assocCompletedSavedRef.current) {
        try {
          await saveCloudAssociationsGame(record, params.isNewDoc);
          setAssocSavedInCloud(true);
          if (isOver) {
            assocCompletedSavedRef.current = true;
          }
        } catch (err) {
          console.error(err);
        }
      }
    },
    [user]
  );

  const handleStartAssociations = useCallback(
    (params: {
      difficulty: AssociationsDifficulty;
      mode: AssociationsMode;
      packId: AssociationsPackId;
    }) => {
      const nextState = createInitialAssociationsGame(
        params.difficulty,
        params.mode,
        params.packId
      );
      const newId = createAssociationsGameId();
      assocCompletedSavedRef.current = false;
      setAssocGameId(newId);
      setAssocSavedInCloud(false);
      setAssocState(nextState);
      setAssocHistory([]);
      setAssocUndoStack([]);
      setAssocSelection(null);
      setAssocPaused(false);
      setAssocActiveHint(null);
      setAssocStudyGame(null);
      setAssocStudyIndex(0);
      setAssocDrawerOpen(false);
      setTopTab(params.mode === 'learning' ? 'learn' : 'play');

      try {
        localStorage.removeItem(ASSOCIATIONS_AUTOSAVE_KEY);
      } catch {
        // Ignore
      }
      showToast(
        `Associações · ${getAssociationsDifficultyMeta(params.difficulty).label}`
      );
    },
    [showToast]
  );

  const executeAssociationsResult = useCallback(
    (
      outcome: ReturnType<typeof applyAssociationsMove>,
      clearSelection = true
    ) => {
      const nextHistory = [...assocHistory, outcome.move];
      if (outcome.valid) {
        setAssocUndoStack((prev) => [
          ...prev.slice(-80),
          { state: assocState, historyLen: assocHistory.length },
        ]);
      } else {
        setAssocShakeKey((k) => k + 1);
      }

      setAssocState(outcome.nextState);
      setAssocHistory(nextHistory);
      if (clearSelection || outcome.valid) {
        setAssocSelection(null);
      }
      if (outcome.valid) {
        setAssocActiveHint(null);
      }

      if (outcome.nextState.status === 'completed') {
        chessAudio.playGameEnd(true);
        showToast('Parabéns! Todas as categorias concluídas!');
      } else if (outcome.nextState.status === 'failed') {
        chessAudio.playGameEnd(false);
        showToast('Limite de movimentos atingido.');
      } else if (outcome.completedCategoryTitle) {
        chessAudio.playHandWin();
        showToast(`Categoria "${outcome.completedCategoryTitle}" concluída!`);
      } else if (!outcome.valid) {
        chessAudio.playCapture();
        if (outcome.move.comment) showToast(outcome.move.comment);
      } else {
        chessAudio.playMove();
      }

      persistAssociationsGame({
        id: assocGameId,
        nextState: outcome.nextState,
        nextHistory,
        isNewDoc: !assocSavedInCloud,
      }).catch(() => {});
    },
    [assocHistory, assocState, assocGameId, assocSavedInCloud, persistAssociationsGame, showToast]
  );

  const handleAssocDrop = useCallback(
    (dest: AssociationsDestination) => {
      if (!assocSelection || assocPaused || assocStudyGame || assocState.status !== 'active') return;
      const outcome = applyAssociationsMove({
        state: assocState,
        selection: assocSelection,
        destination: dest,
        historyLen: assocHistory.length,
      });
      executeAssociationsResult(outcome, outcome.valid);
    },
    [assocSelection, assocPaused, assocStudyGame, assocState, assocHistory.length, executeAssociationsResult]
  );

  const handleAssocDoubleClick = useCallback(
    (sel: AssociationsSelection) => {
      if (assocPaused || assocStudyGame || assocState.status !== 'active') return;
      const dest = findAutoDestination(assocState, sel);
      if (!dest) {
        setAssocSelection(sel);
        return;
      }
      const outcome = applyAssociationsMove({
        state: assocState,
        selection: sel,
        destination: dest,
        historyLen: assocHistory.length,
      });
      executeAssociationsResult(outcome, true);
    },
    [assocPaused, assocStudyGame, assocState, assocHistory.length, executeAssociationsResult]
  );

  const handleAssocQuickAutoMove = useCallback(() => {
    if (!assocSelection) return;
    handleAssocDoubleClick(assocSelection);
  }, [assocSelection, handleAssocDoubleClick]);

  const handleAssocDrawStock = useCallback(() => {
    if (assocPaused || assocStudyGame || assocState.status !== 'active') return;
    const outcome = drawOrRecycleStock(assocState, assocHistory.length, false);
    if (!outcome) return;
    executeAssociationsResult(outcome, true);
  }, [assocPaused, assocStudyGame, assocState, assocHistory.length, executeAssociationsResult]);

  const handleAssocUndo = useCallback(() => {
    if (
      assocStudyGame ||
      assocPaused ||
      assocState.status !== 'active' ||
      assocUndoStack.length === 0
    ) {
      return;
    }
    const last = assocUndoStack[assocUndoStack.length - 1];
    setAssocUndoStack((prev) => prev.slice(0, -1));
    setAssocState({ ...last.state, elapsedSec: assocState.elapsedSec });
    setAssocHistory((prev) => prev.slice(0, last.historyLen));
    setAssocSelection(null);
    setAssocActiveHint(null);
    chessAudio.playMove();
  }, [assocStudyGame, assocPaused, assocState.status, assocState.elapsedSec, assocUndoStack]);

  const handleAssocHint = useCallback(() => {
    if (assocStudyGame || assocPaused || assocState.status !== 'active') return;
    const hint = findAssociationsHint(assocState);
    if (!hint) {
      showToast('Nenhuma jogada sugerida disponível.');
      return;
    }
    setAssocActiveHint(hint);
    chessAudio.playCheck();
  }, [assocStudyGame, assocPaused, assocState, showToast]);

  const handleAssocApplyHint = useCallback(() => {
    if (!assocActiveHint || assocPaused || assocStudyGame || assocState.status !== 'active') return;
    if (assocActiveHint.source === 'stock') {
      const outcome = drawOrRecycleStock(assocState, assocHistory.length, true);
      if (outcome) executeAssociationsResult(outcome, true);
      return;
    }
    if (
      assocActiveHint.target !== undefined &&
      assocActiveHint.targetIndex !== undefined
    ) {
      const sel: AssociationsSelection = {
        source: assocActiveHint.source,
        colIndex: assocActiveHint.sourceCol,
        cardIndex: assocActiveHint.sourceCardIndex,
      };
      const outcome = applyAssociationsMove({
        state: assocState,
        selection: sel,
        destination: {
          target: assocActiveHint.target,
          index: assocActiveHint.targetIndex,
        },
        historyLen: assocHistory.length,
        usedHint: true,
      });
      executeAssociationsResult(outcome, true);
    }
  }, [assocActiveHint, assocPaused, assocStudyGame, assocState, assocHistory.length, executeAssociationsResult]);

  const assocCurrentHistory = assocStudyGame ? assocStudyGame.history : assocHistory;
  const assocLastMove = assocStudyGame
    ? assocStudyIndex > 0
      ? assocStudyGame.history[assocStudyIndex - 1] || null
      : null
    : assocHistory[assocHistory.length - 1] || null;
  const assocAccuracy = assocStudyGame
    ? assocStudyGame.accuracy
    : computeAssociationsAccuracy(assocHistory);
  const assocActiveStudyMove = assocStudyGame
    ? assocStudyGame.history[
        Math.max(0, Math.min(assocStudyGame.history.length - 1, assocStudyIndex - 1))
      ] || null
    : null;

  return (
    <ErrorBoundary>
      <div className="w-full min-h-[100dvh] lg:h-[100dvh] bg-[#0e1014] flex flex-col select-none">
        {/* Top Bar */}
        <TopBar
          user={user}
          authReady={authReady}
          activeGame={activeGame}
          activeTab={topTab}
          notifications={notifications}
          browserNotifPermission={browserNotifPermission}
          onSelectGame={handleSelectGame}
          onSelectTab={(tab) => {
            setTopTab(tab);
            if (activeGame === 'associations') {
              if (tab === 'matches') {
                setAssocDrawerTab('history');
                setAssocDrawerOpen(true);
              } else if (tab === 'learn') {
                setAssocDrawerTab('lessons');
                setAssocDrawerOpen(true);
              } else {
                setAssocDrawerOpen(false);
              }
              return;
            }
            if (activeGame === 'sudoku') {
              if (tab === 'matches') {
                setSudokuDrawerTab('history');
                setSudokuDrawerOpen(true);
              } else if (tab === 'learn') {
                setSudokuDrawerTab('lessons');
                setSudokuDrawerOpen(true);
              } else {
                setSudokuDrawerOpen(false);
              }
              return;
            }
            if (activeGame === 'quiz') {
              if (tab === 'matches') {
                setQuizDrawerTab('history');
                setQuizDrawerOpen(true);
              } else if (tab === 'learn') {
                setQuizDrawerTab('lessons');
                setQuizDrawerOpen(true);
              } else {
                setQuizDrawerOpen(false);
              }
              return;
            }
            if (activeGame === 'gamao') {
              if (tab === 'matches') {
                setGamaoDrawerTab('history');
                setGamaoDrawerOpen(true);
              } else if (tab === 'learn') {
                setGamaoDrawerTab('lessons');
                setGamaoDrawerOpen(true);
              } else {
                setGamaoDrawerOpen(false);
              }
              return;
            }
            if (activeGame === 'truco') {
              if (tab === 'matches') {
                setTrucoDrawerTab('history');
                setTrucoDrawerOpen(true);
              } else if (tab === 'learn') {
                setTrucoDrawerTab('lessons');
                setTrucoDrawerOpen(true);
              } else {
                setTrucoDrawerOpen(false);
              }
              return;
            }
            if (activeGame === 'home') {
              if (tab === 'matches') {
                handleSelectGame('chess');
                setDrawerTab('history');
                setDrawerOpen(true);
              } else if (tab === 'learn') {
                handleSelectGame('chess');
                if (mode !== 'online') {
                  setMode('learning');
                  setShowHintArrow(true);
                }
                setDrawerOpen(false);
              } else {
                setDrawerOpen(false);
              }
              return;
            }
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
          onOpenMatchFromNotif={(mId, gameType) => {
            if (gameType === 'gamao') {
              handleSelectGame('gamao');
              setGamaoOnlineMatchId(mId);
              setGamaoMode('online');
              setGamaoStudyGame(null);
            } else if (gameType === 'truco') {
              handleSelectGame('truco');
              setTrucoOnlineMatchId(mId);
              setTrucoMode('online');
              setTrucoStudyGame(null);
            } else {
              handleSelectGame('chess');
              setActiveOnlineMatchId(mId);
              setMode('online');
              setStudyGame(null);
            }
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

        {/* Mobile Quick Switcher between Início & Games (horizontally scrollable for 7 clean items) */}
        {activeGame !== 'home' && (
          <div className="md:hidden w-full max-w-[min(96vw,540px)] mx-auto px-2.5 pt-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#14171d] border border-white/10 overflow-x-auto">
              {[
                { id: 'home' as const, label: 'Início' },
                { id: 'chess' as const, label: 'Xadrez' },
                { id: 'truco' as const, label: 'Truco' },
                { id: 'gamao' as const, label: 'Gamão' },
                { id: 'quiz' as const, label: 'Quiz' },
                { id: 'sudoku' as const, label: 'Sudoku' },
                { id: 'associations' as const, label: 'Associações' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    handleSelectGame(item.id);
                    if (item.id === 'home') setTopTab('play');
                  }}
                  className={`min-h-[36px] px-3 rounded-lg text-[11px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activeGame === item.id
                      ? 'bg-[#c89d54] text-[#0e1014] font-semibold'
                      : 'text-[#a8a49c] font-medium hover:text-[#f3f1ec]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Main Responsive Workspace: Home Hub, Xadrez, Truco, Gamão, Quiz, Sudoku OR Associações */}
        {activeGame === 'home' ? (
          <HomeHub
            userId={user?.uid}
            chessActiveMovesCount={analyzedMoves.length}
            chessIsOver={isGameOver}
            trucoPlayerScore={trucoState.playerScore}
            trucoOpponentScore={trucoState.opponentScore}
            trucoHandNumber={trucoState.handNumber}
            trucoIsOver={Boolean(trucoState.matchWinner)}
            trucoHistoryCount={trucoHistory.length}
            gamaoTurnNumber={gamaoState.turnNumber}
            gamaoPipWhite={getPipCount(gamaoState, 'w')}
            gamaoPipBlack={getPipCount(gamaoState, 'b')}
            gamaoIsOver={Boolean(gamaoState.winner)}
            gamaoHistoryCount={gamaoHistory.length}
            quizThemeLabel={quizState.themeLabel}
            quizCurrentIndex={quizState.currentIndex}
            quizTotalQuestions={quizState.questions.length}
            quizScore={quizState.scoreP1 + quizState.scoreP2}
            quizIsOver={quizState.phase === 'completed'}
            quizHistoryCount={quizHistory.length}
            sudokuDifficultyLabel={getDifficultyMeta(sudokuState.difficulty).label}
            sudokuFilledCount={countFilledCells(sudokuState.board)}
            sudokuIsOver={sudokuState.status !== 'active'}
            sudokuHistoryCount={sudokuHistory.length}
            assocDifficultyLabel={getAssociationsDifficultyMeta(assocState.difficulty).label}
            assocCompletedCount={assocState.completedCategoryIds.length}
            assocTotalCategories={assocState.categories.length}
            assocIsOver={assocState.status !== 'active'}
            assocHistoryCount={assocHistory.length}
            chessOnlineMatches={onlineMatches}
            trucoOnlineMatches={trucoOnlineMatches}
            gamaoOnlineMatches={gamaoOnlineMatches}
            chessSavedCount={cloudGames.length}
            trucoSavedCount={trucoCloudGames.length}
            gamaoSavedCount={gamaoCloudGames.length}
            quizSavedCount={quizCloudGames.length}
            sudokuSavedCount={sudokuCloudGames.length}
            assocSavedCount={assocCloudGames.length}
            onPlayChess={() => {
              handleSelectGame('chess');
              setTopTab('play');
            }}
            onLearnChess={() => {
              handleSelectGame('chess');
              if (mode !== 'online') {
                setMode('learning');
                setShowHintArrow(true);
              }
              setTopTab('learn');
            }}
            onNewChess={() => {
              handleSelectGame('chess');
              setDrawerTab('new');
              setDrawerOpen(true);
            }}
            onHistoryChess={() => {
              handleSelectGame('chess');
              setDrawerTab('history');
              setDrawerOpen(true);
              setTopTab('matches');
            }}
            onPlayTruco={() => {
              handleSelectGame('truco');
              setTopTab('play');
            }}
            onLearnTruco={() => {
              handleSelectGame('truco');
              setTrucoDrawerTab('lessons');
              setTrucoDrawerOpen(true);
              setTopTab('learn');
            }}
            onNewTruco={() => {
              handleSelectGame('truco');
              setTrucoDrawerTab('new');
              setTrucoDrawerOpen(true);
            }}
            onHistoryTruco={() => {
              handleSelectGame('truco');
              setTrucoDrawerTab('history');
              setTrucoDrawerOpen(true);
              setTopTab('matches');
            }}
            onPlayGamao={() => {
              handleSelectGame('gamao');
              setTopTab('play');
            }}
            onLearnGamao={() => {
              handleSelectGame('gamao');
              setGamaoDrawerTab('lessons');
              setGamaoDrawerOpen(true);
              setTopTab('learn');
            }}
            onNewGamao={() => {
              handleSelectGame('gamao');
              setGamaoDrawerTab('new');
              setGamaoDrawerOpen(true);
            }}
            onHistoryGamao={() => {
              handleSelectGame('gamao');
              setGamaoDrawerTab('history');
              setGamaoDrawerOpen(true);
              setTopTab('matches');
            }}
            onPlayQuiz={() => {
              handleSelectGame('quiz');
              setQuizStudyGame(null);
              const hasOngoing = quizHistory.length > 0 && quizState.phase !== 'completed';
              setQuizSetupOpen(!hasOngoing);
              setTopTab(quizState.mode === 'learning' ? 'learn' : 'play');
            }}
            onLearnQuiz={() => {
              handleSelectGame('quiz');
              setQuizDrawerTab('lessons');
              setQuizDrawerOpen(true);
              setTopTab('learn');
            }}
            onNewQuiz={() => {
              handleSelectGame('quiz');
              setQuizStudyGame(null);
              setQuizSetupOpen(true);
              setTopTab('play');
            }}
            onHistoryQuiz={() => {
              handleSelectGame('quiz');
              setQuizDrawerTab('history');
              setQuizDrawerOpen(true);
              setTopTab('matches');
            }}
            onPlaySudoku={() => {
              handleSelectGame('sudoku');
              setSudokuStudyGame(null);
              setTopTab(sudokuState.mode === 'learning' ? 'learn' : 'play');
            }}
            onLearnSudoku={() => {
              handleSelectGame('sudoku');
              setSudokuDrawerTab('lessons');
              setSudokuDrawerOpen(true);
              setTopTab('learn');
            }}
            onNewSudoku={() => {
              handleSelectGame('sudoku');
              setSudokuDrawerTab('new');
              setSudokuDrawerOpen(true);
            }}
            onHistorySudoku={() => {
              handleSelectGame('sudoku');
              setSudokuDrawerTab('history');
              setSudokuDrawerOpen(true);
              setTopTab('matches');
            }}
            onPlayAssociations={() => {
              handleSelectGame('associations');
              setAssocStudyGame(null);
              setTopTab(assocState.mode === 'learning' ? 'learn' : 'play');
            }}
            onLearnAssociations={() => {
              handleSelectGame('associations');
              setAssocDrawerTab('lessons');
              setAssocDrawerOpen(true);
              setTopTab('learn');
            }}
            onNewAssociations={() => {
              handleSelectGame('associations');
              setAssocDrawerTab('new');
              setAssocDrawerOpen(true);
            }}
            onHistoryAssociations={() => {
              handleSelectGame('associations');
              setAssocDrawerTab('history');
              setAssocDrawerOpen(true);
              setTopTab('matches');
            }}
            onOpenChessOnlineMatch={(m) => {
              handleSelectGame('chess');
              setActiveOnlineMatchId(m.id);
              setMode('online');
              setStudyGame(null);
              if (user) {
                const myColor: PieceColor = m.blackPlayerId === user.uid ? 'b' : 'w';
                setPlayerColor(myColor);
                setBoardOrientation(myColor);
              }
            }}
            onOpenTrucoOnlineMatch={(m) => {
              handleSelectGame('truco');
              setTrucoOnlineMatchId(m.id);
              setTrucoMode('online');
              setTrucoStudyGame(null);
            }}
            onOpenGamaoOnlineMatch={(m) => {
              handleSelectGame('gamao');
              setGamaoOnlineMatchId(m.id);
              setGamaoMode('online');
              setGamaoStudyGame(null);
            }}
            onOpenAppModal={() => setAndroidModalOpen(true)}
          />
        ) : activeGame === 'chess' ? (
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
        ) : activeGame === 'truco' ? (
        <main className="flex-1 w-full max-w-6xl mx-auto px-2.5 sm:px-5 pt-2 pb-20 lg:pb-4 lg:py-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_370px] gap-3 lg:gap-7 items-center lg:items-start lg:overflow-y-auto">
          <section className="w-full max-w-[min(96vw,540px)] lg:max-w-[min(74vh,580px)] mx-auto flex flex-col items-center">
            <TrucoTable2D
              gameState={trucoDisplayState}
              mode={trucoMode}
              mySide={trucoMySide}
              myName={trucoMyName}
              opponentName={trucoOppName}
              isAiThinking={trucoAiThinking}
              isOnlineWaiting={trucoMode === 'online' && trucoOnlineMatch?.status === 'waiting'}
              isStudying={Boolean(trucoStudyGame)}
              showingHint={trucoShowHint}
              recommendation={trucoRecommendation}
              canUndo={
                trucoMode !== 'online' &&
                !trucoStudyGame &&
                trucoUndoStack.length > 0 &&
                !trucoAiThinking
              }
              soundEnabled={soundEnabled}
              onPlayCard={(cardId, hidden) => {
                const actorSide: TrucoSide =
                  trucoMode === 'local' ? getActiveActor(trucoState) : trucoMySide;
                const res = playTrucoCard(trucoState, actorSide, cardId, hidden);
                if (!res) return;
                setTrucoShowHint(false);
                commitTrucoTransition({
                  stateBefore: trucoState,
                  nextState: res.nextState,
                  side: actorSide,
                  actionType: 'play_card',
                  cardId,
                  playHidden: hidden,
                  actionLabel: res.actionLabel,
                });
              }}
              onAskTruco={() => {
                const actorSide: TrucoSide =
                  trucoMode === 'local' ? getActiveActor(trucoState) : trucoMySide;
                const res = askTrucoRaise(trucoState, actorSide);
                if (!res) return;
                commitTrucoTransition({
                  stateBefore: trucoState,
                  nextState: res.nextState,
                  side: actorSide,
                  actionType: 'ask_truco',
                  actionLabel: res.actionLabel,
                });
              }}
              onRespondBet={(decision) => {
                const actorSide: TrucoSide =
                  trucoMode === 'local' ? getActiveActor(trucoState) : trucoMySide;
                const res = respondToTrucoBet(trucoState, actorSide, decision);
                if (!res) return;
                commitTrucoTransition({
                  stateBefore: trucoState,
                  nextState: res.nextState,
                  side: actorSide,
                  actionType:
                    decision === 'accept'
                      ? 'accept_bet'
                      : decision === 'raise'
                        ? 'raise_bet'
                        : 'fold_bet',
                  actionLabel: res.actionLabel,
                });
              }}
              onRespondMao11={(decision) => {
                const actorSide: TrucoSide =
                  trucoMode === 'local' ? getActiveActor(trucoState) : trucoMySide;
                const res = respondToMaoDe11(trucoState, actorSide, decision);
                if (!res) return;
                commitTrucoTransition({
                  stateBefore: trucoState,
                  nextState: res.nextState,
                  side: actorSide,
                  actionType: decision === 'accept' ? 'accept_11' : 'fold_11',
                  actionLabel: res.actionLabel,
                });
              }}
              onUndo={handleTrucoUndo}
              onToggleHint={() => setTrucoShowHint((prev) => !prev)}
              onNewGame={() => {
                setTrucoDrawerTab('new');
                setTrucoDrawerOpen(true);
              }}
              onOpenHistory={() => {
                setTrucoDrawerTab('history');
                setTrucoDrawerOpen(true);
              }}
              onOpenLessons={() => {
                setTrucoDrawerTab('lessons');
                setTrucoDrawerOpen(true);
              }}
              onToggleSound={handleToggleSound}
              onRematch={() =>
                handleStartTrucoLocalOrAi({
                  mode: trucoMode === 'online' ? 'learning' : trucoMode,
                  difficulty: trucoDifficulty,
                })
              }
            />
          </section>

          <aside className="w-full max-w-[min(96vw,540px)] lg:max-w-none mx-auto">
            <TrucoCoachBar
              mode={trucoMode}
              activeActor={getActiveActor(trucoDisplayState)}
              mySide={trucoMySide}
              isGameOver={Boolean(trucoState.matchWinner)}
              gameOverText={
                trucoState.matchWinner === trucoMySide
                  ? 'Vitória na queda!'
                  : `${trucoOppName} venceu a queda`
              }
              isAiThinking={trucoAiThinking}
              evalScore={trucoEvalScore}
              lastAnalyzedStep={trucoLastAnalyzed}
              recommendation={trucoRecommendation}
              showingHint={trucoShowHint}
              onToggleHint={() => setTrucoShowHint((prev) => !prev)}
              onUndoMistake={handleTrucoUndo}
              canUndo={
                trucoMode !== 'online' &&
                !trucoStudyGame &&
                trucoUndoStack.length > 0 &&
                !trucoAiThinking
              }
              isStudying={Boolean(trucoStudyGame)}
              studyTitle={trucoStudyGame?.title || ''}
              studyIndex={trucoStudyIndex}
              studyTotal={trucoStudyGame?.history.length || 0}
              onStudyStep={(idx) => setTrucoStudyIndex(idx)}
              onExitStudy={() => {
                setTrucoStudyGame(null);
                setTrucoShowHint(false);
              }}
              onlineInviteCode={trucoOnlineMatch?.inviteCode}
              onlineWaiting={trucoOnlineMatch?.status === 'waiting'}
              onCopyInviteLink={handleCopyTrucoInviteLink}
              inviteCopied={trucoInviteCopied}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
              onOpenDetails={() => {
                setTrucoDrawerTab('study');
                setTrucoDrawerOpen(true);
              }}
              onOpenLessons={() => {
                setTrucoDrawerTab('lessons');
                setTrucoDrawerOpen(true);
              }}
            />
          </aside>
        </main>
        ) : activeGame === 'gamao' ? (
        <main className="flex-1 w-full max-w-6xl mx-auto px-2.5 sm:px-5 pt-2 pb-20 lg:pb-4 lg:py-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_370px] gap-3 lg:gap-7 items-center lg:items-start lg:overflow-y-auto">
          <section className="w-full max-w-[min(96vw,580px)] lg:max-w-[660px] mx-auto flex flex-col items-center">
            <GamaoBoard2D
              gameState={gamaoDisplayState}
              mode={gamaoMode}
              myColor={gamaoMyColor}
              myName={gamaoMyName}
              opponentName={gamaoOppName}
              theme={theme}
              isAiThinking={gamaoAiThinking}
              isOnlineWaiting={gamaoMode === 'online' && gamaoOnlineMatch?.status === 'waiting'}
              isStudying={Boolean(gamaoStudyGame)}
              showingHint={gamaoShowHint}
              recommendation={gamaoRecommendation}
              canUndoTurn={
                gamaoMode !== 'online' &&
                !gamaoStudyGame &&
                gamaoUndoStack.length > 0 &&
                !gamaoAiThinking
              }
              canUndoSubMove={
                !gamaoStudyGame && gamaoSubUndoStack.length > 0 && !gamaoAiThinking
              }
              soundEnabled={soundEnabled}
              onRollDice={handleGamaoRollDice}
              onPlaySubMove={handleGamaoSubMove}
              onUndoSubMove={handleGamaoUndoSubMove}
              onPassBlockedTurn={handleGamaoPassBlockedTurn}
              onUndoTurn={handleGamaoUndoTurn}
              onToggleHint={() => setGamaoShowHint((prev) => !prev)}
              onNewGame={() => {
                setGamaoDrawerTab('new');
                setGamaoDrawerOpen(true);
              }}
              onOpenHistory={() => {
                setGamaoDrawerTab('history');
                setGamaoDrawerOpen(true);
              }}
              onOpenLessons={() => {
                setGamaoDrawerTab('lessons');
                setGamaoDrawerOpen(true);
              }}
              onToggleSound={handleToggleSound}
              onRematch={() =>
                handleStartGamaoLocalOrAi({
                  mode: gamaoMode === 'online' ? 'learning' : gamaoMode,
                  difficulty: gamaoDifficulty,
                })
              }
            />
          </section>

          <aside className="w-full max-w-[min(96vw,580px)] lg:max-w-none mx-auto">
            <GamaoCoachBar
              mode={gamaoMode}
              activeTurn={gamaoDisplayState.turn}
              myColor={gamaoMyColor}
              isGameOver={Boolean(gamaoState.winner)}
              gameOverText={
                gamaoState.winner === gamaoMyColor
                  ? 'Vitória no Gamão!'
                  : `${gamaoOppName} venceu!`
              }
              isAiThinking={gamaoAiThinking}
              evalScore={gamaoEvalScore}
              pipWhite={getPipCount(gamaoDisplayState, 'w')}
              pipBlack={getPipCount(gamaoDisplayState, 'b')}
              lastAnalyzedTurn={gamaoLastAnalyzed}
              recommendation={gamaoRecommendation}
              showingHint={gamaoShowHint}
              onToggleHint={() => setGamaoShowHint((prev) => !prev)}
              onUndoMistake={handleGamaoUndoTurn}
              canUndo={
                gamaoMode !== 'online' &&
                !gamaoStudyGame &&
                gamaoUndoStack.length > 0 &&
                !gamaoAiThinking
              }
              isStudying={Boolean(gamaoStudyGame)}
              studyTitle={gamaoStudyGame?.title || ''}
              studyIndex={gamaoStudyIndex}
              studyTotal={gamaoStudyGame?.history.length || 0}
              onStudyStep={(idx) => setGamaoStudyIndex(idx)}
              onExitStudy={() => {
                setGamaoStudyGame(null);
                setGamaoShowHint(false);
              }}
              onlineInviteCode={gamaoOnlineMatch?.inviteCode}
              onlineWaiting={gamaoOnlineMatch?.status === 'waiting'}
              onCopyInviteLink={handleCopyGamaoInviteLink}
              inviteCopied={gamaoInviteCopied}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
              onOpenDetails={() => {
                setGamaoDrawerTab('study');
                setGamaoDrawerOpen(true);
              }}
              onOpenLessons={() => {
                setGamaoDrawerTab('lessons');
                setGamaoDrawerOpen(true);
              }}
            />
          </aside>
        </main>
        ) : activeGame === 'quiz' ? (
        <main className="flex-1 w-full max-w-6xl mx-auto px-2.5 sm:px-5 pt-2 pb-20 lg:pb-4 lg:py-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_370px] gap-3 lg:gap-7 items-start lg:overflow-y-auto">
          <section className="w-full max-w-[min(96vw,700px)] lg:max-w-none mx-auto">
            <QuizBoard2D
              state={quizState}
              history={quizHistory}
              setupOpen={quizSetupOpen}
              onOpenSetup={() => {
                setQuizStudyGame(null);
                setQuizSetupOpen(true);
              }}
              onCloseSetup={() => setQuizSetupOpen(false)}
              onStartQuiz={handleStartQuiz}
              onAnswer={handleQuizAnswer}
              onNextQuestion={handleQuizNext}
              onUseHint={handleQuizHint}
              onReplaySameTheme={() => handleStartQuiz(quizLastStartParams)}
              onOpenReviewDrawer={() => {
                setQuizDrawerTab('study');
                setQuizDrawerOpen(true);
              }}
              customDecks={quizCustomDecks}
              onCreateCustomDeck={handleCreateQuizCustomDeck}
              onDeleteCustomDeck={handleDeleteQuizCustomDeck}
              isStudying={Boolean(quizStudyGame)}
              studyStep={quizActiveStudyStep}
              onExitStudy={() => setQuizStudyGame(null)}
            />
          </section>

          <aside className="w-full max-w-[min(96vw,700px)] lg:max-w-none mx-auto">
            <QuizCoachBar
              mode={quizState.mode}
              themeLabel={quizState.themeLabel}
              currentIndex={quizState.currentIndex}
              totalQuestions={quizState.questions.length}
              scoreP1={quizState.scoreP1}
              scoreP2={quizState.scoreP2}
              streak={quizState.streak}
              bestStreak={quizState.bestStreak}
              accuracy={quizAccuracy}
              isCompleted={quizState.phase === 'completed'}
              lastStep={quizLastStep}
              isStudying={Boolean(quizStudyGame)}
              studyTitle={quizStudyGame?.title || ''}
              studyIndex={quizStudyIndex}
              studyTotal={quizStudyGame?.history.length || 0}
              onStudyStep={(idx) => setQuizStudyIndex(idx)}
              onExitStudy={() => setQuizStudyGame(null)}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
              onOpenThemes={() => {
                setQuizStudyGame(null);
                setQuizSetupOpen(true);
              }}
              onOpenDetails={() => {
                setQuizDrawerTab('study');
                setQuizDrawerOpen(true);
              }}
              onOpenLessons={() => {
                setQuizDrawerTab('lessons');
                setQuizDrawerOpen(true);
              }}
            />
          </aside>
        </main>
        ) : activeGame === 'sudoku' ? (
        <main className="flex-1 w-full max-w-6xl mx-auto px-2.5 sm:px-5 pt-2 pb-20 lg:pb-4 lg:py-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_370px] gap-3 lg:gap-7 items-start lg:overflow-y-auto">
          <section className="w-full max-w-[min(96vw,560px)] lg:max-w-[min(68vh,560px)] mx-auto">
            <SudokuBoard2D
              state={sudokuState}
              selectedCell={sudokuSelectedCell}
              onSelectCell={setSudokuSelectedCell}
              notesMode={sudokuNotesMode}
              onToggleNotesMode={() => setSudokuNotesMode((prev) => !prev)}
              paused={sudokuPaused}
              onTogglePause={() => setSudokuPaused((prev) => !prev)}
              theme={theme}
              activeHint={sudokuActiveHint}
              canUndo={sudokuUndoStack.length > 0 && sudokuState.status === 'active'}
              isStudying={Boolean(sudokuStudyGame)}
              studyMove={sudokuActiveStudyMove}
              onInputDigit={handleSudokuInputDigit}
              onErase={handleSudokuErase}
              onUndo={handleSudokuUndo}
              onRequestHint={handleSudokuHint}
              onFillAutoNotes={handleSudokuAutoNotes}
              onOpenNewGame={() => {
                setSudokuDrawerTab('new');
                setSudokuDrawerOpen(true);
              }}
              onOpenReview={() => {
                setSudokuDrawerTab('study');
                setSudokuDrawerOpen(true);
              }}
              onReplaySameDifficulty={() =>
                handleStartSudoku({
                  difficulty: sudokuState.difficulty,
                  mode: sudokuState.mode,
                })
              }
              onStartNextDifficulty={(diff) =>
                handleStartSudoku({
                  difficulty: diff,
                  mode: sudokuState.mode,
                })
              }
              onExitStudy={() => setSudokuStudyGame(null)}
            />
          </section>

          <aside className="w-full max-w-[min(96vw,560px)] lg:max-w-none mx-auto">
            <SudokuCoachBar
              mode={sudokuState.mode}
              difficulty={sudokuState.difficulty}
              filledCount={countFilledCells(sudokuState.board)}
              mistakes={sudokuState.mistakes}
              maxMistakes={sudokuState.maxMistakes}
              hintsUsed={sudokuState.hintsUsed}
              elapsedSec={sudokuState.elapsedSec}
              accuracy={sudokuAccuracy}
              status={sudokuState.status}
              activeHint={sudokuActiveHint}
              onApplyHint={handleSudokuApplyHint}
              onDismissHint={() => setSudokuActiveHint(null)}
              lastMove={sudokuLastMove}
              isStudying={Boolean(sudokuStudyGame)}
              studyTitle={sudokuStudyGame?.title || ''}
              studyIndex={sudokuStudyIndex}
              studyTotal={sudokuStudyGame?.history.length || 0}
              onStudyStep={(idx) => setSudokuStudyIndex(idx)}
              onExitStudy={() => setSudokuStudyGame(null)}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
              onSelectQuickDifficulty={(diff) =>
                handleStartSudoku({
                  difficulty: diff,
                  mode: sudokuState.mode,
                })
              }
              onOpenNewGame={() => {
                setSudokuDrawerTab('new');
                setSudokuDrawerOpen(true);
              }}
              onOpenDetails={() => {
                setSudokuDrawerTab('study');
                setSudokuDrawerOpen(true);
              }}
              onOpenLessons={() => {
                setSudokuDrawerTab('lessons');
                setSudokuDrawerOpen(true);
              }}
            />
          </aside>
        </main>
        ) : (
        <main className="flex-1 w-full max-w-6xl mx-auto px-2.5 sm:px-5 pt-2 pb-20 lg:pb-4 lg:py-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_370px] gap-3 lg:gap-7 items-start lg:overflow-y-auto">
          <section className="w-full max-w-[min(98vw,740px)] lg:max-w-none mx-auto">
            <AssociationsBoard2D
              state={assocState}
              selection={assocSelection}
              onSelect={setAssocSelection}
              onDropOnDestination={handleAssocDrop}
              onDoubleClickCard={handleAssocDoubleClick}
              onDrawStock={handleAssocDrawStock}
              onUndo={handleAssocUndo}
              canUndo={assocUndoStack.length > 0 && assocState.status === 'active'}
              onRequestHint={handleAssocHint}
              onQuickAutoMove={handleAssocQuickAutoMove}
              activeHint={assocActiveHint}
              shakeKey={assocShakeKey}
              paused={assocPaused}
              onTogglePause={() => setAssocPaused((p) => !p)}
              theme={theme}
              isStudying={Boolean(assocStudyGame)}
              studyMove={assocActiveStudyMove}
              onOpenNewGame={() => {
                setAssocDrawerTab('new');
                setAssocDrawerOpen(true);
              }}
              onOpenReview={() => {
                setAssocDrawerTab('study');
                setAssocDrawerOpen(true);
              }}
              onReplaySame={() =>
                handleStartAssociations({
                  difficulty: assocState.difficulty,
                  mode: assocState.mode,
                  packId: assocState.packId,
                })
              }
              onStartNextDifficulty={(diff) =>
                handleStartAssociations({
                  difficulty: diff,
                  mode: assocState.mode,
                  packId: assocState.packId,
                })
              }
              onSwitchToLearning={() =>
                handleStartAssociations({
                  difficulty: assocState.difficulty,
                  mode: 'learning',
                  packId: assocState.packId,
                })
              }
              onExitStudy={() => setAssocStudyGame(null)}
            />
          </section>

          <aside className="w-full max-w-[min(98vw,740px)] lg:max-w-none mx-auto">
            <AssociationsCoachBar
              mode={assocState.mode}
              difficulty={assocState.difficulty}
              packId={assocState.packId}
              completedCount={assocState.completedCategoryIds.length}
              totalCategories={assocState.categories.length}
              movesUsed={assocState.movesUsed}
              maxMoves={assocState.maxMoves}
              mistakes={assocState.mistakes}
              hintsUsed={assocState.hintsUsed}
              score={assocState.score}
              elapsedSec={assocState.elapsedSec}
              accuracy={assocAccuracy}
              status={assocState.status}
              activeHint={assocActiveHint}
              onApplyHint={handleAssocApplyHint}
              onDismissHint={() => setAssocActiveHint(null)}
              lastMove={assocLastMove}
              isStudying={Boolean(assocStudyGame)}
              studyTitle={assocStudyGame?.title || ''}
              studyIndex={assocStudyIndex}
              studyTotal={assocStudyGame?.history.length || 0}
              onStudyStep={(idx) => setAssocStudyIndex(idx)}
              onExitStudy={() => setAssocStudyGame(null)}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
              onSelectQuickDifficulty={(diff) =>
                handleStartAssociations({
                  difficulty: diff,
                  mode: assocState.mode,
                  packId: assocState.packId,
                })
              }
              onOpenNewGame={() => {
                setAssocDrawerTab('new');
                setAssocDrawerOpen(true);
              }}
              onOpenDetails={() => {
                setAssocDrawerTab('study');
                setAssocDrawerOpen(true);
              }}
              onOpenLessons={() => {
                setAssocDrawerTab('lessons');
                setAssocDrawerOpen(true);
              }}
            />
          </aside>
        </main>
        )}

        {/* Slide-Over Drawer / Mobile Bottom Sheet (Chess) */}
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

        {/* Slide-Over Drawer / Mobile Bottom Sheet (Truco) */}
        <TrucoDrawer
          open={trucoDrawerOpen}
          activeSubTab={trucoDrawerTab}
          onChangeSubTab={setTrucoDrawerTab}
          onClose={() => {
            setTrucoDrawerOpen(false);
            setTopTab(trucoMode === 'learning' ? 'learn' : 'play');
          }}
          user={user}
          onSignIn={() => {
            signInWithGoogle().catch((err) => {
              showToast(err instanceof Error ? err.message : 'Falha ao entrar com Google.');
            });
          }}
          onStartLocalOrAi={handleStartTrucoLocalOrAi}
          onCreateOnlineMatch={handleCreateTrucoOnlineMatch}
          onJoinOnlineMatch={handleJoinTrucoOnlineMatch}
          cloudGames={trucoCloudGames}
          onlineMatches={trucoOnlineMatches}
          onResumeCloudGame={(g) => {
            setTrucoOnlineMatchId(null);
            setTrucoOnlineMatch(null);
            setTrucoStudyGame(null);
            setTrucoGameId(g.id);
            setTrucoSavedInCloud(true);
            setTrucoMode(g.mode);
            setTrucoDifficulty(g.difficulty);
            setTrucoState(g.gameState);
            setTrucoHistory(g.history || []);
            setTrucoUndoStack([]);
            showToast('Queda de Truco restaurada da nuvem!');
          }}
          onStudyCloudGame={(g) => {
            setTrucoStudyGame({
              title:
                g.mode === 'learning'
                  ? 'Aprendizado'
                  : g.mode === 'ai'
                    ? `Vs. Bot (${g.difficulty})`
                    : 'Local 2P',
              history: g.history || [],
              accuracy: g.accuracy,
            });
            setTrucoStudyIndex(g.history?.length || 0);
          }}
          onDeleteCloudGame={(id) => {
            deleteCloudTrucoGame(id).catch(() => {});
          }}
          onOpenOnlineMatch={(m) => {
            setTrucoOnlineMatchId(m.id);
            setTrucoMode('online');
            setTrucoStudyGame(null);
          }}
          currentMode={trucoMode}
          currentHistory={trucoCurrentHistory}
          playerAccuracy={trucoAccuracy}
          isStudying={Boolean(trucoStudyGame)}
          studyIndex={trucoStudyIndex}
          onStudyJump={(idx) => {
            if (!trucoStudyGame) {
              setTrucoStudyGame({
                title: 'Revisão Atual',
                history: trucoHistory,
                accuracy: computeTrucoAccuracy(trucoHistory, trucoMySide),
              });
            }
            setTrucoStudyIndex(idx);
          }}
          onContinueFromStudy={() => {
            const targetState = trucoDisplayState;
            const slicedHistory = trucoStudyGame
              ? trucoStudyGame.history.slice(0, trucoStudyIndex)
              : trucoHistory;
            setTrucoStudyGame(null);
            setTrucoOnlineMatchId(null);
            setTrucoOnlineMatch(null);
            setTrucoGameId(createTrucoGameId());
            setTrucoSavedInCloud(false);
            setTrucoMode('learning');
            setTrucoState(targetState);
            setTrucoHistory(slicedHistory);
            setTrucoUndoStack([]);
            setTrucoShowHint(true);
            showToast('Continuando no Modo Aprendizado.');
          }}
          activeOnlineMatch={trucoOnlineMatch}
          onResignOnline={() => {
            if (!trucoOnlineMatch || !user) return;
            const res = trucoMySide === 'player' ? 'guest_win' : 'host_win';
            resignTrucoOnlineMatch({
              matchId: trucoOnlineMatch.id,
              userId: user.uid,
              result: res,
            }).catch(() => {});
          }}
          onCopyInviteLink={handleCopyTrucoInviteLink}
          inviteCopied={trucoInviteCopied}
        />

        {/* Slide-Over Drawer / Mobile Bottom Sheet (Gamão) */}
        <GamaoDrawer
          open={gamaoDrawerOpen}
          activeSubTab={gamaoDrawerTab}
          onChangeSubTab={setGamaoDrawerTab}
          onClose={() => {
            setGamaoDrawerOpen(false);
            setTopTab(gamaoMode === 'learning' ? 'learn' : 'play');
          }}
          user={user}
          onSignIn={() => {
            signInWithGoogle().catch((err) => {
              showToast(err instanceof Error ? err.message : 'Falha ao entrar com Google.');
            });
          }}
          onStartLocalOrAi={handleStartGamaoLocalOrAi}
          onCreateOnlineMatch={handleCreateGamaoOnlineMatch}
          onJoinOnlineMatch={handleJoinGamaoOnlineMatch}
          cloudGames={gamaoCloudGames}
          onlineMatches={gamaoOnlineMatches}
          onResumeCloudGame={(g) => {
            setGamaoOnlineMatchId(null);
            setGamaoOnlineMatch(null);
            setGamaoStudyGame(null);
            setGamaoGameId(g.id);
            setGamaoSavedInCloud(true);
            setGamaoMode(g.mode);
            setGamaoDifficulty(g.difficulty);
            setGamaoState({
              ...g.gameState,
              dice: null,
              remainingDice: [],
              turnMoves: [],
            });
            setGamaoHistory(g.history || []);
            setGamaoUndoStack([]);
            setGamaoSubUndoStack([]);
            setGamaoTurnBaseBoard(null);
            showToast('Partida de Gamão restaurada da nuvem!');
          }}
          onStudyCloudGame={(g) => {
            setGamaoStudyGame({
              title:
                g.mode === 'learning'
                  ? 'Aprendizado'
                  : g.mode === 'ai'
                    ? `Vs. Bot (${g.difficulty})`
                    : 'Local 2P',
              history: g.history || [],
              accuracy: g.accuracy,
            });
            setGamaoStudyIndex(g.history?.length || 0);
          }}
          onDeleteCloudGame={(id) => {
            deleteCloudGamaoGame(id).catch(() => {});
          }}
          onOpenOnlineMatch={(m) => {
            setGamaoOnlineMatchId(m.id);
            setGamaoMode('online');
            setGamaoStudyGame(null);
          }}
          currentMode={gamaoMode}
          currentHistory={gamaoCurrentHistory}
          playerAccuracy={gamaoAccuracy}
          isStudying={Boolean(gamaoStudyGame)}
          studyIndex={gamaoStudyIndex}
          onStudyJump={(idx) => {
            if (!gamaoStudyGame) {
              setGamaoStudyGame({
                title: 'Revisão Atual',
                history: gamaoHistory,
                accuracy: computeGamaoAccuracy(gamaoHistory, gamaoMyColor),
              });
            }
            setGamaoStudyIndex(idx);
          }}
          onContinueFromStudy={() => {
            const targetState: GamaoGameState = {
              ...gamaoDisplayState,
              dice: null,
              remainingDice: [],
              turnMoves: [],
            };
            const slicedHistory = gamaoStudyGame
              ? gamaoStudyGame.history.slice(0, gamaoStudyIndex)
              : gamaoHistory;
            setGamaoStudyGame(null);
            setGamaoOnlineMatchId(null);
            setGamaoOnlineMatch(null);
            setGamaoGameId(createGamaoGameId());
            setGamaoSavedInCloud(false);
            setGamaoMode('learning');
            setGamaoState(targetState);
            setGamaoHistory(slicedHistory);
            setGamaoUndoStack([]);
            setGamaoSubUndoStack([]);
            setGamaoTurnBaseBoard(null);
            setGamaoShowHint(true);
            showToast('Continuando Gamão no Modo Aprendizado.');
          }}
          activeOnlineMatch={gamaoOnlineMatch}
          onResignOnline={() => {
            if (!gamaoOnlineMatch || !user) return;
            const res = gamaoMyColor === 'w' ? 'guest_win' : 'host_win';
            resignGamaoOnlineMatch({
              matchId: gamaoOnlineMatch.id,
              userId: user.uid,
              result: res,
            }).catch(() => {});
          }}
          onCopyInviteLink={handleCopyGamaoInviteLink}
          inviteCopied={gamaoInviteCopied}
        />

        {/* Slide-Over Drawer / Mobile Bottom Sheet (Quiz Temático) */}
        <QuizDrawer
          open={quizDrawerOpen}
          activeSubTab={quizDrawerTab}
          onChangeSubTab={setQuizDrawerTab}
          onClose={() => {
            setQuizDrawerOpen(false);
            setTopTab(quizState.mode === 'learning' ? 'learn' : 'play');
          }}
          user={user}
          onSignIn={() => {
            signInWithGoogle().catch((err) => {
              showToast(err instanceof Error ? err.message : 'Falha ao entrar com Google.');
            });
          }}
          onStartQuiz={handleStartQuiz}
          onOpenThemeSetup={() => {
            setQuizStudyGame(null);
            setQuizSetupOpen(true);
          }}
          cloudGames={quizCloudGames}
          onResumeCloudGame={(g) => {
            quizCompletedSavedRef.current = g.status === 'completed';
            setQuizStudyGame(null);
            setQuizGameId(g.id);
            setQuizSavedInCloud(true);
            setQuizState(g.gameState);
            setQuizHistory(g.history || []);
            setQuizSetupOpen(false);
            showToast(`Quiz "${g.themeLabel}" restaurado da nuvem!`);
          }}
          onStudyCloudGame={(g) => {
            setQuizStudyGame({
              title: g.themeLabel,
              history: g.history || [],
              accuracy: g.accuracy,
            });
            setQuizStudyIndex(g.history?.length || 0);
            setQuizSetupOpen(false);
          }}
          onDeleteCloudGame={(id) => {
            deleteCloudQuizGame(id).catch(() => {});
          }}
          currentHistory={quizCurrentHistory}
          accuracy={quizAccuracy}
          isStudying={Boolean(quizStudyGame)}
          studyIndex={quizStudyIndex}
          onStudyJump={(idx) => {
            if (!quizStudyGame) {
              setQuizStudyGame({
                title: quizState.themeLabel,
                history: quizHistory,
                accuracy: computeQuizAccuracy(quizHistory),
              });
            }
            setQuizStudyIndex(idx);
            setQuizSetupOpen(false);
          }}
          onContinueFromStudy={() => {
            setQuizStudyGame(null);
            setQuizSetupOpen(true);
          }}
        />

        {/* Slide-Over Drawer / Mobile Bottom Sheet (Sudoku Clássico) */}
        <SudokuDrawer
          open={sudokuDrawerOpen}
          activeSubTab={sudokuDrawerTab}
          onChangeSubTab={setSudokuDrawerTab}
          onClose={() => {
            setSudokuDrawerOpen(false);
            setTopTab(sudokuState.mode === 'learning' ? 'learn' : 'play');
          }}
          user={user}
          onSignIn={() => {
            signInWithGoogle().catch((err) => {
              showToast(err instanceof Error ? err.message : 'Falha ao entrar com Google.');
            });
          }}
          currentDifficulty={sudokuState.difficulty}
          currentMode={sudokuState.mode}
          onStartSudoku={handleStartSudoku}
          cloudGames={sudokuCloudGames}
          onResumeCloudGame={(g) => {
            sudokuCompletedSavedRef.current = g.status === 'completed';
            setSudokuStudyGame(null);
            setSudokuGameId(g.id);
            setSudokuSavedInCloud(true);
            setSudokuState({
              ...g.gameState,
              notes: g.gameState.notes || {},
            });
            setSudokuHistory(g.history || []);
            setSudokuUndoStack([]);
            setSudokuSelectedCell(null);
            setSudokuActiveHint(null);
            setSudokuPaused(false);
            showToast(`Sudoku (${getDifficultyMeta(g.difficulty).label}) restaurado da nuvem!`);
          }}
          onStudyCloudGame={(g) => {
            setSudokuStudyGame({
              title: getDifficultyMeta(g.difficulty).label,
              history: g.history || [],
              accuracy: g.accuracy,
            });
            setSudokuStudyIndex(g.history?.length || 0);
            setSudokuActiveHint(null);
          }}
          onDeleteCloudGame={(id) => {
            deleteCloudSudokuGame(id).catch(() => {});
          }}
          currentHistory={sudokuCurrentHistory}
          accuracy={sudokuAccuracy}
          isStudying={Boolean(sudokuStudyGame)}
          studyIndex={sudokuStudyIndex}
          onStudyJump={(idx) => {
            if (!sudokuStudyGame) {
              setSudokuStudyGame({
                title: getDifficultyMeta(sudokuState.difficulty).label,
                history: sudokuHistory,
                accuracy: computeSudokuAccuracy(sudokuHistory),
              });
            }
            setSudokuStudyIndex(idx);
            setSudokuActiveHint(null);
          }}
          onContinueFromStudy={() => {
            setSudokuStudyGame(null);
          }}
        />

        {/* Slide-Over Drawer / Mobile Bottom Sheet (Associações Solitário) */}
        <AssociationsDrawer
          open={assocDrawerOpen}
          activeSubTab={assocDrawerTab}
          onChangeSubTab={setAssocDrawerTab}
          onClose={() => {
            setAssocDrawerOpen(false);
            setTopTab(assocState.mode === 'learning' ? 'learn' : 'play');
          }}
          user={user}
          onSignIn={() => {
            signInWithGoogle().catch((err) => {
              showToast(err instanceof Error ? err.message : 'Falha ao entrar com Google.');
            });
          }}
          currentDifficulty={assocState.difficulty}
          currentMode={assocState.mode}
          currentPackId={assocState.packId}
          onStartAssociations={handleStartAssociations}
          cloudGames={assocCloudGames}
          onResumeCloudGame={(g) => {
            assocCompletedSavedRef.current = g.status === 'completed';
            setAssocStudyGame(null);
            setAssocGameId(g.id);
            setAssocSavedInCloud(true);
            setAssocState(g.gameState);
            setAssocHistory(g.history || []);
            setAssocUndoStack([]);
            setAssocSelection(null);
            setAssocActiveHint(null);
            setAssocPaused(false);
            showToast(
              `Associações (${getAssociationsDifficultyMeta(g.difficulty).label}) restaurado da nuvem!`
            );
          }}
          onStudyCloudGame={(g) => {
            setAssocStudyGame({
              title: getAssociationsDifficultyMeta(g.difficulty).label,
              history: g.history || [],
              accuracy: g.accuracy,
            });
            setAssocStudyIndex(g.history?.length || 0);
            setAssocActiveHint(null);
          }}
          onDeleteCloudGame={(id) => {
            deleteCloudAssociationsGame(id).catch(() => {});
          }}
          currentHistory={assocCurrentHistory}
          accuracy={assocAccuracy}
          isStudying={Boolean(assocStudyGame)}
          studyIndex={assocStudyIndex}
          onStudyJump={(idx) => {
            if (!assocStudyGame) {
              setAssocStudyGame({
                title: getAssociationsDifficultyMeta(assocState.difficulty).label,
                history: assocHistory,
                accuracy: computeAssociationsAccuracy(assocHistory),
              });
            }
            setAssocStudyIndex(idx);
            setAssocActiveHint(null);
          }}
          onContinueFromStudy={() => {
            setAssocStudyGame(null);
          }}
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
