import type { MoveClassification } from './chess';

export type AssociationsMode = 'solo' | 'learning';

export type AssociationsDifficulty =
  | 'amateur'
  | 'easy'
  | 'intermediate'
  | 'advanced'
  | 'expert'
  | 'pro';

export type AssociationsPackId =
  | 'mixed'
  | 'nature_science'
  | 'culture_arts'
  | 'daily_life'
  | 'brazil_world';

export interface AssociationsDifficultyMeta {
  id: AssociationsDifficulty;
  label: string;
  shortLabel: string;
  categoriesCount: number;
  columnCount: number;
  maxMoves: number; // 0 = unlimited (or Solo mode budget)
  hiddenRatio: number; // 0..0.6 fraction of lower tableau cards starting face-down
  description: string;
}

export const ASSOCIATIONS_DIFFICULTIES: AssociationsDifficultyMeta[] = [
  {
    id: 'amateur',
    label: 'Amador',
    shortLabel: 'Amador',
    categoriesCount: 3,
    columnCount: 4,
    maxMoves: 45,
    hiddenRatio: 0,
    description: '3 categorias e todas as cartas abertas para aprender o fluxo',
  },
  {
    id: 'easy',
    label: 'Fácil',
    shortLabel: 'Fácil',
    categoriesCount: 4,
    columnCount: 4,
    maxMoves: 55,
    hiddenRatio: 0.25,
    description: '4 categorias, uma coluna livre e poucas cartas viradas',
  },
  {
    id: 'intermediate',
    label: 'Intermediário',
    shortLabel: 'Interm.',
    categoriesCount: 5,
    columnCount: 5,
    maxMoves: 70,
    hiddenRatio: 0.35,
    description: '5 categorias com rotação de slots e uso estratégico do monte',
  },
  {
    id: 'advanced',
    label: 'Avançado',
    shortLabel: 'Avançado',
    categoriesCount: 6,
    columnCount: 5,
    maxMoves: 85,
    hiddenRatio: 0.45,
    description: '6 categorias com pistas sutis e gerenciamento das colunas',
  },
  {
    id: 'expert',
    label: 'Especialista',
    shortLabel: 'Espec.',
    categoriesCount: 7,
    columnCount: 5,
    maxMoves: 98,
    hiddenRatio: 0.5,
    description: '7 categorias próximas que exigem agrupar e revelar na hora certa',
  },
  {
    id: 'pro',
    label: 'Profissional',
    shortLabel: 'Pro',
    categoriesCount: 8,
    columnCount: 5,
    maxMoves: 110,
    hiddenRatio: 0.55,
    description: '8 categorias completas com margem justa de movimentos no Solo',
  },
];

export interface AssociationsPackMeta {
  id: AssociationsPackId;
  label: string;
  description: string;
}

export const ASSOCIATIONS_PACKS: AssociationsPackMeta[] = [
  { id: 'mixed', label: 'Misto Clássico', description: 'Variedade de temas do cotidiano à ciência' },
  { id: 'nature_science', label: 'Natureza & Ciência', description: 'Fauna, flora, espaço, corpo e elementos' },
  { id: 'culture_arts', label: 'Cultura & Artes', description: 'Música, literatura, cinema, dança e mitologia' },
  { id: 'daily_life', label: 'Vida Cotidiana', description: 'Cozinha, casa, roupas, ferramentas e esportes' },
  { id: 'brazil_world', label: 'Brasil & Mundo', description: 'Capitais, oceanos, idiomas, monumentos e viagens' },
];

export type AssociationsAccent =
  | 'amber'
  | 'emerald'
  | 'sky'
  | 'rose'
  | 'violet'
  | 'teal'
  | 'orange'
  | 'indigo';

export interface AssociationsCategoryDef {
  id: string;
  title: string;
  pack: Exclude<AssociationsPackId, 'mixed'>;
  accent: AssociationsAccent;
  clue: string; // Gentle pedagogical hint in Learning mode
  words: [string, string, string, string];
}

export interface AssociationsCard {
  id: string;
  categoryId: string;
  kind: 'category' | 'word';
  label: string;
  accent: AssociationsAccent;
  faceUp: boolean;
}

export interface AssociationsFoundationSlot {
  slotIndex: number; // 0..3
  categoryId: string | null;
  categoryTitle: string;
  accent: AssociationsAccent | null;
  cards: AssociationsCard[]; // Category card first (optional once tracked), then word cards (max 4 word cards)
}

export interface AssociationsSelection {
  source: 'waste' | 'tableau';
  colIndex?: number;
  cardIndex?: number; // Start index in column for moving a contiguous same-category group
}

export interface AssociationsDestination {
  target: 'foundation' | 'tableau';
  index: number; // Foundation slotIndex or tableau colIndex
}

export interface AssociationsHint {
  id: string;
  type:
    | 'complete_foundation'
    | 'to_foundation'
    | 'category_to_foundation'
    | 'group_tableau'
    | 'move_to_empty'
    | 'draw_stock'
    | 'recycle_stock';
  source: 'stock' | 'waste' | 'tableau';
  sourceCol?: number;
  sourceCardIndex?: number;
  target?: 'foundation' | 'tableau';
  targetIndex?: number;
  title: string;
  explanation: string;
}

export interface AssociationsAnalyzedMove {
  stepNumber: number;
  action: 'move_foundation' | 'complete_category' | 'group_tableau' | 'move_empty' | 'draw' | 'recycle' | 'invalid';
  cardLabel: string;
  categoryTitle: string;
  fromLabel: string;
  toLabel: string;
  isCorrect: boolean;
  usedHint: boolean;
  comment: string;
  classification: MoveClassification;
  elapsedSec: number;
}

export interface AssociationsGameState {
  packId: AssociationsPackId;
  difficulty: AssociationsDifficulty;
  mode: AssociationsMode;
  categories: Array<{
    id: string;
    title: string;
    accent: AssociationsAccent;
    clue: string;
    words: string[];
  }>;
  stock: AssociationsCard[];
  waste: AssociationsCard[];
  tableau: AssociationsCard[][];
  foundations: AssociationsFoundationSlot[];
  completedCategoryIds: string[];
  movesUsed: number;
  maxMoves: number; // 0 = unlimited (learning mode)
  mistakes: number;
  hintsUsed: number;
  score: number;
  streak: number;
  bestStreak: number;
  elapsedSec: number;
  status: 'active' | 'completed' | 'failed';
}

export interface AssociationsGameRecord {
  id: string;
  ownerId: string;
  mode: AssociationsMode;
  difficulty: AssociationsDifficulty;
  packId: AssociationsPackId;
  status: 'active' | 'completed';
  result: 'ongoing' | 'win' | 'loss';
  resultReason: string;
  elapsedSec: number;
  movesUsed: number;
  mistakes: number;
  hintsUsed: number;
  completedCount: number;
  totalCategories: number;
  score: number;
  accuracy: number;
  gameState: AssociationsGameState;
  history: AssociationsAnalyzedMove[];
  updatedAtMs?: number;
}

export interface AssociationsLesson {
  id: string;
  step: number;
  title: string;
  concept: string;
  description: string;
  exampleCards: string[];
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const ASSOCIATIONS_LESSONS: AssociationsLesson[] = [
  {
    id: 'lesson_category_card',
    step: 1,
    title: 'Ancore a Carta-Categoria na Base',
    concept: 'Fundação por coroa',
    description:
      'Cada grupo tem 1 Carta-Categoria (marcada com ícone de coroa) e 4 cartas de palavras relacionadas. Sempre que revelar uma Carta-Categoria, leve-a para um dos espaços vazios no topo para abrir a coleta daquela categoria.',
    exampleCards: ['[Coroa] Planetas', 'Marte', 'Vênus', 'Saturno', 'Júpiter'],
    question: 'Qual carta deve entrar primeiro em um espaço vazio de Base no topo?',
    options: [
      'A Carta-Categoria (com ícone de coroa)',
      'Qualquer carta de palavra solta',
      'A última carta do monte',
    ],
    correctIndex: 0,
    explanation:
      'Apenas uma Carta-Categoria abre um slot de Base. Assim que ela entra, as 4 palavras daquela família podem ser encaixadas nela em qualquer ordem.',
  },
  {
    id: 'lesson_group_same_category',
    step: 2,
    title: 'Agrupe Palavras Iguais na Mesa',
    concept: 'Empilhamento inteligente',
    description:
      'Você pode mover uma carta de palavra (ou um bloco inteiro de cartas da mesma categoria) sobre outra carta da mesma categoria nas colunas abaixo. Isso libera cartas viradas para baixo sem gastar espaço à toa.',
    exampleCards: ['Violão + Piano', '→ sobre Flauta', 'Revela carta oculta'],
    question: 'Quando vale mais a pena juntar duas cartas da mesma categoria em uma coluna?',
    options: [
      'Quando a coluna original revela uma carta virada para baixo',
      'Apenas quando o monte está vazio',
      'Nunca — sempre deixe tudo separado',
    ],
    correctIndex: 0,
    explanation:
      'Agrupar cartas da mesma família reduz colunas entupidas e revela cartas ocultas — e depois você ainda pode subir o grupo inteiro de uma vez para a Base!',
  },
  {
    id: 'lesson_empty_column',
    step: 3,
    title: 'Use Colunas Vazias como Respiro',
    concept: 'Manobra de espaço',
    description:
      'Esvaziar uma coluna cria uma vaga universal: qualquer carta ou grupo do mesmo tema pode ir para lá temporariamente, abrindo caminho para alcançar uma Carta-Categoria escondida.',
    exampleCards: ['Coluna 3 vazia', '← Move bloco de 2 cartas', 'Carta-Categoria liberada'],
    question: 'O que pode ser colocado em uma coluna vazia da mesa?',
    options: [
      'Apenas Cartas-Categoria',
      'Qualquer carta aberta ou grupo válido da mesma categoria',
      'Somente cartas do descarte',
    ],
    correctIndex: 1,
    explanation:
      'As colunas vazias funcionam como área livre para manobrar qualquer carta aberta ou bloco unido da mesma categoria.',
  },
  {
    id: 'lesson_slot_rotation',
    step: 4,
    title: 'Complete 4/4 para Liberar Espaço',
    concept: 'Rotação das Bases',
    description:
      'Nos níveis Intermediário a Profissional há mais categorias (5 a 8) do que espaços de Base (4). Ao completar 4/4 palavras em uma Base, a categoria é concluída automaticamente e o slot fica livre para a próxima.',
    exampleCards: ['Frutas (4/4)', '✓ Arquivada (+150 pts)', 'Slot liberado!'],
    question: 'Por que é importante priorizar categorias que já têm várias palavras visíveis?',
    options: [
      'Porque ao fechar 4/4 o espaço de Base é liberado para outra categoria',
      'Porque dá menos pontos fechar rápido',
      'Porque cartas viradas somem sozinhas',
    ],
    correctIndex: 0,
    explanation:
      'Fechar uma categoria cedo libera um dos 4 espaços de Base, evita travamentos e mantém seu ritmo de movimentos sob controle.',
  },
  {
    id: 'lesson_stock_recycle',
    step: 5,
    title: 'Gerencie o Monte e Evite Erros',
    concept: 'Leitura cuidadosa',
    description:
      'O Monte entrega uma carta por vez no Descarte e pode ser reciclado quando acabar. Antes de tentar encaixar uma palavra ambígua, observe todas as categorias abertas e use a Dica pedagógica se ficar em dúvida.',
    exampleCards: ['Monte → Descarte', 'Reciclar gratuito', 'Dica destaca par ideal'],
    question: 'O que acontece quando você tenta colocar "Coral" em uma categoria errada?',
    options: [
      'Ela troca de categoria automaticamente',
      'Ela volta ao lugar com aviso e conta 1 erro na precisão',
      'O jogo apaga todas as cartas',
    ],
    correctIndex: 1,
    explanation:
      'Em caso de associação incorreta, a carta não encaixa, exibe uma orientação e registra o erro. No modo Aprendizado você tem movimentos ilimitados para experimentar.',
  },
];
