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
