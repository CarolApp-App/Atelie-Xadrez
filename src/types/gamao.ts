import type { DifficultyLevel, MoveClassification } from './chess';

export type GamaoColor = 'w' | 'b';
export type GamaoMode = 'ai' | 'learning' | 'local' | 'online';

export interface GamaoMove {
  from: number | 'bar';
  to: number | 'off';
  die: number;
  isHit?: boolean;
}

export interface GamaoGameState {
  /**
   * 24 points indexed 0..23 (Point 1..24).
   * Positive = White checkers ('w'), moving 23 -> 0 -> 'off'.
   * Negative = Black checkers ('b'), moving 0 -> 23 -> 'off'.
   */
  points: number[];
  bar: { w: number; b: number };
  off: { w: number; b: number };
  turn: GamaoColor;
  dice: [number, number] | null;
  remainingDice: number[];
  turnMoves: GamaoMove[];
  turnNumber: number;
  winner: GamaoColor | null;
  winMultiplier: 1 | 2 | 3;
  resultReason: string;
}

export interface GamaoStudySnapshot {
  points: number[];
  bar: { w: number; b: number };
  off: { w: number; b: number };
  turn: GamaoColor;
  dice: [number, number] | null;
  turnNumber: number;
}

export interface GamaoAnalyzedTurn {
  stepNumber: number;
  turnNumber: number;
  side: GamaoColor;
  diceLabel: string;
  actionLabel: string;
  evalScore: number; // 0..100 from White/Host perspective
  classification: MoveClassification;
  bestActionLabel: string;
  comment: string;
  snapshot: GamaoStudySnapshot;
}

export interface GamaoRecommendation {
  moves: GamaoMove[];
  actionLabel: string;
  evalScore: number; // 0..100 from current player's perspective
  explanation: string;
}

export interface GamaoGameRecord {
  id: string;
  ownerId: string;
  mode: 'ai' | 'learning' | 'local';
  difficulty: DifficultyLevel;
  status: 'active' | 'completed';
  result: 'ongoing' | 'white_win' | 'black_win';
  resultReason: string;
  pipWhite: number;
  pipBlack: number;
  moveCount: number;
  accuracy: number;
  gameState: GamaoGameState;
  history: GamaoAnalyzedTurn[];
  createdAt?: unknown;
  updatedAt?: unknown;
  updatedAtMs?: number;
}

export interface GamaoOnlineMatchRecord {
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
  hostPip: number;
  guestPip: number;
  turn: 'host' | 'guest';
  lastMoveBy: string;
  lastActionLabel: string;
  moveCount: number;
  gameState: GamaoGameState;
  history: GamaoAnalyzedTurn[];
  createdAt?: unknown;
  updatedAt?: unknown;
  updatedAtMs?: number;
}

export interface GamaoLessonStep {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  summary: string;
  bullets: string[];
  exampleNote: string;
  exampleDice: [number, number];
  /** Focused 6-point mini slice for visual teaching */
  exampleSlice: Array<{ pointLabel: string; white: number; black: number; highlight?: boolean }>;
  quizQuestion: string;
  quizOptions: Array<{ label: string; correct: boolean; feedback: string }>;
}

export const GAMAO_LESSONS: GamaoLessonStep[] = [
  {
    id: 'gamao_movement',
    stepNumber: 1,
    title: 'Tabuleiro, Casas e Sentido do Jogo',
    subtitle: 'Corrida em sentidos opostos (24 casas)',
    summary:
      'Cada jogador começa com 15 pedras espalhadas pelas 24 casas triangulares. Brancas e Pretas caminham em sentidos contrários tentando levar todas as pedras para sua casa interna.',
    bullets: [
      'Suas pedras Brancas saem da casa 24 em direção à casa 1 (sua casa interna fica de 6 a 1).',
      'As Pretas fazem o caminho inverso: da casa 1 até a casa 24 (casa interna de 19 a 24).',
      'Sempre que todas as suas 15 pedras estiverem dentro das casas 6 a 1, você começa a retirá-las do tabuleiro.',
    ],
    exampleNote: 'Sua casa interna (Casas 6 até 1)',
    exampleDice: [5, 3],
    exampleSlice: [
      { pointLabel: '6', white: 5, black: 0, highlight: true },
      { pointLabel: '5', white: 0, black: 0 },
      { pointLabel: '4', white: 2, black: 0 },
      { pointLabel: '3', white: 0, black: 0 },
      { pointLabel: '2', white: 0, black: 1 },
      { pointLabel: '1', white: 0, black: 2 },
    ],
    quizQuestion: 'Para onde você deve mover suas pedras Brancas durante toda a partida?',
    quizOptions: [
      {
        label: 'Das casas altas (24) em direção às casas baixas (6 a 1)',
        correct: true,
        feedback: 'Exato! As Brancas percorrem de 24 até 1 e retiram as pedras além da casa 1.',
      },
      {
        label: 'Das casas baixas (1) para as casas altas (24)',
        correct: false,
        feedback: 'Esse é o sentido das Pretas. Você joga em direção contrária (24 → 1).',
      },
      {
        label: 'Em qualquer direção à escolha do jogador',
        correct: false,
        feedback: 'No Gamão as pedras nunca recuam, exceto quando são capturadas para a barra central.',
      },
    ],
  },
  {
    id: 'gamao_dice',
    stepNumber: 2,
    title: 'Dados, Duplas e Uso Obrigatório',
    subtitle: 'Como aproveitar cada rolagem ao máximo',
    summary:
      'Você rola dois dados e cada dado representa um salto separado (pode mover duas pedras diferentes ou somar os dois com a mesma pedra). Se tirar números iguais, ganha 4 jogadas!',
    bullets: [
      'Dados diferentes (ex: 6 e 2): você tem 2 movimentos (um de 6 casas e um de 2 casas).',
      'Dupla (ex: 4 e 4): você joga 4 vezes o número 4 — uma grande vantagem tática!',
      'Regra obrigatória: você deve usar os dois dados sempre que possível. Se só puder jogar um deles, precisa jogar o dado MAIOR.',
    ],
    exampleNote: 'Dupla 4-4 permite fechar duas casas fortes de uma vez',
    exampleDice: [4, 4],
    exampleSlice: [
      { pointLabel: '8', white: 3, black: 0 },
      { pointLabel: '7', white: 2, black: 0 },
      { pointLabel: '6', white: 5, black: 0 },
      { pointLabel: '5', white: 2, black: 0, highlight: true },
      { pointLabel: '4', white: 2, black: 0, highlight: true },
      { pointLabel: '3', white: 0, black: 0 },
    ],
    quizQuestion: 'Você tirou 5 e 2. Só existe lance legal para o 5 OU para o 2, nunca para os dois. O que a regra manda?',
    quizOptions: [
      {
        label: 'É obrigatório jogar o dado maior (5)',
        correct: true,
        feedback: 'Perfeito! Quando apenas um dado pode ser jogado, a regra oficial exige o maior.',
      },
      {
        label: 'Pode escolher livremente jogar o 2',
        correct: false,
        feedback: 'Não pode: havendo escolha exclusiva entre um dado e outro, o maior é obrigatório.',
      },
      {
        label: 'Passa a vez automaticamente',
        correct: false,
        feedback: 'Você só passa a vez quando nenhum dos dois dados possui movimento legal.',
      },
    ],
  },
  {
    id: 'gamao_hits',
    stepNumber: 3,
    title: 'Bloqueio, Pedra Solitária (Blot) e Barra',
    subtitle: 'Ataque e proteção no centro do tabuleiro',
    summary:
      'Uma casa com 2 ou mais pedras suas fica FECHADA: o adversário não pode pousar ali. Já 1 pedra sozinha (blot) pode ser capturada e enviada à barra central.',
    bullets: [
      'Casa com 2+ pedras da mesma cor é uma casa segura (âncora ou ponto feito).',
      'Se você cair numa casa com apenas 1 pedra rival, você a captura! Ela vai para a barra e o rival fica travado até reentrar na sua casa interna.',
      'Enquanto tiver qualquer pedra na barra central, você é OBRIGADO a reentrá-la antes de mexer qualquer outra pedra.',
    ],
    exampleNote: 'Casa 7 com 1 preta solitária pronta para captura',
    exampleDice: [6, 1],
    exampleSlice: [
      { pointLabel: '13', white: 4, black: 0 },
      { pointLabel: '12', white: 0, black: 3 },
      { pointLabel: '9', white: 2, black: 0 },
      { pointLabel: '8', white: 2, black: 0 },
      { pointLabel: '7', white: 0, black: 1, highlight: true },
      { pointLabel: '6', white: 5, black: 0 },
    ],
    quizQuestion: 'Você tem 1 pedra na barra central e tirou 6-3. A casa 22 (dado 3) está aberta, mas outras casas no tabuleiro estão mais atraentes. O que fazer?',
    quizOptions: [
      {
        label: 'Reentrar primeiro a pedra da barra usando o 3',
        correct: true,
        feedback: 'Correto! Nenhuma outra pedra pode se mover enquanto houver pedra sua na barra.',
      },
      {
        label: 'Mexer primeiro na casa 6 para proteger um blot',
        correct: false,
        feedback: 'Ilegal no Gamão: sair da barra tem prioridade absoluta sobre todo o tabuleiro.',
      },
    ],
  },
  {
    id: 'gamao_prime',
    stepNumber: 4,
    title: 'Barreira (Prime) e Contagem de Pips',
    subtitle: 'Controlando o ritmo da corrida',
    summary:
      'O Pip Count mostra quantos pontos faltam para cada lado zerar o tabuleiro. Quem está na frente na corrida busca escapar; quem está atrás constrói barreiras (Primes).',
    bullets: [
      'Quanto menor o seu Pip Count, mais perto você está da vitória na corrida pura.',
      'Fechar 4 a 6 casas seguidas cria um "Prime": pedras inimigas atrás dele não conseguem pular com um único dado (pois o máximo é 6).',
      'Evite deixar pedras solitárias dentro da própria casa interna sem cobertura quando o adversário ainda tem pedras atrás.',
    ],
    exampleNote: 'Barreira fechada das casas 8 até 4 bloqueia o avanço rival',
    exampleDice: [3, 2],
    exampleSlice: [
      { pointLabel: '8', white: 2, black: 0, highlight: true },
      { pointLabel: '7', white: 2, black: 0, highlight: true },
      { pointLabel: '6', white: 4, black: 0, highlight: true },
      { pointLabel: '5', white: 2, black: 0, highlight: true },
      { pointLabel: '4', white: 2, black: 0, highlight: true },
      { pointLabel: '3', white: 0, black: 2 },
    ],
    quizQuestion: 'Seu Pip Count é 48 e o do adversário é 79, sem pedras rivais atrás das suas. Qual a melhor postura?',
    quizOptions: [
      {
        label: 'Jogar seguro na corrida, evitando deixar pedras solitárias expostas',
        correct: true,
        feedback: 'Brilhante! Com vantagem confortável de pips, você só perde se tomar uma captura evitável.',
      },
      {
        label: 'Espalhar blots pelo meio para tentar capturar o rival',
        correct: false,
        feedback: 'Arriscado demais quando você já está na frente na corrida sem contato.',
      },
    ],
  },
  {
    id: 'gamao_bearoff',
    stepNumber: 5,
    title: 'Recolher (Bear Off), Gamão e Backgammon',
    subtitle: 'Finalizando a partida e multiplicando pontos',
    summary:
      'Com todas as 15 pedras na casa interna (6 a 1), você passa a retirar pedras. Um dado maior só pode retirar de uma casa menor se não houver nenhuma pedra acima dela.',
    bullets: [
      'Se tirar 5 e tiver pedra na casa 5, retire-a. Se não tiver nada na casa 5 nem na 6, pode usar o 5 para retirar da casa mais alta (ex: casa 4).',
      'Vitória Simples (1x): o adversário já retirou pelo menos 1 pedra.',
      'Gamão (2x): você vence antes que o adversário consiga retirar qualquer pedra.',
      'Backgammon (3x): o adversário não retirou nenhuma pedra E ainda tem pedra na barra ou na sua casa interna.',
    ],
    exampleNote: 'Recolhendo com todas as pedras entre as casas 6 e 1',
    exampleDice: [6, 4],
    exampleSlice: [
      { pointLabel: '6', white: 0, black: 0 },
      { pointLabel: '5', white: 0, black: 0 },
      { pointLabel: '4', white: 3, black: 0, highlight: true },
      { pointLabel: '3', white: 2, black: 0 },
      { pointLabel: '2', white: 2, black: 0 },
      { pointLabel: '1', white: 1, black: 0 },
    ],
    quizQuestion: 'Todas as suas pedras restantes estão nas casas 4, 3 e 1, e você tirou 6 e 4. Como pode usar o 6?',
    quizOptions: [
      {
        label: 'Retirando uma pedra da casa 4 (pois não há pedras na 5 nem na 6)',
        correct: true,
        feedback: 'Exato! Sem pedras em casas mais altas, o dado maior recolhe diretamente da casa ocupada mais alta.',
      },
      {
        label: 'O 6 é desperdiçado e você só joga o 4',
        correct: false,
        feedback: 'Não desperdiça: na fase de recolhimento, um dado maior retira da casa mais alta disponível.',
      },
    ],
  },
];
