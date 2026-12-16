export type GameMode = 'ai' | 'learning' | 'local' | 'online';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced' | 'master';

export type BoardTheme = 'walnut' | 'marble' | 'gold';

export type CameraPreset = 'white' | 'black' | 'overhead' | 'free';

export type PieceColor = 'w' | 'b';

export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export type MoveClassification =
  | 'brilliant'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder'
  | 'book';

export interface AnalyzedMove {
  san: string;
  from: string;
  to: string;
  fenAfter: string;
  evalCp: number; // Centipawns from White's perspective
  classification: MoveClassification;
  bestMoveSan: string;
  bestMoveFrom?: string;
  bestMoveTo?: string;
  comment: string;
  cpLoss?: number;
}

export interface GameRecord {
  id: string;
  ownerId: string;
  mode: 'ai' | 'learning' | 'local';
  difficulty: DifficultyLevel;
  playerColor: PieceColor;
  fen: string;
  pgn: string;
  turn: PieceColor;
  status: 'active' | 'completed';
  result: 'ongoing' | 'white_win' | 'black_win' | 'draw';
  resultReason: string;
  moveCount: number;
  moves: AnalyzedMove[];
  whiteAccuracy: number;
  blackAccuracy: number;
  whiteTimeLeft: number;
  blackTimeLeft: number;
  timeControl: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  updatedAtMs?: number;
}

export interface OnlineMatchRecord {
  id: string;
  inviteCode: string;
  hostId: string;
  hostName: string;
  guestId: string;
  guestName: string;
  whitePlayerId: string;
  blackPlayerId: string;
  whitePlayerName: string;
  blackPlayerName: string;
  participantIds: string[];
  fen: string;
  pgn: string;
  turn: PieceColor;
  status: 'waiting' | 'active' | 'completed';
  result: 'ongoing' | 'white_win' | 'black_win' | 'draw';
  resultReason: string;
  lastMoveFrom: string;
  lastMoveTo: string;
  lastMoveSan: string;
  lastMoveBy: string;
  moveCount: number;
  moves: AnalyzedMove[];
  timeControl: string;
  whiteTimeLeft: number;
  blackTimeLeft: number;
  drawOfferBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  updatedAtMs?: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  preferredTheme: BoardTheme;
  soundEnabled: boolean;
  notificationsEnabled: boolean;
  stats: {
    wins: number;
    losses: number;
    draws: number;
    gamesPlayed: number;
  };
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EngineRecommendation {
  bestMoveSan: string;
  from: string;
  to: string;
  promotion?: string;
  evalCp: number;
  mateIn?: number;
  explanation: string;
  topLines: Array<{
    san: string;
    from: string;
    to: string;
    evalCp: number;
  }>;
}

export interface TurnNotificationItem {
  id: string;
  matchId: string;
  gameType?: 'chess' | 'truco' | 'gamao';
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
}

export const BLUEPRINT_LIMITS = {
  ID_MAX: 128,
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  INVITE_CODE_REGEX: /^[a-zA-Z0-9-]+$/,
  DISPLAY_NAME_MAX: 80,
  EMAIL_MAX: 160,
  PHOTO_URL_MAX: 512,
  FEN_MAX: 120,
  PGN_MAX: 12000,
  REASON_MAX: 60,
  MAX_MOVES: 400,
} as const;
