import type { DifficultyLevel, MoveClassification } from './chess';

export type TrucoSuit = 'D' | 'S' | 'H' | 'C'; // Ouros ♦ < Espadas ♠ < Copas ♥ < Paus ♣ (Zap)
export type TrucoRank = '4' | '5' | '6' | '7' | 'Q' | 'J' | 'K' | 'A' | '2' | '3';
export type TrucoStake = 1 | 3 | 6 | 9 | 12;
export type TrucoMode = 'ai' | 'learning' | 'local' | 'online';
export type TrucoSide = 'player' | 'opponent';

export interface TrucoCard {
  id: string;
  rank: TrucoRank;
  suit: TrucoSuit;
}

export interface TrucoPlayedCard {
  side: TrucoSide;
  card: TrucoCard;
  hidden: boolean;
}

export interface TrucoRoundRecord {
  roundNumber: 1 | 2 | 3;
  cards: TrucoPlayedCard[];
  winner: TrucoSide | 'tie';
}

export interface TrucoPendingBet {
  from: TrucoSide;
  to: TrucoSide;
  targetStake: TrucoStake;
}

export interface TrucoHandSummary {
  handNumber: number;
  winner: TrucoSide;
  pointsAwarded: number;
  reason: string;
}

export interface TrucoGameState {
  handNumber: number;
  playerScore: number;
  opponentScore: number;
  vira: TrucoCard;
  manilhaRank: TrucoRank;
  playerHand: TrucoCard[];
  opponentHand: TrucoCard[];
  handStarter: TrucoSide;
  roundStarter: TrucoSide;
  turn: TrucoSide;
  roundNumber: 1 | 2 | 3;
  currentRoundCards: TrucoPlayedCard[];
  completedRounds: TrucoRoundRecord[];
  stake: TrucoStake;
  lastBetBy: TrucoSide | null;
  pendingBet: TrucoPendingBet | null;
  pendingMaoDe11: TrucoSide | null;
  maoDe11Accepted: boolean;
  isMaoDeFerro: boolean;
  matchWinner: TrucoSide | null;
  resultReason: string;
  lastHandSummary: TrucoHandSummary | null;
}

export interface TrucoStudySnapshot {
  handNumber: number;
  playerScore: number;
  opponentScore: number;
  vira: TrucoCard;
  manilhaRank: TrucoRank;
  playerHand: TrucoCard[];
  opponentHand: TrucoCard[];
  currentRoundCards: TrucoPlayedCard[];
  completedRounds: TrucoRoundRecord[];
  roundNumber: 1 | 2 | 3;
  stake: TrucoStake;
  turn: TrucoSide;
}

export interface TrucoAnalyzedStep {
  stepNumber: number;
  handNumber: number;
  side: TrucoSide;
  actionLabel: string;
  evalScore: number; // 0..100 from player/host perspective
  classification: MoveClassification;
  bestActionLabel: string;
  comment: string;
  snapshot: TrucoStudySnapshot;
}

export interface TrucoRecommendation {
  actionType: 'play_card' | 'ask_truco' | 'accept_bet' | 'raise_bet' | 'fold_bet' | 'accept_11' | 'fold_11';
  cardId?: string;
  playHidden?: boolean;
  actionLabel: string;
  evalScore: number; // 0..100 for current perspective
  explanation: string;
}

export interface TrucoGameRecord {
  id: string;
  ownerId: string;
  mode: 'ai' | 'learning' | 'local';
  difficulty: DifficultyLevel;
  status: 'active' | 'completed';
  result: 'ongoing' | 'player_win' | 'opponent_win';
  resultReason: string;
  playerScore: number;
  opponentScore: number;
  handNumber: number;
  moveCount: number;
  accuracy: number;
  gameState: TrucoGameState;
  history: TrucoAnalyzedStep[];
  createdAt?: unknown;
  updatedAt?: unknown;
  updatedAtMs?: number;
}

export interface TrucoOnlineMatchRecord {
  id: string;
  inviteCode: string;
  hostId: string;
  hostName: string;
  guestId: string;
  guestName: string;
  participantIds: string[];
  status: 'waiting' | 'active' | 'completed';
  result: 'ongoing' | 'host_win' | 'guest_win';
  resultReason: string;
  hostScore: number;
  guestScore: number;
  handNumber: number;
  turn: 'host' | 'guest';
  lastMoveBy: string;
  lastActionLabel: string;
  moveCount: number;
  gameState: TrucoGameState;
  history: TrucoAnalyzedStep[];
  createdAt?: unknown;
  updatedAt?: unknown;
  updatedAtMs?: number;
}

export interface TrucoLessonStep {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  summary: string;
  bullets: string[];
  exampleVira: TrucoCard;
  exampleCards: Array<{ card: TrucoCard; note: string; isStrongest?: boolean }>;
  quizQuestion: string;
  quizOptions: Array<{ label: string; correct: boolean; feedback: string }>;
}

export const TRUCO_LESSONS: TrucoLessonStep[] = [
  {
    id: 'lesson_order',
    stepNumber: 1,
    title: 'Ordem das Cartas Comuns',
    subtitle: 'Baralho limpo de 40 cartas',
    summary:
      'No Truco Paulista, as cartas 8, 9, 10 e os curingas são removidos. A força das cartas comuns segue uma ordem própria onde 3, 2 e Ás são as mais fortes.',
    bullets: [
      'Da mais forte para a mais fraca: 3 > 2 > A > K > J > Q > 7 > 6 > 5 > 4.',
      'As cartas 4, 5, 6 e 7 são chamadas de "cartas baixas" ou "lixo" (exceto quando viram manilha!).',
      'Cartas de mesmo valor fora da manilha têm a mesma força e empatam ("melam") a rodada.',
    ],
    exampleVira: { id: 'ex_v1', rank: 'K', suit: 'S' },
    exampleCards: [
      { card: { id: 'ex_1a', rank: '3', suit: 'H' }, note: 'Mais forte comum', isStrongest: true },
      { card: { id: 'ex_1b', rank: '2', suit: 'D' }, note: '2ª mais forte' },
      { card: { id: 'ex_1c', rank: '4', suit: 'C' }, note: 'Mais fraca comum' },
    ],
    quizQuestion: 'Com Vira K (manilha é Ás), qual destas cartas comuns vence a rodada?',
    quizOptions: [
      { label: '3 de Ouros (3♦)', correct: true, feedback: 'Correto! O 3 é a carta comum mais forte do Truco.' },
      { label: 'K de Paus (K♣)', correct: false, feedback: 'O K perde para Q? Não, vence Q/J, mas perde para A, 2 e 3.' },
      { label: '7 de Copas (7♥)', correct: false, feedback: 'O 7 é uma carta baixa; só ganha se for manilha.' },
    ],
  },
  {
    id: 'lesson_manilhas',
    stepNumber: 2,
    title: 'A Vira e as Manilhas',
    subtitle: 'O segredo do Truco Paulista',
    summary:
      'Em toda mão, uma carta é virada na mesa (a Vira). Todas as 4 cartas do valor imediatamente seguinte viram Manilhas, ordenadas pelos naipes.',
    bullets: [
      'Se virar 4, a manilha é 5. Se virar 7, é Q. Se virar K, é A. Se virar 3, volta para o 4.',
      'Ordem dos naipes (do maior para o menor): Paus (♣ Zap) > Copas (♥) > Espadas (♠) > Ouros (♦ Pica-fumo).',
      'Lembre da frase clássica: "Pica-fumo, Espadilha, Copas e Zap" — ou a inicial P-E-C-Z de trás para frente.',
    ],
    exampleVira: { id: 'ex_v2', rank: '7', suit: 'D' },
    exampleCards: [
      { card: { id: 'ex_2a', rank: 'Q', suit: 'C' }, note: 'Zap (maior carta!)', isStrongest: true },
      { card: { id: 'ex_2b', rank: 'Q', suit: 'H' }, note: 'Copas (2ª maior)' },
      { card: { id: 'ex_2c', rank: 'Q', suit: 'S' }, note: 'Espadilha (3ª)' },
      { card: { id: 'ex_2d', rank: 'Q', suit: 'D' }, note: 'Ouros (4ª)' },
    ],
    quizQuestion: 'Se a Vira na mesa for um 6♥, qual carta é o Zap (a mais forte do jogo)?',
    quizOptions: [
      { label: '7 de Paus (7♣)', correct: true, feedback: 'Exato! Depois do 6 vem o 7, e Paus (♣) é o naipe máximo.' },
      { label: '6 de Paus (6♣)', correct: false, feedback: 'Quase! A manilha não é a carta igual à vira, e sim a seguinte na ordem.' },
      { label: '7 de Copas (7♥)', correct: false, feedback: 'O 7♥ é forte (2ª maior manilha), mas perde para o 7♣ (Zap).' },
    ],
  },
  {
    id: 'lesson_rounds',
    stepNumber: 3,
    title: 'Melhor de 3 e Carta Escondida',
    subtitle: 'Como ganhar a mão e gerenciar empates',
    summary:
      'Cada mão tem até 3 rodadas ("vazadas"). Quem vencer 2 rodadas leva os tentos. Se empatar ("melar"), a primeira rodada tem peso especial.',
    bullets: [
      'Fazer a 1ª rodada é crucial: se a 2ª empatar, quem ganhou a 1ª já vence a mão!',
      'Se a 1ª rodada empatar ("melou na primeira"), quem ganhar a 2ª leva a mão na hora.',
      'A partir da 2ª rodada, você pode jogar uma carta virada para baixo ("escondida") para não revelar força nem dar leitura ao rival.',
    ],
    exampleVira: { id: 'ex_v3', rank: '5', suit: 'C' },
    exampleCards: [
      { card: { id: 'ex_3a', rank: '6', suit: 'H' }, note: 'Manilha p/ garantir 1ª', isStrongest: true },
      { card: { id: 'ex_3b', rank: '4', suit: 'S' }, note: 'Esconder se já perdeu/ganhou' },
    ],
    quizQuestion: 'Você venceu a 1ª rodada e a 2ª rodada terminou empatada. O que acontece?',
    quizOptions: [
      { label: 'Você vence a mão imediatamente', correct: true, feedback: 'Isso mesmo! Quem vence a 1ª rodada leva a mão em caso de empate na 2ª.' },
      { label: 'Vai obrigatoriamente para a 3ª rodada', correct: false, feedback: 'Só vai para a 3ª rodada se cada lado tiver vencido uma (ou 1ª e 2ª empatarem).' },
      { label: 'A mão é cancelada sem pontos', correct: false, feedback: 'Nunca anula! A vantagem sempre fica com quem venceu a 1ª rodada.' },
    ],
  },
  {
    id: 'lesson_bets',
    stepNumber: 4,
    title: 'Truco, 6, 9, 12 e Blefe',
    subtitle: 'Multiplicando os tentos na hora certa',
    summary:
      'A mão começa valendo 1 tento. Na sua vez, você pode pedir Truco (3 tentos). O adversário pode Aceitar, Aumentar (6, 9, 12) ou Correr.',
    bullets: [
      'Se alguém correr do Truco, quem pediu ganha os tentos que já estavam valendo antes da aposta (ex: 1 tento ao pedir Truco, 3 tentos ao pedir Seis).',
      'Peça Truco quando tiver manilha forte (Zap/Copas) ou a 1ª rodada no bolso com um 3 ou 2.',
      'Blefar com cartas fracas funciona melhor quando você venceu a 1ª rodada e quer pressionar o rival a correr.',
    ],
    exampleVira: { id: 'ex_v4', rank: 'A', suit: 'S' },
    exampleCards: [
      { card: { id: 'ex_4a', rank: '2', suit: 'C' }, note: 'Zap: ótimo p/ Truco!', isStrongest: true },
      { card: { id: 'ex_4b', rank: '3', suit: 'H' }, note: '3 + Zap = mão fortíssima' },
    ],
    quizQuestion: 'O adversário pediu Truco (valendo 3). Você tem 4♦ e 5♠ e já perdeu a 1ª rodada. Qual a melhor decisão?',
    quizOptions: [
      { label: 'Correr (perder só 1 tento)', correct: true, feedback: 'Excelente leitura! Correndo você protege o placar e perde apenas 1 ponto em vez de arriscar 3.' },
      { label: 'Pedir Seis no escuro', correct: false, feedback: 'Sem base e já perdendo a 1ª, pedir 6 arrisca perder 3 ou 6 pontos de graça.' },
      { label: 'Aceitar sempre para pagar pra ver', correct: false, feedback: 'Aceitar mãos sem chance desperdiça 2 tentos extras toda vez.' },
    ],
  },
  {
    id: 'lesson_mao11',
    stepNumber: 5,
    title: 'Mão de 11 e Mão de Ferro',
    subtitle: 'A reta final até os 12 tentos',
    summary:
      'Ao chegar a 11 pontos (e o adversário tiver menos que 11), entra a Mão de 11: você olha suas cartas e decide se joga valendo 3 pontos ou se corre.',
    bullets: [
      'Na Mão de 11, ninguém pode pedir Truco.',
      'Se você aceitar jogar a Mão de 11, a mão já vale 3 tentos (se ganhar, fecha os 12; se perder, o rival ganha 3).',
      'Se correr da Mão de 11, o adversário ganha apenas 1 ponto e você recebe novas cartas.',
      'Se os dois estiverem com 11x11, acontece a Mão de Ferro: todo mundo joga no escuro sem ver as cartas!',
    ],
    exampleVira: { id: 'ex_v5', rank: 'J', suit: 'H' },
    exampleCards: [
      { card: { id: 'ex_5a', rank: 'K', suit: 'C' }, note: 'Zap garante Mão de 11', isStrongest: true },
      { card: { id: 'ex_5b', rank: '3', suit: 'S' }, note: 'Bom par para aceitar' },
    ],
    quizQuestion: 'Você está com 11x6, recebeu Q♣ (lixo), 5♦ e 6♠ na Mão de 11 (Vira J). O que fazer?',
    quizOptions: [
      { label: 'Correr e ceder 1 tento (fica 11x7)', correct: true, feedback: 'Perfeito! Você mantém uma folga enorme de 11x7 e espera cartas melhores em vez de dar 3 pontos grátis.' },
      { label: 'Aceitar mesmo com cartas ruins', correct: false, feedback: 'Perder a Mão de 11 daria 3 pontos ao rival (11x9). Saber correr faz parte do jogo!' },
    ],
  },
];
