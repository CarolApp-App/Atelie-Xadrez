import type { DifficultyLevel, MoveClassification } from './chess';

export type QuizMode = 'solo' | 'learning' | 'local';

export type QuizThemeId =
  | 'aleatorio'
  | 'geografia'
  | 'matematica'
  | 'musica'
  | 'aviacao'
  | 'danca'
  | 'personagens'
  | 'historia'
  | 'ciencias'
  | 'cinema'
  | 'esportes'
  | 'gastronomia'
  | 'tecnologia'
  | 'mitologia'
  | 'literatura'
  | 'natureza'
  | 'personalizado';

export interface QuizThemeMeta {
  id: QuizThemeId;
  label: string;
  subtitle: string;
  category: 'destaque' | 'artes' | 'ciencias' | 'cultura';
  keywords: string[];
}

export interface QuizQuestion {
  id: string;
  themeId: QuizThemeId;
  themeLabel: string;
  difficulty: DifficultyLevel;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  hint: string;
  topicTags: string[];
}

export interface QuizAnalyzedStep {
  stepNumber: number;
  questionId: string;
  themeLabel: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  chosenIndex: number | null;
  playerSlot: 1 | 2;
  isCorrect: boolean;
  usedHint: boolean;
  timeSpentSec: number;
  pointsEarned: number;
  classification: MoveClassification;
  explanation: string;
}

export interface QuizGameState {
  themeId: string;
  themeLabel: string;
  selectedThemes: QuizThemeId[];
  customTopicQuery: string;
  mode: QuizMode;
  difficulty: DifficultyLevel;
  timeLimitSec: number; // 0 = sem limite, 20, 30
  questions: QuizQuestion[];
  currentIndex: number;
  activePlayer: 1 | 2; // Used in 'local' 2P mode
  scoreP1: number;
  scoreP2: number;
  correctP1: number;
  correctP2: number;
  streak: number;
  bestStreak: number;
  eliminatedOptions: number[];
  hintRevealed: boolean;
  lastChosenIndex: number | null;
  phase: 'answering' | 'feedback' | 'completed';
}

export interface QuizGameRecord {
  id: string;
  ownerId: string;
  themeId: string;
  themeLabel: string;
  mode: QuizMode;
  difficulty: DifficultyLevel;
  status: 'active' | 'completed';
  result: 'ongoing' | 'completed' | 'p1_win' | 'p2_win' | 'draw';
  resultReason: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  bestStreak: number;
  accuracy: number;
  gameState: QuizGameState;
  history: QuizAnalyzedStep[];
  createdAt?: unknown;
  updatedAt?: unknown;
  updatedAtMs?: number;
}

export interface CustomQuizDeck {
  id: string;
  title: string;
  description: string;
  questions: QuizQuestion[];
  createdAtMs: number;
}

export interface QuizLessonStep {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  summary: string;
  bullets: string[];
  quizQuestion: string;
  quizOptions: Array<{ label: string; correct: boolean; feedback: string }>;
}

export const QUIZ_LESSONS: QuizLessonStep[] = [
  {
    id: 'quiz_themes',
    stepNumber: 1,
    title: 'Escolha de Temas e Busca Livre',
    subtitle: 'De Aviação e Dança a Matemática infinita',
    summary:
      'Você pode jogar um único tema fechado, combinar vários assuntos ao mesmo tempo ou digitar qualquer palavra-chave para montar um desafio sob medida.',
    bullets: [
      'Selecione um ou mais temas no catálogo (Geografia, Matemática, Música, Aviação, Dança, Personagens e muitos outros).',
      'Use a busca por assunto (ex.: "Santos Dumont", "Ballet", "Capitais" ou "Rock") para filtrar perguntas específicas.',
      'Também é possível criar e salvar seus próprios temas personalizados com suas perguntas.',
    ],
    quizQuestion: 'Como combinar Geografia e Aviação na mesma partida de Quiz?',
    quizOptions: [
      {
        label: 'Marcando mais de um tema na seleção ou escolhendo Mix Geral',
        correct: true,
        feedback: 'Exato! O seletor permite combinar múltiplos temas ou misturar todo o acervo.',
      },
      {
        label: 'Apenas jogando duas partidas separadas',
        correct: false,
        feedback: 'Não precisa: você pode combinar quantos temas quiser na mesma rodada.',
      },
    ],
  },
  {
    id: 'quiz_elimination',
    stepNumber: 2,
    title: 'Técnica da Eliminação Progressiva',
    subtitle: 'Aumente suas chances mesmo quando houver dúvida',
    summary:
      'Em perguntas de múltipla escolha, descartar 1 ou 2 alternativas impossíveis transforma um chute de 25% em uma decisão lógica de 50% ou mais.',
    bullets: [
      'Observe datas, unidades de medida e coerência histórica antes de olhar para a opção mais óbvia.',
      'No Modo Aprendizado ou usando Dica 50/50, duas alternativas incorretas são eliminadas para destacar o raciocínio.',
      'Leia o enunciado até o final: palavras como "exceto", "menor" ou "mais antigo" invertem a resposta.',
    ],
    quizQuestion: 'Ao enfrentar uma questão difícil com 4 alternativas, qual é o melhor primeiro passo?',
    quizOptions: [
      {
        label: 'Descartar primeiro as opções claramente incoerentes com o contexto',
        correct: true,
        feedback: 'Perfeito! Eliminar distratores reduz o erro por impulso e revela pistas no enunciado.',
      },
      {
        label: 'Clicar rapidamente na primeira alternativa para ganhar bônus de tempo',
        correct: false,
        feedback: 'Um erro zera a sequência de acertos (streak), valendo muito menos do que pensar 3 segundos a mais.',
      },
    ],
  },
  {
    id: 'quiz_streak',
    stepNumber: 3,
    title: 'Sequência (Streak) e Gestão do Tempo',
    subtitle: 'Equilíbrio entre velocidade e precisão',
    summary:
      'Cada acerto seguido amplia sua sequência e multiplica os pontos da rodada. Erros reiniciam o streak, enquanto o Modo Aprendizado remove o cronômetro.',
    bullets: [
      'Acertos seguidos garantem bônus progressivo de sequência (até +50% por questão).',
      'Responder sem dica mantém a pontuação cheia; usar dica ajuda a consolidar o conceito com menor bônus.',
      'Você pode configurar partidas de 5, 10 ou 15 perguntas e cronômetro livre, 20s ou 30s.',
    ],
    quizQuestion: 'Qual modo é ideal para estudar um tema novo sem pressão de relógio?',
    quizOptions: [
      {
        label: 'Modo Aprendizado Guiado (com explicação completa a cada questão)',
        correct: true,
        feedback: 'Correto! No Modo Aprendizado você pode pedir dicas e ler a explicação pedagógica sem pressa.',
      },
      {
        label: 'Desafio Cronometrado de 20s em nível Mestre',
        correct: false,
        feedback: 'Esse modo é ótimo para adrenalina e pontuação máxima, não para estudo calmo.',
      },
    ],
  },
  {
    id: 'quiz_review',
    stepNumber: 4,
    title: 'Revisão Pós-Jogo e Duelo Local',
    subtitle: 'Aprenda com cada erro e desafie amigos',
    summary:
      'Ao terminar, cada pergunta fica registrada na nuvem com sua resposta, a alternativa correta e a explicação detalhada para estudo na aba Revisão.',
    bullets: [
      'No modo Duelo Local 2P, dois jogadores alternam perguntas na mesma tela para comparar pontuação e precisão.',
      'Todas as partidas são salvas no histórico para você refazer ou revisar as explicações.',
    ],
    quizQuestion: 'Onde você pode rever as explicações das perguntas que errou após terminar um Quiz?',
    quizOptions: [
      {
        label: 'Na aba Revisão ou abrindo a partida salva no Histórico',
        correct: true,
        feedback: 'Isso mesmo! Cada questão respondida guarda o resumo completo e o gabarito comentado.',
      },
      {
        label: 'As respostas somem assim que a partida acaba',
        correct: false,
        feedback: 'O histórico guarda todas as rodadas para consulta e estudo posterior.',
      },
    ],
  },
];
