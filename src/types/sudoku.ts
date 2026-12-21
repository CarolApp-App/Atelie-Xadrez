import type { MoveClassification } from './chess';

export type SudokuMode = 'solo' | 'learning';

export type SudokuDifficulty =
  | 'amateur'
  | 'easy'
  | 'intermediate'
  | 'advanced'
  | 'expert'
  | 'pro';

export interface SudokuDifficultyMeta {
  id: SudokuDifficulty;
  label: string;
  shortLabel: string;
  clues: number;
  description: string;
}

export const SUDOKU_DIFFICULTIES: SudokuDifficultyMeta[] = [
  {
    id: 'amateur',
    label: 'Amador',
    shortLabel: 'Amador',
    clues: 46,
    description: 'Muitas pistas para pegar o ritmo',
  },
  {
    id: 'easy',
    label: 'Fácil',
    shortLabel: 'Fácil',
    clues: 39,
    description: 'Deduções diretas por linha e bloco',
  },
  {
    id: 'intermediate',
    label: 'Intermediário',
    shortLabel: 'Interm.',
    clues: 33,
    description: 'Exige notas e candidatos escondidos',
  },
  {
    id: 'advanced',
    label: 'Avançado',
    shortLabel: 'Avançado',
    clues: 28,
    description: 'Pares, triplas e leitura cruzada',
  },
  {
    id: 'expert',
    label: 'Especialista',
    shortLabel: 'Espec.',
    clues: 24,
    description: 'Poucas pistas e raciocínio profundo',
  },
  {
    id: 'pro',
    label: 'Profissional',
    shortLabel: 'Pro',
    clues: 22,
    description: 'Desafio máximo com pistas mínimas',
  },
];

export interface SudokuAnalyzedMove {
  stepNumber: number;
  cell: number; // 0..80
  row: number; // 1..9
  col: number; // 1..9
  prevValue: number; // 0..9
  newValue: number; // 0..9
  isCorrect: boolean;
  usedHint: boolean;
  technique: string;
  comment: string;
  classification: MoveClassification;
  elapsedSec: number;
}

export interface SudokuHint {
  cell: number;
  row: number;
  col: number;
  value: number;
  technique: string;
  explanation: string;
  highlightCells: number[];
}

export interface SudokuGameState {
  puzzle: string; // 81 chars '0'-'9'
  solution: string; // 81 chars '1'-'9'
  board: string; // 81 chars '0'-'9'
  notes: Record<string, number[]>; // key = cell index string '0'..'80'
  difficulty: SudokuDifficulty;
  mode: SudokuMode;
  mistakes: number;
  maxMistakes: number; // 0 = unlimited (learning mode)
  hintsUsed: number;
  elapsedSec: number;
  status: 'active' | 'completed' | 'failed';
  lastHintCell: number | null;
}

export interface SudokuGameRecord {
  id: string;
  ownerId: string;
  mode: SudokuMode;
  difficulty: SudokuDifficulty;
  status: 'active' | 'completed';
  result: 'ongoing' | 'win' | 'loss';
  resultReason: string;
  elapsedSec: number;
  mistakes: number;
  hintsUsed: number;
  filledCount: number;
  accuracy: number;
  gameState: SudokuGameState;
  history: SudokuAnalyzedMove[];
  createdAt?: unknown;
  updatedAt?: unknown;
  updatedAtMs?: number;
}

export interface SudokuLessonStep {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  summary: string;
  bullets: string[];
  quizQuestion: string;
  quizOptions: Array<{ label: string; correct: boolean; feedback: string }>;
}

export const SUDOKU_LESSONS: SudokuLessonStep[] = [
  {
    id: 'sudoku_rules',
    stepNumber: 1,
    title: 'Regras Fundamentais',
    subtitle: 'Três restrições simples: linha, coluna e bloco 3×3',
    summary:
      'O Sudoku é um quebra-cabeça lógico puro em uma grade 9×9 dividida em nove quadrantes 3×3. Não envolve contas matemáticas: apenas observação e eliminação.',
    bullets: [
      'Cada linha horizontal deve conter os dígitos de 1 a 9 exatamente uma vez.',
      'Cada coluna vertical deve conter os dígitos de 1 a 9 sem repetição.',
      'Cada bloco (quadrante) 3×3 também deve conter todos os números de 1 a 9.',
    ],
    quizQuestion: 'O que acontece se o número 7 já estiver no bloco 3×3 superior esquerdo?',
    quizOptions: [
      {
        label: 'Nenhum outro 7 pode entrar naquele bloco, nem na linha ou coluna dele',
        correct: true,
        feedback: 'Exato! Todo número colocado restringe simultaneamente sua linha, sua coluna e seu quadrante 3×3.',
      },
      {
        label: 'Você pode repetir o 7 no mesmo bloco se estiver em colunas diferentes',
        correct: false,
        feedback: 'Nunca! Um bloco 3×3 inteiro só pode ter um único exemplar de cada dígito de 1 a 9.',
      },
    ],
  },
  {
    id: 'sudoku_naked_single',
    stepNumber: 2,
    title: 'Último Candidato (Naked Single)',
    subtitle: 'A técnica mais rápida do Amador ao Intermediário',
    summary:
      'Ao cruzar os números já existentes na linha, coluna e bloco de uma célula vazia, muitas vezes resta apenas um único dígito possível.',
    bullets: [
      'Procure primeiro linhas, colunas ou blocos que já tenham 6 ou mais números preenchidos.',
      'Ao tocar em uma célula vazia no Modo Aprendizado, veja quais candidatos sobram.',
      'Quando apenas 1 número não aparece nos vizinhos, ele é obrigatório naquela casa.',
    ],
    quizQuestion: 'Se uma célula vê os dígitos 1, 2, 3, 4, 6, 7, 8 e 9 em sua linha/coluna/bloco, qual número entra nela?',
    quizOptions: [
      {
        label: 'Apenas o número 5',
        correct: true,
        feedback: 'Perfeito! Como os outros oito dígitos já estão bloqueados, 5 é o Último Candidato.',
      },
      {
        label: 'Qualquer número ímpar ainda faltando no tabuleiro',
        correct: false,
        feedback: 'Como 1, 3, 7 e 9 já estão bloqueados pelos vizinhos, apenas o 5 é válido.',
      },
    ],
  },
  {
    id: 'sudoku_hidden_single',
    stepNumber: 3,
    title: 'Candidato Escondido (Hidden Single)',
    subtitle: 'Olhe por número em vez de olhar por célula',
    summary:
      'Mesmo quando uma célula aceita vários candidatos, um dígito específico pode ter apenas um único lugar livre dentro de um bloco 3×3, linha ou coluna.',
    bullets: [
      'Use o teclado numérico para destacar onde um dígito (ex.: o 4) já está no tabuleiro.',
      'Trace mentalmente as linhas e colunas bloqueadas por cada 4 existente.',
      'Se em um bloco sobrar apenas uma casa livre para o 4, preencha imediatamente.',
    ],
    quizQuestion: 'Por que essa técnica é chamada de "Escondido"?',
    quizOptions: [
      {
        label: 'Porque a casa aceita outros números, mas é a única vaga possível para aquele dígito na região',
        correct: true,
        feedback: 'Isso mesmo! O dígito está "escondido" entre outros candidatos da mesma célula.',
      },
      {
        label: 'Porque o número precisa ser apagado depois de colocado',
        correct: false,
        feedback: 'Uma vez deduzido corretamente, o dígito fica fixo e ajuda a liberar o resto da grade.',
      },
    ],
  },
  {
    id: 'sudoku_notes',
    stepNumber: 4,
    title: 'Notas a Lápis e Pares Nus',
    subtitle: 'Essencial nos níveis Avançado e Especialista',
    summary:
      'Ative o modo Notas (Lápis) para registrar candidatos possíveis em cada casa. Ao encontrar duas células na mesma região com apenas o mesmo par (ex.: {2, 8}), você elimina 2 e 8 do restante daquela região.',
    bullets: [
      'Use o botão "Auto-notas" quando quiser agilizar a análise sem perder o raciocínio.',
      'Ao preencher um número, o app limpa automaticamente essa nota na linha, coluna e bloco.',
      'Pares e triplas nuas quebram travamentos onde não há mais candidatos únicos visíveis.',
    ],
    quizQuestion: 'Se duas casas na mesma linha só podem conter {3, 6}, o que você pode concluir?',
    quizOptions: [
      {
        label: 'Remover 3 e 6 das notas de todas as outras células dessa mesma linha',
        correct: true,
        feedback: 'Brilhante! Esses dois números obrigatoriamente ocuparão aquelas duas casas.',
      },
      {
        label: 'Colocar 3 e 6 em qualquer ordem imediatamente sem checar o bloco',
        correct: false,
        feedback: 'Ainda não sabemos qual vai em qual casa — apenas que os outros espaços da linha não podem recebê-los.',
      },
    ],
  },
  {
    id: 'sudoku_pro',
    stepNumber: 5,
    title: 'Leitura Profissional e Ritmo',
    subtitle: 'Da precisão de Amador ao domínio de Profissional',
    summary:
      'Nos níveis Especialista e Profissional, evite chutes: cada erro compromete o tabuleiro inteiro. Trabalhe por interseções (pointing pairs) e mantenha a calma.',
    bullets: [
      'Quando um candidato dentro de um bloco só aparece em uma única linha, ele é eliminado do resto daquela linha fora do bloco.',
      'No Modo Solo, o limite de 3 erros treina o rigor lógico de competição.',
      'Se travar, peça uma Dica Pedagógica — o Coach explica a técnica exata em vez de apenas dar a resposta.',
    ],
    quizQuestion: 'Em um Sudoku Profissional, se o dígito 9 de um bloco só pode ficar na linha superior desse bloco, o que ocorre fora dele?',
    quizOptions: [
      {
        label: 'Nenhum outro 9 pode aparecer naquela mesma linha fora do bloco',
        correct: true,
        feedback: 'Excelente! Essa técnica de "ponte" (Pointing Pair) é indispensável em tabuleiros profissionais.',
      },
      {
        label: 'Nada muda nas células fora daquele bloco 3×3',
        correct: false,
        feedback: 'Como o bloco precisa ter um 9 e ele só cabe naquela linha, o resto da linha perde o candidato 9.',
      },
    ],
  },
];
