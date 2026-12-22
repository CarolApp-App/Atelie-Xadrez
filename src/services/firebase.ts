import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  BLUEPRINT_LIMITS,
  type AnalyzedMove,
  type BoardTheme,
  type GameRecord,
  type OnlineMatchRecord,
  type UserProfile,
} from '../types/chess';
import type {
  TrucoAnalyzedStep,
  TrucoGameRecord,
  TrucoGameState,
  TrucoOnlineMatchRecord,
} from '../types/truco';
import type {
  GamaoAnalyzedTurn,
  GamaoGameRecord,
  GamaoGameState,
  GamaoOnlineMatchRecord,
} from '../types/gamao';
import type { QuizAnalyzedStep, QuizGameRecord } from '../types/quiz';
import type { SudokuAnalyzedMove, SudokuGameRecord } from '../types/sudoku';
import type {
  AssociationsAnalyzedMove,
  AssociationsCard,
  AssociationsGameRecord,
  AssociationsGameState,
} from '../types/associations';
import { createInitialTrucoGame } from './trucoEngine';
import { createInitialGamaoGame, getPipCount } from './gamaoEngine';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Verifique a configuração do Firebase: cliente offline.');
    }
  }
}

testConnection();

function clampStr(val: string, maxLen: number): string {
  return (val || '').slice(0, maxLen);
}

function sanitizeMoves(moves: AnalyzedMove[]): AnalyzedMove[] {
  return moves.slice(0, BLUEPRINT_LIMITS.MAX_MOVES).map((m) => ({
    san: clampStr(m.san, 16),
    from: clampStr(m.from, 4),
    to: clampStr(m.to, 4),
    fenAfter: clampStr(m.fenAfter, BLUEPRINT_LIMITS.FEN_MAX),
    evalCp: Number.isFinite(m.evalCp) ? Math.round(m.evalCp) : 0,
    classification: m.classification || 'good',
    bestMoveSan: clampStr(m.bestMoveSan || m.san, 16),
    ...(m.bestMoveFrom ? { bestMoveFrom: clampStr(m.bestMoveFrom, 4) } : {}),
    ...(m.bestMoveTo ? { bestMoveTo: clampStr(m.bestMoveTo, 4) } : {}),
    comment: clampStr(m.comment || '', 280),
    ...(typeof m.cpLoss === 'number' ? { cpLoss: Math.round(m.cpLoss) } : {}),
  }));
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const profile: UserProfile = {
      uid: user.uid,
      displayName: clampStr(user.displayName || user.email?.split('@')[0] || 'Enxadrista', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
      email: clampStr(user.email || 'user@atelier.chess', BLUEPRINT_LIMITS.EMAIL_MAX),
      ...(user.photoURL ? { photoURL: clampStr(user.photoURL, BLUEPRINT_LIMITS.PHOTO_URL_MAX) } : {}),
      preferredTheme: 'walnut',
      soundEnabled: true,
      notificationsEnabled: true,
      stats: {
        wins: 0,
        losses: 0,
        draws: 0,
        gamesPlayed: 0,
      },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profile);
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  prefs: Partial<Pick<UserProfile, 'preferredTheme' | 'soundEnabled' | 'notificationsEnabled' | 'stats'>>
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    await updateDoc(ref, {
      ...prefs,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveCloudGame(game: GameRecord, isNew: boolean): Promise<void> {
  const path = `games/${game.id}`;
  const ref = doc(db, 'games', game.id);

  const sanitized: Record<string, unknown> = {
    id: clampStr(game.id, BLUEPRINT_LIMITS.ID_MAX),
    ownerId: clampStr(game.ownerId, BLUEPRINT_LIMITS.ID_MAX),
    mode: game.mode,
    difficulty: game.difficulty,
    playerColor: game.playerColor,
    fen: clampStr(game.fen, BLUEPRINT_LIMITS.FEN_MAX),
    pgn: clampStr(game.pgn, BLUEPRINT_LIMITS.PGN_MAX),
    turn: game.turn,
    status: game.status,
    result: game.result,
    resultReason: clampStr(game.resultReason, BLUEPRINT_LIMITS.REASON_MAX),
    moveCount: Math.min(game.moveCount, BLUEPRINT_LIMITS.MAX_MOVES),
    moves: sanitizeMoves(game.moves),
    whiteAccuracy: Math.max(0, Math.min(100, Math.round(game.whiteAccuracy))),
    blackAccuracy: Math.max(0, Math.min(100, Math.round(game.blackAccuracy))),
    whiteTimeLeft: Math.max(0, Math.round(game.whiteTimeLeft)),
    blackTimeLeft: Math.max(0, Math.round(game.blackTimeLeft)),
    timeControl: clampStr(game.timeControl, 24),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      sanitized.createdAt = serverTimestamp();
      await setDoc(ref, sanitized);
    } else {
      await updateDoc(ref, {
        fen: sanitized.fen,
        pgn: sanitized.pgn,
        turn: sanitized.turn,
        status: sanitized.status,
        result: sanitized.result,
        resultReason: sanitized.resultReason,
        moveCount: sanitized.moveCount,
        moves: sanitized.moves,
        whiteAccuracy: sanitized.whiteAccuracy,
        blackAccuracy: sanitized.blackAccuracy,
        whiteTimeLeft: sanitized.whiteTimeLeft,
        blackTimeLeft: sanitized.blackTimeLeft,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export function subscribeUserGames(
  uid: string,
  onData: (games: GameRecord[]) => void
): Unsubscribe {
  const path = 'games';
  const q = query(
    collection(db, 'games'),
    where('ownerId', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: GameRecord[] = snapshot.docs.map((d) => {
        const data = d.data() as GameRecord & { updatedAt?: { toMillis?: () => number } };
        return {
          ...data,
          updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : Date.now(),
        };
      });
      list.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function deleteCloudGame(gameId: string): Promise<void> {
  const path = `games/${gameId}`;
  try {
    await deleteDoc(doc(db, 'games', gameId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'XAD-';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function createOnlineMatch(params: {
  matchId: string;
  host: User;
  hostColorChoice: 'w' | 'b' | 'random';
  timeControl: string;
  initialSeconds: number;
}): Promise<OnlineMatchRecord> {
  const { matchId, host, hostColorChoice, timeControl, initialSeconds } = params;
  const path = `onlineMatches/${matchId}`;
  const inviteCode = generateInviteCode();
  const hostName = clampStr(host.displayName || host.email?.split('@')[0] || 'Anfitrião', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);

  const chosenColor: 'w' | 'b' =
    hostColorChoice === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : hostColorChoice;

  const initialFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const docData: Record<string, unknown> = {
    id: clampStr(matchId, BLUEPRINT_LIMITS.ID_MAX),
    inviteCode,
    hostId: host.uid,
    hostName,
    guestId: '',
    guestName: '',
    whitePlayerId: chosenColor === 'w' ? host.uid : '',
    blackPlayerId: chosenColor === 'b' ? host.uid : '',
    whitePlayerName: chosenColor === 'w' ? hostName : 'Aguardando amigo...',
    blackPlayerName: chosenColor === 'b' ? hostName : 'Aguardando amigo...',
    participantIds: [host.uid],
    fen: initialFen,
    pgn: '',
    turn: 'w',
    status: 'waiting',
    result: 'ongoing',
    resultReason: '',
    lastMoveFrom: '',
    lastMoveTo: '',
    lastMoveSan: '',
    lastMoveBy: '',
    moveCount: 0,
    moves: [],
    timeControl: clampStr(timeControl, 24),
    whiteTimeLeft: initialSeconds,
    blackTimeLeft: initialSeconds,
    drawOfferBy: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'onlineMatches', matchId), docData);
    return {
      ...(docData as unknown as OnlineMatchRecord),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function findAndJoinMatchByCode(
  codeOrId: string,
  guest: User
): Promise<OnlineMatchRecord | null> {
  const clean = codeOrId.trim().toUpperCase();
  const path = 'onlineMatches';
  try {
    // Try direct document ID first
    let matchSnap = await getDoc(doc(db, 'onlineMatches', codeOrId.trim()));
    if (!matchSnap.exists()) {
      const q = query(
        collection(db, 'onlineMatches'),
        where('inviteCode', '==', clean),
        limit(5)
      );
      const querySnap = await getDocs(q);
      const waitingDoc = querySnap.docs.find((d) => d.data().status === 'waiting') || querySnap.docs[0];
      if (!waitingDoc) return null;
      matchSnap = waitingDoc;
    }

    const match = matchSnap.data() as OnlineMatchRecord;
    if (match.participantIds.includes(guest.uid)) {
      return match;
    }
    if (match.status !== 'waiting' || match.guestId !== '') {
      throw new Error('Esta partida já está em andamento com outro jogador.');
    }

    const guestName = clampStr(
      guest.displayName || guest.email?.split('@')[0] || 'Convidado',
      BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
    );

    const whitePlayerId = match.whitePlayerId || guest.uid;
    const blackPlayerId = match.blackPlayerId || guest.uid;
    const whitePlayerName = match.whitePlayerId ? match.whitePlayerName : guestName;
    const blackPlayerName = match.blackPlayerId ? match.blackPlayerName : guestName;

    const updatePayload = {
      guestId: guest.uid,
      guestName,
      whitePlayerId,
      blackPlayerId,
      whitePlayerName,
      blackPlayerName,
      participantIds: [match.hostId, guest.uid],
      status: 'active' as const,
      updatedAt: serverTimestamp(),
    };

    await updateDoc(doc(db, 'onlineMatches', match.id), updatePayload);
    return {
      ...match,
      ...updatePayload,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('andamento')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitOnlineMove(params: {
  matchId: string;
  userId: string;
  fen: string;
  pgn: string;
  turn: 'w' | 'b';
  status: 'active' | 'completed';
  result: 'ongoing' | 'white_win' | 'black_win' | 'draw';
  resultReason: string;
  lastMoveFrom: string;
  lastMoveTo: string;
  lastMoveSan: string;
  moveCount: number;
  moves: AnalyzedMove[];
  whiteTimeLeft: number;
  blackTimeLeft: number;
}): Promise<void> {
  const path = `onlineMatches/${params.matchId}`;
  try {
    await updateDoc(doc(db, 'onlineMatches', params.matchId), {
      fen: clampStr(params.fen, BLUEPRINT_LIMITS.FEN_MAX),
      pgn: clampStr(params.pgn, BLUEPRINT_LIMITS.PGN_MAX),
      turn: params.turn,
      status: params.status,
      result: params.result,
      resultReason: clampStr(params.resultReason, BLUEPRINT_LIMITS.REASON_MAX),
      lastMoveFrom: clampStr(params.lastMoveFrom, 4),
      lastMoveTo: clampStr(params.lastMoveTo, 4),
      lastMoveSan: clampStr(params.lastMoveSan, 16),
      lastMoveBy: params.userId,
      moveCount: Math.min(params.moveCount, BLUEPRINT_LIMITS.MAX_MOVES),
      moves: sanitizeMoves(params.moves),
      whiteTimeLeft: Math.max(0, Math.round(params.whiteTimeLeft)),
      blackTimeLeft: Math.max(0, Math.round(params.blackTimeLeft)),
      drawOfferBy: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOnlineMatchOutcome(params: {
  matchId: string;
  status: 'active' | 'completed';
  result: 'ongoing' | 'white_win' | 'black_win' | 'draw';
  resultReason: string;
  drawOfferBy: string;
  whiteTimeLeft: number;
  blackTimeLeft: number;
}): Promise<void> {
  const path = `onlineMatches/${params.matchId}`;
  try {
    await updateDoc(doc(db, 'onlineMatches', params.matchId), {
      status: params.status,
      result: params.result,
      resultReason: clampStr(params.resultReason, BLUEPRINT_LIMITS.REASON_MAX),
      drawOfferBy: clampStr(params.drawOfferBy, BLUEPRINT_LIMITS.ID_MAX),
      whiteTimeLeft: Math.max(0, Math.round(params.whiteTimeLeft)),
      blackTimeLeft: Math.max(0, Math.round(params.blackTimeLeft)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelWaitingMatch(matchId: string): Promise<void> {
  const path = `onlineMatches/${matchId}`;
  try {
    await deleteDoc(doc(db, 'onlineMatches', matchId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeOnlineMatch(
  matchId: string,
  onData: (match: OnlineMatchRecord | null) => void
): Unsubscribe {
  const path = `onlineMatches/${matchId}`;
  return onSnapshot(
    doc(db, 'onlineMatches', matchId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data() as OnlineMatchRecord & { updatedAt?: { toMillis?: () => number } };
      onData({
        ...data,
        updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : Date.now(),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeUserOnlineMatches(
  uid: string,
  onData: (matches: OnlineMatchRecord[]) => void
): Unsubscribe {
  const path = 'onlineMatches';
  const q = query(
    collection(db, 'onlineMatches'),
    where('participantIds', 'array-contains', uid),
    limit(30)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => {
        const data = d.data() as OnlineMatchRecord & { updatedAt?: { toMillis?: () => number } };
        return {
          ...data,
          updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : Date.now(),
        };
      });
      list.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export type ThemePreference = BoardTheme;

// ============================================================================
// Truco Cloud Save & Real-Time Online Multiplayer
// ============================================================================

function sanitizeTrucoHistory(history: TrucoAnalyzedStep[]): TrucoAnalyzedStep[] {
  return history.slice(-280).map((item, idx) => ({
    stepNumber: Number.isFinite(item.stepNumber) ? item.stepNumber : idx + 1,
    handNumber: Math.max(1, Math.min(100, Math.round(item.handNumber || 1))),
    side: item.side === 'opponent' ? 'opponent' : 'player',
    actionLabel: clampStr(item.actionLabel, 60),
    evalScore: Math.max(0, Math.min(100, Math.round(item.evalScore ?? 50))),
    classification: item.classification || 'good',
    bestActionLabel: clampStr(item.bestActionLabel, 60),
    comment: clampStr(item.comment, 240),
    snapshot: item.snapshot,
  }));
}

export function generateTrucoInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'TRU-';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function saveCloudTrucoGame(
  game: TrucoGameRecord,
  isNew: boolean
): Promise<void> {
  const path = `trucoGames/${game.id}`;
  const ref = doc(db, 'trucoGames', game.id);

  const sanitized: Record<string, unknown> = {
    id: clampStr(game.id, BLUEPRINT_LIMITS.ID_MAX),
    ownerId: clampStr(game.ownerId, BLUEPRINT_LIMITS.ID_MAX),
    mode: game.mode,
    difficulty: game.difficulty,
    status: game.status,
    result: game.result,
    resultReason: clampStr(game.resultReason, BLUEPRINT_LIMITS.REASON_MAX),
    playerScore: Math.max(0, Math.min(12, Math.round(game.playerScore))),
    opponentScore: Math.max(0, Math.min(12, Math.round(game.opponentScore))),
    handNumber: Math.max(1, Math.min(100, Math.round(game.handNumber))),
    moveCount: Math.max(0, Math.min(300, Math.round(game.moveCount))),
    accuracy: Math.max(0, Math.min(100, Math.round(game.accuracy))),
    gameState: game.gameState,
    history: sanitizeTrucoHistory(game.history),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      sanitized.createdAt = serverTimestamp();
      await setDoc(ref, sanitized);
    } else {
      await updateDoc(ref, {
        status: sanitized.status,
        result: sanitized.result,
        resultReason: sanitized.resultReason,
        playerScore: sanitized.playerScore,
        opponentScore: sanitized.opponentScore,
        handNumber: sanitized.handNumber,
        moveCount: sanitized.moveCount,
        accuracy: sanitized.accuracy,
        gameState: sanitized.gameState,
        history: sanitized.history,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export function subscribeUserTrucoGames(
  uid: string,
  onData: (games: TrucoGameRecord[]) => void
): Unsubscribe {
  const path = 'trucoGames';
  const q = query(
    collection(db, 'trucoGames'),
    where('ownerId', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: TrucoGameRecord[] = snapshot.docs.map((d) => {
        const data = d.data() as TrucoGameRecord & { updatedAt?: { toMillis?: () => number } };
        return {
          ...data,
          updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : Date.now(),
        };
      });
      list.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function deleteCloudTrucoGame(gameId: string): Promise<void> {
  const path = `trucoGames/${gameId}`;
  try {
    await deleteDoc(doc(db, 'trucoGames', gameId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createTrucoOnlineMatch(params: {
  matchId: string;
  host: User;
}): Promise<TrucoOnlineMatchRecord> {
  const { matchId, host } = params;
  const path = `trucoOnlineMatches/${matchId}`;
  const inviteCode = generateTrucoInviteCode();
  const hostName = clampStr(
    host.displayName || host.email?.split('@')[0] || 'Anfitrião',
    BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
  );
  const initialState = createInitialTrucoGame('player');

  const docData: Record<string, unknown> = {
    id: clampStr(matchId, BLUEPRINT_LIMITS.ID_MAX),
    inviteCode,
    hostId: host.uid,
    hostName,
    guestId: '',
    guestName: '',
    participantIds: [host.uid],
    status: 'waiting',
    result: 'ongoing',
    resultReason: '',
    hostScore: 0,
    guestScore: 0,
    handNumber: 1,
    turn: 'host',
    lastMoveBy: '',
    lastActionLabel: '',
    moveCount: 0,
    gameState: initialState,
    history: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'trucoOnlineMatches', matchId), docData);
    return {
      ...(docData as unknown as TrucoOnlineMatchRecord),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function findAndJoinTrucoMatchByCode(
  codeOrId: string,
  guest: User
): Promise<TrucoOnlineMatchRecord | null> {
  const clean = codeOrId.trim().toUpperCase();
  const path = 'trucoOnlineMatches';
  try {
    let matchSnap = await getDoc(doc(db, 'trucoOnlineMatches', codeOrId.trim()));
    if (!matchSnap.exists()) {
      const q = query(
        collection(db, 'trucoOnlineMatches'),
        where('inviteCode', '==', clean),
        limit(5)
      );
      const querySnap = await getDocs(q);
      const waitingDoc =
        querySnap.docs.find((d) => d.data().status === 'waiting') || querySnap.docs[0];
      if (!waitingDoc) return null;
      matchSnap = waitingDoc;
    }

    const match = matchSnap.data() as TrucoOnlineMatchRecord;
    if (match.participantIds.includes(guest.uid)) {
      return match;
    }
    if (match.status !== 'waiting' || match.guestId !== '') {
      throw new Error('Esta sala de Truco já está em andamento com outro jogador.');
    }

    const guestName = clampStr(
      guest.displayName || guest.email?.split('@')[0] || 'Convidado',
      BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
    );

    const updatePayload = {
      guestId: guest.uid,
      guestName,
      participantIds: [match.hostId, guest.uid],
      status: 'active' as const,
      updatedAt: serverTimestamp(),
    };

    await updateDoc(doc(db, 'trucoOnlineMatches', match.id), updatePayload);
    return {
      ...match,
      ...updatePayload,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('andamento')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitTrucoOnlineAction(params: {
  matchId: string;
  userId: string;
  turn: 'host' | 'guest';
  status: 'active' | 'completed';
  result: 'ongoing' | 'host_win' | 'guest_win';
  resultReason: string;
  hostScore: number;
  guestScore: number;
  handNumber: number;
  lastActionLabel: string;
  moveCount: number;
  gameState: TrucoGameState;
  history: TrucoAnalyzedStep[];
}): Promise<void> {
  const path = `trucoOnlineMatches/${params.matchId}`;
  try {
    await updateDoc(doc(db, 'trucoOnlineMatches', params.matchId), {
      turn: params.turn,
      status: params.status,
      result: params.result,
      resultReason: clampStr(params.resultReason, BLUEPRINT_LIMITS.REASON_MAX),
      hostScore: Math.max(0, Math.min(12, Math.round(params.hostScore))),
      guestScore: Math.max(0, Math.min(12, Math.round(params.guestScore))),
      handNumber: Math.max(1, Math.min(100, Math.round(params.handNumber))),
      lastMoveBy: params.userId,
      lastActionLabel: clampStr(params.lastActionLabel, BLUEPRINT_LIMITS.REASON_MAX),
      moveCount: Math.max(0, Math.min(300, Math.round(params.moveCount))),
      gameState: params.gameState,
      history: sanitizeTrucoHistory(params.history),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function resignTrucoOnlineMatch(params: {
  matchId: string;
  userId: string;
  result: 'host_win' | 'guest_win';
}): Promise<void> {
  const path = `trucoOnlineMatches/${params.matchId}`;
  try {
    await updateDoc(doc(db, 'trucoOnlineMatches', params.matchId), {
      status: 'completed',
      result: params.result,
      resultReason: 'Desistência',
      lastMoveBy: params.userId,
      lastActionLabel: 'Desistiu da partida',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelWaitingTrucoMatch(matchId: string): Promise<void> {
  const path = `trucoOnlineMatches/${matchId}`;
  try {
    await deleteDoc(doc(db, 'trucoOnlineMatches', matchId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeTrucoOnlineMatch(
  matchId: string,
  onData: (match: TrucoOnlineMatchRecord | null) => void
): Unsubscribe {
  const path = `trucoOnlineMatches/${matchId}`;
  return onSnapshot(
    doc(db, 'trucoOnlineMatches', matchId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data() as TrucoOnlineMatchRecord & {
        updatedAt?: { toMillis?: () => number };
      };
      onData({
        ...data,
        updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : Date.now(),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeUserTrucoOnlineMatches(
  uid: string,
  onData: (matches: TrucoOnlineMatchRecord[]) => void
): Unsubscribe {
  const path = 'trucoOnlineMatches';
  const q = query(
    collection(db, 'trucoOnlineMatches'),
    where('participantIds', 'array-contains', uid),
    limit(30)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => {
        const data = d.data() as TrucoOnlineMatchRecord & {
          updatedAt?: { toMillis?: () => number };
        };
        return {
          ...data,
          updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : Date.now(),
        };
      });
      list.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// ============================================================================
// Gamão Cloud Save & Real-Time Online Multiplayer
// ============================================================================

function sanitizeGamaoHistory(history: GamaoAnalyzedTurn[]): GamaoAnalyzedTurn[] {
  return history.slice(-380).map((item, idx) => ({
    stepNumber: Number.isFinite(item.stepNumber) ? item.stepNumber : idx + 1,
    turnNumber: Math.max(1, Math.min(400, Math.round(item.turnNumber || 1))),
    side: item.side === 'b' ? 'b' : 'w',
    diceLabel: clampStr(item.diceLabel || '', 12),
    actionLabel: clampStr(item.actionLabel || '', 60),
    evalScore: Math.max(0, Math.min(100, Math.round(item.evalScore ?? 50))),
    classification: item.classification || 'good',
    bestActionLabel: clampStr(item.bestActionLabel || '', 60),
    comment: clampStr(item.comment || '', 240),
    snapshot: item.snapshot,
  }));
}

export function generateGamaoInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'GAM-';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function saveCloudGamaoGame(
  game: GamaoGameRecord,
  isNew: boolean
): Promise<void> {
  const path = `gamaoGames/${game.id}`;
  const ref = doc(db, 'gamaoGames', game.id);

  const sanitized: Record<string, unknown> = {
    id: clampStr(game.id, BLUEPRINT_LIMITS.ID_MAX),
    ownerId: clampStr(game.ownerId, BLUEPRINT_LIMITS.ID_MAX),
    mode: game.mode,
    difficulty: game.difficulty,
    status: game.status,
    result: game.result,
    resultReason: clampStr(game.resultReason, BLUEPRINT_LIMITS.REASON_MAX),
    pipWhite: Math.max(0, Math.min(500, Math.round(game.pipWhite))),
    pipBlack: Math.max(0, Math.min(500, Math.round(game.pipBlack))),
    moveCount: Math.max(0, Math.min(400, Math.round(game.moveCount))),
    accuracy: Math.max(0, Math.min(100, Math.round(game.accuracy))),
    gameState: game.gameState,
    history: sanitizeGamaoHistory(game.history),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      sanitized.createdAt = serverTimestamp();
      await setDoc(ref, sanitized);
    } else {
      await updateDoc(ref, {
        status: sanitized.status,
        result: sanitized.result,
        resultReason: sanitized.resultReason,
        pipWhite: sanitized.pipWhite,
        pipBlack: sanitized.pipBlack,
        moveCount: sanitized.moveCount,
        accuracy: sanitized.accuracy,
        gameState: sanitized.gameState,
        history: sanitized.history,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export function subscribeUserGamaoGames(
  uid: string,
  onData: (games: GamaoGameRecord[]) => void
): Unsubscribe {
  const path = 'gamaoGames';
  const q = query(
    collection(db, 'gamaoGames'),
    where('ownerId', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: GamaoGameRecord[] = snapshot.docs.map((d) => {
        const data = d.data() as GamaoGameRecord & { updatedAt?: { toMillis?: () => number } };
        return {
          ...data,
          updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : Date.now(),
        };
      });
      list.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function deleteCloudGamaoGame(gameId: string): Promise<void> {
  const path = `gamaoGames/${gameId}`;
  try {
    await deleteDoc(doc(db, 'gamaoGames', gameId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createGamaoOnlineMatch(params: {
  matchId: string;
  host: User;
}): Promise<GamaoOnlineMatchRecord> {
  const { matchId, host } = params;
  const path = `gamaoOnlineMatches/${matchId}`;
  const inviteCode = generateGamaoInviteCode();
  const hostName = clampStr(
    host.displayName || host.email?.split('@')[0] || 'Anfitrião',
    BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
  );
  const initialState = createInitialGamaoGame('w');
  const pip = getPipCount(initialState, 'w');

  const docData: Record<string, unknown> = {
    id: clampStr(matchId, BLUEPRINT_LIMITS.ID_MAX),
    inviteCode,
    hostId: host.uid,
    hostName,
    guestId: '',
    guestName: '',
    participantIds: [host.uid],
    status: 'waiting',
    result: 'ongoing',
    resultReason: '',
    hostPip: pip,
    guestPip: pip,
    turn: 'host',
    lastMoveBy: '',
    lastActionLabel: '',
    moveCount: 0,
    gameState: initialState,
    history: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'gamaoOnlineMatches', matchId), docData);
    return {
      ...(docData as unknown as GamaoOnlineMatchRecord),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function findAndJoinGamaoMatchByCode(
  codeOrId: string,
  guest: User
): Promise<GamaoOnlineMatchRecord | null> {
  const clean = codeOrId.trim().toUpperCase();
  const path = 'gamaoOnlineMatches';
  try {
    let matchSnap = await getDoc(doc(db, 'gamaoOnlineMatches', codeOrId.trim()));
    if (!matchSnap.exists()) {
      const q = query(
        collection(db, 'gamaoOnlineMatches'),
        where('inviteCode', '==', clean),
        limit(5)
      );
      const querySnap = await getDocs(q);
      const waitingDoc =
        querySnap.docs.find((d) => d.data().status === 'waiting') || querySnap.docs[0];
      if (!waitingDoc) return null;
      matchSnap = waitingDoc;
    }

    const match = matchSnap.data() as GamaoOnlineMatchRecord;
    if (match.participantIds.includes(guest.uid)) {
      return match;
    }
    if (match.status !== 'waiting' || match.guestId !== '') {
      throw new Error('Esta sala de Gamão já está em andamento com outro jogador.');
    }

    const guestName = clampStr(
      guest.displayName || guest.email?.split('@')[0] || 'Convidado',
      BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
    );

    const updatePayload = {
      guestId: guest.uid,
      guestName,
      participantIds: [match.hostId, guest.uid],
      status: 'active' as const,
      updatedAt: serverTimestamp(),
    };

    await updateDoc(doc(db, 'gamaoOnlineMatches', match.id), updatePayload);
    return {
      ...match,
      ...updatePayload,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('andamento')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitGamaoOnlineTurn(params: {
  matchId: string;
  userId: string;
  turn: 'host' | 'guest';
  status: 'active' | 'completed';
  result: 'ongoing' | 'host_win' | 'guest_win';
  resultReason: string;
  hostPip: number;
  guestPip: number;
  lastActionLabel: string;
  moveCount: number;
  gameState: GamaoGameState;
  history: GamaoAnalyzedTurn[];
}): Promise<void> {
  const path = `gamaoOnlineMatches/${params.matchId}`;
  try {
    await updateDoc(doc(db, 'gamaoOnlineMatches', params.matchId), {
      turn: params.turn,
      status: params.status,
      result: params.result,
      resultReason: clampStr(params.resultReason, BLUEPRINT_LIMITS.REASON_MAX),
      hostPip: Math.max(0, Math.min(500, Math.round(params.hostPip))),
      guestPip: Math.max(0, Math.min(500, Math.round(params.guestPip))),
      lastMoveBy: params.userId,
      lastActionLabel: clampStr(params.lastActionLabel, BLUEPRINT_LIMITS.REASON_MAX),
      moveCount: Math.max(0, Math.min(400, Math.round(params.moveCount))),
      gameState: params.gameState,
      history: sanitizeGamaoHistory(params.history),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function resignGamaoOnlineMatch(params: {
  matchId: string;
  userId: string;
  result: 'host_win' | 'guest_win';
}): Promise<void> {
  const path = `gamaoOnlineMatches/${params.matchId}`;
  try {
    await updateDoc(doc(db, 'gamaoOnlineMatches', params.matchId), {
      status: 'completed',
      result: params.result,
      resultReason: 'Desistência',
      lastMoveBy: params.userId,
      lastActionLabel: 'Desistiu da partida',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelWaitingGamaoMatch(matchId: string): Promise<void> {
  const path = `gamaoOnlineMatches/${matchId}`;
  try {
    await deleteDoc(doc(db, 'gamaoOnlineMatches', matchId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeGamaoOnlineMatch(
  matchId: string,
  onData: (match: GamaoOnlineMatchRecord | null) => void
): Unsubscribe {
  const path = `gamaoOnlineMatches/${matchId}`;
  return onSnapshot(
    doc(db, 'gamaoOnlineMatches', matchId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data() as GamaoOnlineMatchRecord & {
        updatedAt?: { toMillis?: () => number };
      };
      onData({
        ...data,
        updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : Date.now(),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeUserGamaoOnlineMatches(
  uid: string,
  onData: (matches: GamaoOnlineMatchRecord[]) => void
): Unsubscribe {
  const path = 'gamaoOnlineMatches';
  const q = query(
    collection(db, 'gamaoOnlineMatches'),
    where('participantIds', 'array-contains', uid),
    limit(30)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => {
        const data = d.data() as GamaoOnlineMatchRecord & {
          updatedAt?: { toMillis?: () => number };
        };
        return {
          ...data,
          updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : Date.now(),
        };
      });
      list.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

function sanitizeQuizHistory(history: QuizAnalyzedStep[]): QuizAnalyzedStep[] {
  return history.slice(0, 50).map((h, idx) => ({
    stepNumber: Number.isFinite(h.stepNumber) ? Math.round(h.stepNumber) : idx + 1,
    questionId: clampStr(h.questionId || '', 64),
    themeLabel: clampStr(h.themeLabel || 'Geral', 60),
    prompt: clampStr(h.prompt || '', 300),
    options: [
      clampStr(h.options?.[0] || '', 160),
      clampStr(h.options?.[1] || '', 160),
      clampStr(h.options?.[2] || '', 160),
      clampStr(h.options?.[3] || '', 160),
    ],
    correctIndex: Math.max(0, Math.min(3, Math.round(h.correctIndex || 0))),
    chosenIndex:
      typeof h.chosenIndex === 'number'
        ? Math.max(0, Math.min(3, Math.round(h.chosenIndex)))
        : null,
    playerSlot: h.playerSlot === 2 ? 2 : 1,
    isCorrect: Boolean(h.isCorrect),
    usedHint: Boolean(h.usedHint),
    timeSpentSec: Math.max(0, Math.min(600, Math.round(h.timeSpentSec || 0))),
    pointsEarned: Math.max(0, Math.min(1000, Math.round(h.pointsEarned || 0))),
    classification: h.classification || 'good',
    explanation: clampStr(h.explanation || '', 420),
  }));
}

export async function saveCloudQuizGame(
  game: QuizGameRecord,
  isNew: boolean
): Promise<void> {
  const path = `quizGames/${game.id}`;
  const ref = doc(db, 'quizGames', game.id);

  const sanitized: Record<string, unknown> = {
    id: clampStr(game.id, BLUEPRINT_LIMITS.ID_MAX),
    ownerId: clampStr(game.ownerId, BLUEPRINT_LIMITS.ID_MAX),
    themeId: clampStr(game.themeId || 'aleatorio', 64) || 'aleatorio',
    themeLabel: clampStr(game.themeLabel || 'Mix Geral', 80) || 'Mix Geral',
    mode: game.mode,
    difficulty: game.difficulty,
    status: game.status,
    result: game.result,
    resultReason: clampStr(game.resultReason || '', BLUEPRINT_LIMITS.REASON_MAX),
    score: Math.max(0, Math.min(50000, Math.round(game.score || 0))),
    correctCount: Math.max(0, Math.min(50, Math.round(game.correctCount || 0))),
    totalQuestions: Math.max(1, Math.min(50, Math.round(game.totalQuestions || 1))),
    bestStreak: Math.max(0, Math.min(50, Math.round(game.bestStreak || 0))),
    accuracy: Math.max(0, Math.min(100, Math.round(game.accuracy ?? 100))),
    gameState: game.gameState,
    history: sanitizeQuizHistory(game.history),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      sanitized.createdAt = serverTimestamp();
      await setDoc(ref, sanitized);
    } else {
      await updateDoc(ref, {
        status: sanitized.status,
        result: sanitized.result,
        resultReason: sanitized.resultReason,
        score: sanitized.score,
        correctCount: sanitized.correctCount,
        bestStreak: sanitized.bestStreak,
        accuracy: sanitized.accuracy,
        gameState: sanitized.gameState,
        history: sanitized.history,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export function subscribeUserQuizGames(
  uid: string,
  onData: (games: QuizGameRecord[]) => void
): Unsubscribe {
  const path = 'quizGames';
  const q = query(
    collection(db, 'quizGames'),
    where('ownerId', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: QuizGameRecord[] = snapshot.docs.map((d) => {
        const data = d.data() as QuizGameRecord & { updatedAt?: { toMillis?: () => number } };
        return {
          ...data,
          updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : Date.now(),
        };
      });
      list.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function deleteCloudQuizGame(gameId: string): Promise<void> {
  const path = `quizGames/${gameId}`;
  try {
    await deleteDoc(doc(db, 'quizGames', gameId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// Sudoku Cloud Save & History
// ============================================================================

function sanitizeSudokuHistory(history: SudokuAnalyzedMove[]): SudokuAnalyzedMove[] {
  return history.slice(-300).map((h, idx) => ({
    stepNumber: Number.isFinite(h.stepNumber) ? Math.round(h.stepNumber) : idx + 1,
    cell: Math.max(0, Math.min(80, Math.round(h.cell || 0))),
    row: Math.max(1, Math.min(9, Math.round(h.row || 1))),
    col: Math.max(1, Math.min(9, Math.round(h.col || 1))),
    prevValue: Math.max(0, Math.min(9, Math.round(h.prevValue || 0))),
    newValue: Math.max(0, Math.min(9, Math.round(h.newValue || 0))),
    isCorrect: Boolean(h.isCorrect),
    usedHint: Boolean(h.usedHint),
    technique: clampStr(h.technique || 'Preenchimento lógico', 60),
    comment: clampStr(h.comment || '', 260),
    classification: h.classification || 'good',
    elapsedSec: Math.max(0, Math.min(86400, Math.round(h.elapsedSec || 0))),
  }));
}

function sanitizeSudokuNotes(notes: Record<string, number[]>): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  for (const [key, list] of Object.entries(notes || {})) {
    const idx = Number(key);
    if (!Number.isInteger(idx) || idx < 0 || idx > 80 || !Array.isArray(list)) continue;
    const cleaned = Array.from(
      new Set(list.filter((n) => Number.isInteger(n) && n >= 1 && n <= 9))
    ).sort((a, b) => a - b);
    if (cleaned.length > 0) {
      out[String(idx)] = cleaned;
    }
  }
  return out;
}

export async function saveCloudSudokuGame(
  game: SudokuGameRecord,
  isNew: boolean
): Promise<void> {
  const path = `sudokuGames/${game.id}`;
  const ref = doc(db, 'sudokuGames', game.id);

  const sanitizedState = {
    ...game.gameState,
    puzzle: clampStr(game.gameState.puzzle || '', 81),
    solution: clampStr(game.gameState.solution || '', 81),
    board: clampStr(game.gameState.board || '', 81),
    notes: sanitizeSudokuNotes(game.gameState.notes),
    mistakes: Math.max(0, Math.min(100, Math.round(game.gameState.mistakes || 0))),
    maxMistakes: Math.max(0, Math.min(10, Math.round(game.gameState.maxMistakes || 0))),
    hintsUsed: Math.max(0, Math.min(200, Math.round(game.gameState.hintsUsed || 0))),
    elapsedSec: Math.max(0, Math.min(86400, Math.round(game.gameState.elapsedSec || 0))),
    lastHintCell:
      typeof game.gameState.lastHintCell === 'number'
        ? Math.max(0, Math.min(80, Math.round(game.gameState.lastHintCell)))
        : null,
  };

  const sanitized: Record<string, unknown> = {
    id: clampStr(game.id, BLUEPRINT_LIMITS.ID_MAX),
    ownerId: clampStr(game.ownerId, BLUEPRINT_LIMITS.ID_MAX),
    mode: game.mode,
    difficulty: game.difficulty,
    status: game.status,
    result: game.result,
    resultReason: clampStr(game.resultReason || '', BLUEPRINT_LIMITS.REASON_MAX),
    elapsedSec: Math.max(0, Math.min(86400, Math.round(game.elapsedSec || 0))),
    mistakes: Math.max(0, Math.min(100, Math.round(game.mistakes || 0))),
    hintsUsed: Math.max(0, Math.min(200, Math.round(game.hintsUsed || 0))),
    filledCount: Math.max(0, Math.min(81, Math.round(game.filledCount || 0))),
    accuracy: Math.max(0, Math.min(100, Math.round(game.accuracy ?? 100))),
    gameState: sanitizedState,
    history: sanitizeSudokuHistory(game.history),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      sanitized.createdAt = serverTimestamp();
      await setDoc(ref, sanitized);
    } else {
      await updateDoc(ref, {
        status: sanitized.status,
        result: sanitized.result,
        resultReason: sanitized.resultReason,
        elapsedSec: sanitized.elapsedSec,
        mistakes: sanitized.mistakes,
        hintsUsed: sanitized.hintsUsed,
        filledCount: sanitized.filledCount,
        accuracy: sanitized.accuracy,
        gameState: sanitized.gameState,
        history: sanitized.history,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export function subscribeUserSudokuGames(
  uid: string,
  onData: (games: SudokuGameRecord[]) => void
): Unsubscribe {
  const path = 'sudokuGames';
  const q = query(
    collection(db, 'sudokuGames'),
    where('ownerId', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: SudokuGameRecord[] = snapshot.docs.map((d) => {
        const data = d.data() as SudokuGameRecord & { updatedAt?: { toMillis?: () => number } };
        return {
          ...data,
          updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : Date.now(),
        };
      });
      list.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function deleteCloudSudokuGame(gameId: string): Promise<void> {
  const path = `sudokuGames/${gameId}`;
  try {
    await deleteDoc(doc(db, 'sudokuGames', gameId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// Solitaire Associations Cloud Persistence
// ============================================================================

function sanitizeAssociationsHistory(
  history: AssociationsAnalyzedMove[]
): AssociationsAnalyzedMove[] {
  if (!Array.isArray(history)) return [];
  return history.slice(-300).map((h, idx) => ({
    stepNumber: Number.isFinite(h.stepNumber) ? h.stepNumber : idx + 1,
    action: h.action,
    cardLabel: clampStr(h.cardLabel || '', 60),
    categoryTitle: clampStr(h.categoryTitle || '', 60),
    fromLabel: clampStr(h.fromLabel || '', 32),
    toLabel: clampStr(h.toLabel || '', 32),
    isCorrect: Boolean(h.isCorrect),
    usedHint: Boolean(h.usedHint),
    comment: clampStr(h.comment || '', 260),
    classification: h.classification || 'good',
    elapsedSec: Math.max(0, Math.min(86400, Math.round(h.elapsedSec || 0))),
  }));
}

function serializeAssociationsTableau(
  tableau: AssociationsCard[][]
): Record<string, AssociationsCard[]> {
  const map: Record<string, AssociationsCard[]> = {};
  (tableau || []).slice(0, 6).forEach((col, idx) => {
    map[String(idx)] = Array.isArray(col) ? col : [];
  });
  return map;
}

function deserializeAssociationsTableau(
  raw: AssociationsGameState & { tableauMap?: Record<string, AssociationsCard[]> }
): AssociationsCard[][] {
  if (Array.isArray(raw.tableau) && raw.tableau.length > 0) {
    return raw.tableau;
  }
  const map = raw.tableauMap || {};
  const keys = Object.keys(map)
    .map((k) => Number(k))
    .filter((n) => Number.isInteger(n) && n >= 0 && n < 8)
    .sort((a, b) => a - b);
  return keys.map((k) => (Array.isArray(map[String(k)]) ? map[String(k)] : []));
}

export async function saveCloudAssociationsGame(
  game: AssociationsGameRecord,
  isNew: boolean
): Promise<void> {
  const path = `associationGames/${game.id}`;
  const ref = doc(db, 'associationGames', game.id);

  // Store tableau as a flat map (`tableauMap`) because Firestore forbids nested arrays
  const sanitizedState = {
    packId: game.gameState.packId,
    difficulty: game.gameState.difficulty,
    mode: game.gameState.mode,
    categories: (game.gameState.categories || []).slice(0, 8),
    stock: (game.gameState.stock || []).slice(0, 60),
    waste: (game.gameState.waste || []).slice(0, 60),
    tableauMap: serializeAssociationsTableau(game.gameState.tableau),
    foundations: (game.gameState.foundations || []).slice(0, 4),
    completedCategoryIds: (game.gameState.completedCategoryIds || []).slice(0, 8),
    movesUsed: Math.max(0, Math.min(500, Math.round(game.gameState.movesUsed || 0))),
    maxMoves: Math.max(0, Math.min(500, Math.round(game.gameState.maxMoves || 0))),
    mistakes: Math.max(0, Math.min(200, Math.round(game.gameState.mistakes || 0))),
    hintsUsed: Math.max(0, Math.min(200, Math.round(game.gameState.hintsUsed || 0))),
    score: Math.max(0, Math.min(20000, Math.round(game.gameState.score || 0))),
    streak: Math.max(0, Math.min(500, Math.round(game.gameState.streak || 0))),
    bestStreak: Math.max(0, Math.min(500, Math.round(game.gameState.bestStreak || 0))),
    elapsedSec: Math.max(0, Math.min(86400, Math.round(game.gameState.elapsedSec || 0))),
    status: game.gameState.status,
  };

  const sanitized: Record<string, unknown> = {
    id: clampStr(game.id, BLUEPRINT_LIMITS.ID_MAX),
    ownerId: clampStr(game.ownerId, BLUEPRINT_LIMITS.ID_MAX),
    mode: game.mode,
    difficulty: game.difficulty,
    packId: game.packId,
    status: game.status,
    result: game.result,
    resultReason: clampStr(game.resultReason || '', BLUEPRINT_LIMITS.REASON_MAX),
    elapsedSec: Math.max(0, Math.min(86400, Math.round(game.elapsedSec || 0))),
    movesUsed: Math.max(0, Math.min(500, Math.round(game.movesUsed || 0))),
    mistakes: Math.max(0, Math.min(200, Math.round(game.mistakes || 0))),
    hintsUsed: Math.max(0, Math.min(200, Math.round(game.hintsUsed || 0))),
    completedCount: Math.max(0, Math.min(8, Math.round(game.completedCount || 0))),
    totalCategories: Math.max(1, Math.min(8, Math.round(game.totalCategories || 1))),
    score: Math.max(0, Math.min(20000, Math.round(game.score || 0))),
    accuracy: Math.max(0, Math.min(100, Math.round(game.accuracy ?? 100))),
    gameState: sanitizedState,
    history: sanitizeAssociationsHistory(game.history),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      sanitized.createdAt = serverTimestamp();
      await setDoc(ref, sanitized);
    } else {
      await updateDoc(ref, {
        status: sanitized.status,
        result: sanitized.result,
        resultReason: sanitized.resultReason,
        elapsedSec: sanitized.elapsedSec,
        movesUsed: sanitized.movesUsed,
        mistakes: sanitized.mistakes,
        hintsUsed: sanitized.hintsUsed,
        completedCount: sanitized.completedCount,
        score: sanitized.score,
        accuracy: sanitized.accuracy,
        gameState: sanitized.gameState,
        history: sanitized.history,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export function subscribeUserAssociationsGames(
  uid: string,
  onData: (games: AssociationsGameRecord[]) => void
): Unsubscribe {
  const path = 'associationGames';
  const q = query(
    collection(db, 'associationGames'),
    where('ownerId', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: AssociationsGameRecord[] = snapshot.docs.map((d) => {
        const raw = d.data() as AssociationsGameRecord & {
          updatedAt?: { toMillis?: () => number };
          gameState: AssociationsGameState & { tableauMap?: Record<string, AssociationsCard[]> };
        };
        return {
          ...raw,
          gameState: {
            ...raw.gameState,
            tableau: deserializeAssociationsTableau(raw.gameState),
          },
          updatedAtMs: raw.updatedAt?.toMillis ? raw.updatedAt.toMillis() : Date.now(),
        };
      });
      list.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function deleteCloudAssociationsGame(gameId: string): Promise<void> {
  const path = `associationGames/${gameId}`;
  try {
    await deleteDoc(doc(db, 'associationGames', gameId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
