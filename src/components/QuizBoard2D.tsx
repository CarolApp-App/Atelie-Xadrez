import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  HelpCircle,
  Layers,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import type { DifficultyLevel } from '../types/chess';
import type {
  CustomQuizDeck,
  QuizAnalyzedStep,
  QuizGameState,
  QuizMode,
  QuizQuestion,
  QuizThemeId,
} from '../types/quiz';
import {
  CURATED_QUIZ_BANK,
  QUIZ_THEMES,
  normalizeTopicText,
} from '../services/quizEngine';

interface QuizBoard2DProps {
  state: QuizGameState;
  history: QuizAnalyzedStep[];
  setupOpen: boolean;
  onOpenSetup: () => void;
  onCloseSetup: () => void;
  onStartQuiz: (params: {
    selectedThemes: QuizThemeId[];
    customTopicQuery: string;
    mode: QuizMode;
    difficulty: DifficultyLevel;
    questionCount: number;
    timeLimitSec: number;
    activeCustomDeckId?: string | null;
  }) => void;
  onAnswer: (chosenIndex: number | null, timeSpentSec: number) => void;
  onNextQuestion: () => void;
  onUseHint: () => void;
  onReplaySameTheme: () => void;
  onOpenReviewDrawer: () => void;
  customDecks: CustomQuizDeck[];
  onCreateCustomDeck: (deck: CustomQuizDeck) => void;
  onDeleteCustomDeck: (deckId: string) => void;
  isStudying: boolean;
  studyStep: QuizAnalyzedStep | null;
  onExitStudy: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const SUGGESTED_TOPICS = [
  'Aviação',
  'Dança',
  'Geografia',
  'Matemática',
  'Música',
  'Personagens',
  'Santos Dumont',
  'Ballet',
  'Capitais',
  'Rock & MPB',
  'Mitologia',
  'Cinema',
];

const DIFFICULTIES: Array<{ id: DifficultyLevel; label: string }> = [
  { id: 'beginner', label: 'Iniciante' },
  { id: 'intermediate', label: 'Intermediário' },
  { id: 'advanced', label: 'Avançado' },
  { id: 'master', label: 'Mestre' },
];

export const QuizBoard2D: React.FC<QuizBoard2DProps> = ({
  state,
  history,
  setupOpen,
  onOpenSetup,
  onCloseSetup,
  onStartQuiz,
  onAnswer,
  onNextQuestion,
  onUseHint,
  onReplaySameTheme,
  onOpenReviewDrawer,
  customDecks,
  onCreateCustomDeck,
  onDeleteCustomDeck,
  isStudying,
  studyStep,
  onExitStudy,
}) => {
  // Setup state
  const [searchTopic, setSearchTopic] = useState(state.customTopicQuery || '');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'destaque' | 'artes' | 'ciencias' | 'cultura'>('all');
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [pickedThemes, setPickedThemes] = useState<QuizThemeId[]>(
    state.selectedThemes.length > 0 ? state.selectedThemes : ['aleatorio']
  );
  const [pickedMode, setPickedMode] = useState<QuizMode>(state.mode);
  const [pickedDiff, setPickedDiff] = useState<DifficultyLevel>(state.difficulty);
  const [pickedCount, setPickedCount] = useState<number>(state.questions.length || 10);
  const [pickedTime, setPickedTime] = useState<number>(state.timeLimitSec || 30);
  const [pickedCustomDeckId, setPickedCustomDeckId] = useState<string | null>(null);

  // Custom Quiz Creator inside Setup
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [draftPrompt, setDraftPrompt] = useState('');
  const [draftOptA, setDraftOptA] = useState('');
  const [draftOptB, setDraftOptB] = useState('');
  const [draftOptC, setDraftOptC] = useState('');
  const [draftOptD, setDraftOptD] = useState('');
  const [draftCorrect, setDraftCorrect] = useState<number>(0);
  const [draftExplanation, setDraftExplanation] = useState('');
  const [draftQuestions, setDraftQuestions] = useState<QuizQuestion[]>([]);
  const [creatorError, setCreatorError] = useState('');

  // Question countdown timer
  const [secondsLeft, setSecondsLeft] = useState<number>(state.timeLimitSec || 0);
  const [questionStartMs, setQuestionStartMs] = useState<number>(() => Date.now());

  useEffect(() => {
    setQuestionStartMs(Date.now());
    setSecondsLeft(state.timeLimitSec || 0);
  }, [state.currentIndex, state.questions, state.timeLimitSec, state.mode]);

  useEffect(() => {
    if (setupOpen || isStudying || state.phase !== 'answering' || state.timeLimitSec <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          onAnswer(null, state.timeLimitSec);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [setupOpen, isStudying, state.phase, state.timeLimitSec, state.currentIndex, onAnswer]);

  // Keyboard shortcuts (1-4 / A-D to answer, Enter to continue)
  useEffect(() => {
    if (setupOpen || isStudying) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (state.phase === 'answering') {
        const keyMap: Record<string, number> = {
          '1': 0,
          a: 0,
          A: 0,
          '2': 1,
          b: 1,
          B: 1,
          '3': 2,
          c: 2,
          C: 2,
          '4': 3,
          d: 3,
          D: 3,
        };
        const idx = keyMap[e.key];
        if (typeof idx === 'number' && !state.eliminatedOptions.includes(idx)) {
          e.preventDefault();
          const spent = Math.max(1, Math.round((Date.now() - questionStartMs) / 1000));
          onAnswer(idx, spent);
        }
      } else if (state.phase === 'feedback' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        onNextQuestion();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    setupOpen,
    isStudying,
    state.phase,
    state.eliminatedOptions,
    questionStartMs,
    onAnswer,
    onNextQuestion,
  ]);

  const queryMatchSummary = useMemo(() => {
    const q = normalizeTopicText(searchTopic);
    if (q.length < 2) return null;
    const tokens = q.split(/[\s,;+/]+/).filter((t) => t.length >= 2);
    const pool = [...CURATED_QUIZ_BANK, ...customDecks.flatMap((d) => d.questions)];
    const directMatches = pool.filter((item) => {
      const hay = normalizeTopicText(
        `${item.themeId} ${item.themeLabel} ${item.prompt} ${item.explanation} ${item.topicTags.join(' ')}`
      );
      return tokens.some((tok) => hay.includes(tok));
    });
    const isMathTopic = tokens.some((t) =>
      ['matematica', 'calculo', 'algebra', 'geometria', 'equacao', 'equacoes', 'numeros', 'porcentagem', 'logica'].includes(t)
    );
    return {
      count: directMatches.length + (isMathTopic ? 20 : 0),
      isMathTopic,
    };
  }, [searchTopic, customDecks]);

  const filteredThemes = useMemo(() => {
    const q = normalizeTopicText(searchTopic);
    return QUIZ_THEMES.filter((t) => {
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (!q) return true;
      const hay = normalizeTopicText(`${t.label} ${t.subtitle} ${t.keywords.join(' ')}`);
      return hay.includes(q);
    });
  }, [categoryFilter, searchTopic]);

  const handleToggleTheme = (id: QuizThemeId) => {
    setPickedCustomDeckId(null);
    setSearchTopic('');
    if (!multiSelectMode || id === 'aleatorio') {
      setPickedThemes([id]);
      return;
    }
    setPickedThemes((prev) => {
      const withoutAll = prev.filter((item) => item !== 'aleatorio');
      if (withoutAll.includes(id)) {
        const next = withoutAll.filter((item) => item !== id);
        return next.length > 0 ? next : ['aleatorio'];
      }
      return [...withoutAll, id];
    });
  };

  const handleAddDraftQuestion = () => {
    setCreatorError('');
    if (!draftPrompt.trim() || !draftOptA.trim() || !draftOptB.trim() || !draftOptC.trim() || !draftOptD.trim()) {
      setCreatorError('Preencha a pergunta e todas as 4 alternativas.');
      return;
    }
    const q: QuizQuestion = {
      id: `custom_q_${Date.now()}_${draftQuestions.length}`,
      themeId: 'personalizado',
      themeLabel: newDeckTitle.trim() || 'Meu Tema',
      difficulty: pickedDiff,
      prompt: draftPrompt.trim(),
      options: [draftOptA.trim(), draftOptB.trim(), draftOptC.trim(), draftOptD.trim()],
      correctIndex: draftCorrect,
      hint: 'Questão criada no seu baralho personalizado.',
      explanation:
        draftExplanation.trim() ||
        `A resposta correta é "${[draftOptA, draftOptB, draftOptC, draftOptD][draftCorrect].trim()}".`,
      topicTags: [normalizeTopicText(newDeckTitle || 'personalizado')],
    };
    setDraftQuestions((prev) => [...prev, q]);
    setDraftPrompt('');
    setDraftOptA('');
    setDraftOptB('');
    setDraftOptC('');
    setDraftOptD('');
    setDraftExplanation('');
    setDraftCorrect(0);
  };

  const handleSaveCustomDeck = () => {
    setCreatorError('');
    if (!newDeckTitle.trim()) {
      setCreatorError('Dê um nome para o seu tema personalizado.');
      return;
    }
    if (draftQuestions.length === 0) {
      setCreatorError('Adicione pelo menos 1 pergunta antes de salvar.');
      return;
    }
    const deck: CustomQuizDeck = {
      id: `deck_${Date.now()}`,
      title: newDeckTitle.trim(),
      description: `${draftQuestions.length} pergunta(s) personalizada(s)`,
      questions: draftQuestions.map((q) => ({ ...q, themeLabel: newDeckTitle.trim() })),
      createdAtMs: Date.now(),
    };
    onCreateCustomDeck(deck);
    setPickedCustomDeckId(deck.id);
    setNewDeckTitle('');
    setDraftQuestions([]);
    setCreatorOpen(false);
  };

  const handleLaunchFromSetup = () => {
    onStartQuiz({
      selectedThemes: pickedThemes,
      customTopicQuery: searchTopic.trim(),
      mode: pickedMode,
      difficulty: pickedDiff,
      questionCount: pickedCount,
      timeLimitSec: pickedMode === 'learning' ? 0 : pickedTime,
      activeCustomDeckId: pickedCustomDeckId,
    });
    onCloseSetup();
  };

  // ==================== STUDY / REVIEW SINGLE QUESTION VIEW ====================
  if (isStudying && studyStep) {
    return (
      <div className="w-full max-w-2xl mx-auto space-y-4">
        <div className="bg-[#14171d] border border-white/10 rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xl">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs text-[#e5c482] font-medium">
              Revisão · Questão #{studyStep.stepNumber} · {studyStep.themeLabel}
            </div>
            <button
              type="button"
              onClick={onExitStudy}
              className="min-h-[36px] px-3 rounded-lg bg-white/8 text-xs font-medium text-[#f3f1ec] hover:bg-white/14 cursor-pointer"
            >
              Voltar ao Quiz
            </button>
          </div>

          <h2 className="font-display text-2xl sm:text-[26px] font-semibold text-[#f3f1ec] leading-snug">
            {studyStep.prompt}
          </h2>

          <div className="space-y-2.5">
            {studyStep.options.map((opt, idx) => {
              const isCorrectOpt = idx === studyStep.correctIndex;
              const isChosenOpt = idx === studyStep.chosenIndex;
              return (
                <div
                  key={idx}
                  className={`min-h-[52px] px-4 py-3 rounded-xl border flex items-center justify-between gap-3 text-sm ${
                    isCorrectOpt
                      ? 'bg-emerald-950/60 border-emerald-500/70 text-emerald-100'
                      : isChosenOpt
                        ? 'bg-rose-950/60 border-rose-500/70 text-rose-100'
                        : 'bg-[#0e1014] border-white/10 text-[#9d9a92]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-tabular text-xs font-semibold w-6 h-6 rounded-md bg-white/8 flex items-center justify-center shrink-0">
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="leading-snug">{opt}</span>
                  </div>
                  {isCorrectOpt && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Correta</span>
                    </span>
                  )}
                  {!isCorrectOpt && isChosenOpt && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300 shrink-0">
                      <XCircle className="w-4 h-4" />
                      <span>Sua escolha</span>
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="p-4 rounded-xl bg-[#0e1014] border border-white/10 space-y-1.5">
            <div className="text-xs font-semibold text-[#e5c482]">
              Explicação ({studyStep.isCorrect ? `Acerto · +${studyStep.pointsEarned} pts` : 'Erro · 0 pts'})
            </div>
            <p className="text-xs sm:text-sm text-[#d6d2c9] leading-relaxed">
              {studyStep.explanation}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ==================== THEME PICKER & SETUP VIEW ====================
  if (setupOpen) {
    return (
      <div className="w-full max-w-3xl mx-auto space-y-5 pb-6">
        <div className="bg-[#14171d] border border-white/10 rounded-2xl p-4 sm:p-6 space-y-5 shadow-2xl">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-medium text-[#c89d54]">
                Escolha Livre de Temas
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#f3f1ec]">
                Monte seu Quiz do jeito que quiser
              </h2>
              <p className="text-xs text-[#9d9a92]">
                Escolha um tema, misture vários assuntos ou digite qualquer tópico na busca abaixo.
              </p>
            </div>
            {state.questions.length > 0 && (
              <button
                type="button"
                onClick={onCloseSetup}
                className="min-h-[40px] px-3.5 rounded-xl bg-white/8 hover:bg-white/15 text-xs font-medium text-[#f3f1ec] cursor-pointer"
              >
                Voltar à Mesa Atual
              </button>
            )}
          </div>

          {/* Free-topic Search Input */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8f8c84] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTopic}
                onChange={(e) => {
                  setSearchTopic(e.target.value);
                  setPickedCustomDeckId(null);
                }}
                placeholder="Digite qualquer tema ou assunto (ex.: Aviação, Dança, Capitais, Equações, Ballet, Naruto...)"
                className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#0e1014] border border-white/12 text-xs sm:text-sm text-[#f3f1ec] placeholder:text-[#6f6c66] focus:outline-none focus:border-[#c89d54]"
              />
            </div>

            {queryMatchSummary && (
              <div className="text-[11px] text-[#c7c3ba] flex items-center justify-between gap-2 px-1">
                <span>
                  {queryMatchSummary.count > 0 ? (
                    <>
                      Encontradas{' '}
                      <strong className="text-emerald-300 font-mono-tabular">
                        {queryMatchSummary.isMathTopic ? 'infinitas' : queryMatchSummary.count}
                      </strong>{' '}
                      questões ligadas a “{searchTopic.trim()}”.
                    </>
                  ) : (
                    <>
                      Sem correspondência exata para “{searchTopic.trim()}” — jogará um Mix
                      Interdisciplinar ou você pode criar perguntas próprias abaixo.
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => setSearchTopic('')}
                  className="text-[#e5c482] hover:underline shrink-0 cursor-pointer"
                >
                  Limpar busca
                </button>
              </div>
            )}

            {/* Quick interactive topic buttons */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {SUGGESTED_TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => {
                    setSearchTopic(topic);
                    setPickedCustomDeckId(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] transition-colors cursor-pointer ${
                    normalizeTopicText(searchTopic) === normalizeTopicText(topic)
                      ? 'bg-[#c89d54]/20 border-[#c89d54] text-[#f3f1ec] font-semibold'
                      : 'bg-[#0e1014] border-white/10 text-[#a8a49c] hover:text-[#f3f1ec] hover:border-white/25'
                  }`}
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>

          {/* Category Filters & Multi-Select Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0e1014] border border-white/10">
              {[
                { id: 'all' as const, label: 'Todos (16)' },
                { id: 'destaque' as const, label: 'Destaques' },
                { id: 'artes' as const, label: 'Artes & Música' },
                { id: 'ciencias' as const, label: 'Ciências & Lógicas' },
                { id: 'cultura' as const, label: 'Cultura & História' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    categoryFilter === cat.id
                      ? 'bg-[#c89d54] text-[#0e1014] font-semibold'
                      : 'text-[#9d9a92] hover:text-[#f3f1ec]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setMultiSelectMode((v) => !v);
                setSearchTopic('');
              }}
              className={`min-h-[36px] px-3 rounded-xl border text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                multiSelectMode
                  ? 'bg-[#c89d54]/20 border-[#c89d54] text-[#e5c482]'
                  : 'bg-[#0e1014] border-white/10 text-[#a8a49c] hover:text-[#f3f1ec]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{multiSelectMode ? 'Combinando temas' : 'Combinar vários temas'}</span>
            </button>
          </div>

          {/* Curated Theme Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[280px] overflow-y-auto pr-1">
            {filteredThemes.map((t) => {
              const isSelected = !searchTopic.trim() && !pickedCustomDeckId && pickedThemes.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleToggleTheme(t.id)}
                  className={`text-left p-3 rounded-xl border transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                    isSelected
                      ? 'bg-[#c89d54]/18 border-[#c89d54]'
                      : 'bg-[#0e1014] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-[#f3f1ec] truncate">
                      {t.label}
                    </div>
                    <div className="text-[11px] text-[#9d9a92] mt-0.5 line-clamp-2">
                      {t.subtitle}
                    </div>
                  </div>
                  {isSelected && (
                    <Check className="w-4 h-4 text-[#e5c482] shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>

          {/* User Custom Decks & Builder */}
          <div className="pt-3 border-t border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[#f3f1ec]">
                Meus Temas Personalizados ({customDecks.length})
              </div>
              <button
                type="button"
                onClick={() => setCreatorOpen((v) => !v)}
                className="min-h-[36px] px-3 rounded-lg bg-[#1d212a] border border-white/12 text-xs font-medium text-[#e5c482] hover:bg-white/10 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{creatorOpen ? 'Fechar Criador' : 'Criar Meu Tema'}</span>
              </button>
            </div>

            {customDecks.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {customDecks.map((deck) => {
                  const active = pickedCustomDeckId === deck.id;
                  return (
                    <div
                      key={deck.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                        active
                          ? 'bg-[#c89d54]/20 border-[#c89d54]'
                          : 'bg-[#0e1014] border-white/10'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setPickedCustomDeckId(deck.id);
                          setSearchTopic('');
                        }}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-[#f3f1ec] truncate">
                          {deck.title}
                        </div>
                        <div className="text-[11px] text-[#9d9a92]">
                          {deck.questions.length} pergunta(s)
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (pickedCustomDeckId === deck.id) setPickedCustomDeckId(null);
                          onDeleteCustomDeck(deck.id);
                        }}
                        aria-label={`Excluir tema ${deck.title}`}
                        className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-rose-950/60 text-[#8f8c84] hover:text-rose-300 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {creatorOpen && (
              <div className="p-4 rounded-xl bg-[#0e1014] border border-[#c89d54]/35 space-y-3">
                <div className="text-xs font-semibold text-[#e5c482]">
                  Criar Baralho Personalizado ({draftQuestions.length} adicionada(s))
                </div>
                <input
                  type="text"
                  value={newDeckTitle}
                  onChange={(e) => setNewDeckTitle(e.target.value)}
                  placeholder="Nome do tema (ex.: Aviação Executiva, História da Família...)"
                  className="w-full min-h-[40px] px-3 rounded-lg bg-[#14171d] border border-white/10 text-xs text-[#f3f1ec] focus:outline-none focus:border-[#c89d54]"
                />
                <input
                  type="text"
                  value={draftPrompt}
                  onChange={(e) => setDraftPrompt(e.target.value)}
                  placeholder="Enunciado da pergunta"
                  className="w-full min-h-[40px] px-3 rounded-lg bg-[#14171d] border border-white/10 text-xs text-[#f3f1ec] focus:outline-none focus:border-[#c89d54]"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { idx: 0, val: draftOptA, set: setDraftOptA, label: 'Alternativa A' },
                    { idx: 1, val: draftOptB, set: setDraftOptB, label: 'Alternativa B' },
                    { idx: 2, val: draftOptC, set: setDraftOptC, label: 'Alternativa C' },
                    { idx: 3, val: draftOptD, set: setDraftOptD, label: 'Alternativa D' },
                  ].map((o) => (
                    <div key={o.idx} className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDraftCorrect(o.idx)}
                        title="Marcar como correta"
                        className={`min-h-[38px] min-w-[38px] rounded-lg border text-xs font-bold cursor-pointer ${
                          draftCorrect === o.idx
                            ? 'bg-emerald-600 border-emerald-400 text-white'
                            : 'bg-[#14171d] border-white/10 text-[#9d9a92]'
                        }`}
                      >
                        {OPTION_LETTERS[o.idx]}
                      </button>
                      <input
                        type="text"
                        value={o.val}
                        onChange={(e) => o.set(e.target.value)}
                        placeholder={o.label}
                        className="flex-1 min-h-[38px] px-2.5 rounded-lg bg-[#14171d] border border-white/10 text-xs text-[#f3f1ec] focus:outline-none focus:border-[#c89d54]"
                      />
                    </div>
                  ))}
                </div>
                <input
                  type="text"
                  value={draftExplanation}
                  onChange={(e) => setDraftExplanation(e.target.value)}
                  placeholder="Explicação opcional (mostrada após responder)"
                  className="w-full min-h-[38px] px-3 rounded-lg bg-[#14171d] border border-white/10 text-xs text-[#f3f1ec] focus:outline-none focus:border-[#c89d54]"
                />
                {creatorError && <div className="text-xs text-rose-400">{creatorError}</div>}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddDraftQuestion}
                    className="min-h-[40px] px-3.5 rounded-lg bg-[#1d212a] border border-white/12 text-xs font-semibold text-[#f3f1ec] hover:bg-white/10 cursor-pointer"
                  >
                    + Adicionar Pergunta
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveCustomDeck}
                    className="min-h-[40px] px-4 rounded-lg bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] cursor-pointer"
                  >
                    Salvar Baralho
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Mode, Count, Timer & Difficulty Row */}
          <div className="pt-3 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#a8a49c]">Modo de Partida</div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'learning' as const, label: 'Aprendizado' },
                  { id: 'solo' as const, label: 'Desafio Solo' },
                  { id: 'local' as const, label: 'Duelo 2P' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPickedMode(m.id)}
                    className={`min-h-[42px] px-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                      pickedMode === m.id
                        ? 'bg-[#c89d54] text-[#0e1014] border-[#c89d54] font-semibold'
                        : 'bg-[#0e1014] border-white/10 text-[#c7c3ba] hover:border-white/25'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-[#a8a49c]">Nível Preferencial</div>
              <div className="grid grid-cols-4 gap-1.5">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setPickedDiff(d.id)}
                    className={`min-h-[42px] px-1.5 rounded-xl border text-[11px] font-medium cursor-pointer transition-colors ${
                      pickedDiff === d.id
                        ? 'bg-[#c89d54]/20 border-[#c89d54] text-[#f3f1ec] font-semibold'
                        : 'bg-[#0e1014] border-white/10 text-[#9d9a92] hover:border-white/25'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-[#a8a49c]">Quantidade de Perguntas</div>
              <div className="grid grid-cols-3 gap-1.5">
                {[5, 10, 15].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setPickedCount(cnt)}
                    className={`min-h-[40px] rounded-xl border text-xs font-mono-tabular cursor-pointer ${
                      pickedCount === cnt
                        ? 'bg-[#c89d54]/20 border-[#c89d54] text-[#f3f1ec] font-semibold'
                        : 'bg-[#0e1014] border-white/10 text-[#9d9a92]'
                    }`}
                  >
                    {cnt} perguntas
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-[#a8a49c]">
                Cronômetro por Pergunta
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { val: 0, label: 'Sem tempo' },
                  { val: 20, label: '20 seg' },
                  { val: 30, label: '30 seg' },
                ].map((t) => (
                  <button
                    key={t.val}
                    type="button"
                    disabled={pickedMode === 'learning'}
                    onClick={() => setPickedTime(t.val)}
                    className={`min-h-[40px] rounded-xl border text-xs font-mono-tabular cursor-pointer disabled:opacity-40 ${
                      (pickedMode === 'learning' ? 0 : pickedTime) === t.val
                        ? 'bg-[#c89d54]/20 border-[#c89d54] text-[#f3f1ec] font-semibold'
                        : 'bg-[#0e1014] border-white/10 text-[#9d9a92]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLaunchFromSetup}
            className="w-full min-h-[48px] rounded-xl bg-[#c89d54] text-[#0e1014] text-sm font-semibold hover:bg-[#d8ae66] flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Play className="w-4 h-4" />
            <span>Iniciar Quiz Agora</span>
          </button>
        </div>
      </div>
    );
  }

  // ==================== COMPLETED SUMMARY SCREEN ====================
  if (state.phase === 'completed') {
    const total = state.questions.length;
    const totalCorrect = state.correctP1 + state.correctP2;
    const acc = total > 0 ? Math.round((totalCorrect / total) * 100) : 100;
    const p2Win = state.mode === 'local' && state.scoreP2 > state.scoreP1;
    const isTie = state.mode === 'local' && state.scoreP1 === state.scoreP2;

    return (
      <div className="w-full max-w-2xl mx-auto space-y-4">
        <div className="bg-[#14171d] border border-white/10 rounded-2xl p-6 sm:p-7 space-y-6 shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-medium text-[#c89d54]">{state.themeLabel}</div>
              <h2 className="font-display text-3xl font-semibold text-[#f3f1ec]">
                {state.mode === 'local'
                  ? isTie
                    ? 'Empate no Duelo!'
                    : p2Win
                      ? 'Jogador 2 venceu!'
                      : 'Jogador 1 venceu!'
                  : acc >= 80
                    ? 'Desempenho brilhante!'
                    : acc >= 50
                      ? 'Boa rodada de Quiz!'
                      : 'Rodada concluída — ótimo treino!'}
              </h2>
            </div>
            <Trophy className="w-8 h-8 text-[#e5c482] shrink-0" />
          </div>

          {state.mode === 'local' ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-[#0e1014] border border-white/10">
                <div className="text-xs text-[#9d9a92]">Jogador 1</div>
                <div className="text-2xl font-mono-tabular font-semibold text-[#f3f1ec] mt-1">
                  {state.scoreP1} pts
                </div>
                <div className="text-[11px] text-[#a8a49c] mt-0.5">
                  {state.correctP1} acerto(s)
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#0e1014] border border-white/10">
                <div className="text-xs text-[#9d9a92]">Jogador 2</div>
                <div className="text-2xl font-mono-tabular font-semibold text-[#e5c482] mt-1">
                  {state.scoreP2} pts
                </div>
                <div className="text-[11px] text-[#a8a49c] mt-0.5">
                  {state.correctP2} acerto(s)
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              <div className="p-4 rounded-xl bg-[#0e1014] border border-white/10">
                <div className="text-xs text-[#9d9a92]">Pontuação</div>
                <div className="text-2xl font-mono-tabular font-semibold text-[#e5c482] mt-1">
                  {state.scoreP1}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#0e1014] border border-white/10">
                <div className="text-xs text-[#9d9a92]">Acertos</div>
                <div className="text-2xl font-mono-tabular font-semibold text-[#f3f1ec] mt-1">
                  {totalCorrect}/{total}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#0e1014] border border-white/10">
                <div className="text-xs text-[#9d9a92]">Melhor Seq.</div>
                <div className="text-2xl font-mono-tabular font-semibold text-emerald-300 mt-1">
                  {state.bestStreak}
                </div>
              </div>
            </div>
          )}

          {/* Mini breakdown */}
          {history.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="text-xs font-medium text-[#a8a49c]">
                Resumo das {history.length} perguntas
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                {history.map((h) => (
                  <div
                    key={h.stepNumber}
                    className={`h-8 rounded-lg border text-xs font-mono-tabular font-semibold flex items-center justify-center ${
                      h.isCorrect
                        ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                        : 'bg-rose-950/60 border-rose-500/50 text-rose-200'
                    }`}
                  >
                    #{h.stepNumber}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
            <button
              type="button"
              onClick={onReplaySameTheme}
              className="min-h-[46px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Jogar Novamente</span>
            </button>
            <button
              type="button"
              onClick={onOpenSetup}
              className="min-h-[46px] px-4 rounded-xl bg-[#1d212a] border border-white/12 text-xs font-semibold text-[#f3f1ec] hover:bg-white/10 cursor-pointer"
            >
              Trocar Tema
            </button>
            <button
              type="button"
              onClick={onOpenReviewDrawer}
              className="min-h-[46px] px-4 rounded-xl bg-[#1d212a] border border-white/12 text-xs font-semibold text-[#e5c482] hover:bg-white/10 cursor-pointer"
            >
              Revisar Explicações
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== ACTIVE QUESTION ARENA ====================
  const currentQ = state.questions[state.currentIndex];
  if (!currentQ) {
    return (
      <div className="w-full max-w-2xl mx-auto p-6 bg-[#14171d] border border-white/10 rounded-2xl text-center space-y-3">
        <p className="text-sm text-[#c7c3ba]">Nenhuma pergunta carregada.</p>
        <button
          type="button"
          onClick={onOpenSetup}
          className="min-h-[44px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold cursor-pointer"
        >
          Escolher Tema
        </button>
      </div>
    );
  }

  const totalQ = state.questions.length;
  const progressPct = Math.round(((state.currentIndex + (state.phase === 'feedback' ? 1 : 0)) / totalQ) * 100);
  const lastFeedbackStep = state.phase === 'feedback' ? history[history.length - 1] : null;

  return (
    <div className="w-full max-w-2xl mx-auto space-y-3.5">
      {/* Top Arena Progress & Score Header */}
      <div className="bg-[#14171d] border border-white/10 rounded-2xl px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono-tabular font-semibold text-[#f3f1ec] shrink-0">
              {state.currentIndex + 1}/{totalQ}
            </span>
            <span aria-hidden="true" className="text-[#6f6c66]">
              ·
            </span>
            <span className="text-[#e5c482] font-medium truncate">
              {currentQ.themeLabel}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0 font-mono-tabular">
            {state.timeLimitSec > 0 ? (
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  secondsLeft <= 5 && state.phase === 'answering'
                    ? 'text-rose-400'
                    : 'text-[#d6d2c9]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{secondsLeft}s</span>
              </span>
            ) : (
              <span className="text-[#9d9a92] font-sans">Tempo livre</span>
            )}
            <button
              type="button"
              onClick={onOpenSetup}
              className="text-xs font-sans font-medium text-[#e5c482] hover:underline cursor-pointer"
            >
              Trocar Tema
            </button>
          </div>
        </div>

        <div className="w-full h-1.5 rounded-full bg-[#242833] overflow-hidden">
          <div
            className="h-full bg-[#c89d54] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {state.mode === 'local' && (
          <div className="pt-1 flex items-center justify-between text-xs">
            <span
              className={`inline-flex items-center gap-1.5 font-semibold ${
                state.activePlayer === 1 ? 'text-[#e5c482]' : 'text-[#8f8c84]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>
                Jogador 1: {state.scoreP1} pts
                {state.activePlayer === 1 ? ' (Sua vez)' : ''}
              </span>
            </span>
            <span
              className={`font-semibold ${
                state.activePlayer === 2 ? 'text-[#e5c482]' : 'text-[#8f8c84]'
              }`}
            >
              Jogador 2: {state.scoreP2} pts
              {state.activePlayer === 2 ? ' (Sua vez)' : ''}
            </span>
          </div>
        )}
      </div>

      {/* Main Question Card */}
      <div className="bg-[#14171d] border border-white/10 rounded-2xl p-4 sm:p-6 space-y-5 shadow-2xl">
        <div className="space-y-1.5">
          <div className="text-[11px] text-[#9d9a92]">
            {currentQ.themeLabel} ·{' '}
            {currentQ.difficulty === 'beginner'
              ? 'Iniciante'
              : currentQ.difficulty === 'intermediate'
                ? 'Intermediário'
                : currentQ.difficulty === 'advanced'
                  ? 'Avançado'
                  : 'Mestre'}
          </div>
          <h2
            className="font-display text-2xl sm:text-[27px] font-semibold text-[#f3f1ec] leading-[1.25]"
            style={{ textWrap: 'balance' }}
          >
            {currentQ.prompt}
          </h2>
        </div>

        {/* 4 Option Buttons */}
        <div className="space-y-2.5">
          {currentQ.options.map((opt, idx) => {
            const isEliminated = state.eliminatedOptions.includes(idx);
            const isFeedback = state.phase === 'feedback';
            const isCorrectOpt = idx === currentQ.correctIndex;
            const isChosen = idx === state.lastChosenIndex;

            let cardClasses =
              'bg-[#0e1014] border-white/12 text-[#f3f1ec] hover:border-[#c89d54]/60 hover:bg-[#191d26]';
            if (isEliminated && !isFeedback) {
              cardClasses =
                'bg-[#0e1014]/50 border-white/6 text-[#6b6862] line-through opacity-45 cursor-not-allowed';
            } else if (isFeedback) {
              if (isCorrectOpt) {
                cardClasses =
                  'bg-emerald-950/65 border-emerald-500/75 text-emerald-100';
              } else if (isChosen) {
                cardClasses = 'bg-rose-950/65 border-rose-500/75 text-rose-100';
              } else {
                cardClasses = 'bg-[#0e1014]/70 border-white/8 text-[#8f8c84]';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isFeedback || isEliminated}
                onClick={() => {
                  const spent = Math.max(1, Math.round((Date.now() - questionStartMs) / 1000));
                  onAnswer(idx, spent);
                }}
                className={`w-full min-h-[54px] px-4 py-3 rounded-xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${cardClasses}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg font-mono-tabular text-xs font-semibold flex items-center justify-center shrink-0 ${
                      isFeedback && isCorrectOpt
                        ? 'bg-emerald-500/25 text-emerald-200'
                        : isFeedback && isChosen
                          ? 'bg-rose-500/25 text-rose-200'
                          : 'bg-white/8 text-[#e5c482]'
                    }`}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className="text-sm leading-snug">{opt}</span>
                </div>

                {isFeedback && isCorrectOpt && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="hidden sm:inline">Correta</span>
                  </span>
                )}
                {isFeedback && !isCorrectOpt && isChosen && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300 shrink-0">
                    <XCircle className="w-4 h-4" />
                    <span className="hidden sm:inline">Sua escolha</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Hint (while answering) or Feedback & Explanation (after answering) */}
        {state.phase === 'answering' ? (
          <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onUseHint}
              disabled={state.hintRevealed}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#1d212a] border border-white/12 text-xs font-medium text-[#e5c482] hover:bg-white/10 disabled:opacity-55 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
              <span>
                {state.hintRevealed ? 'Dica 50/50 aplicada' : 'Usar Dica (50/50 + Pista)'}
              </span>
            </button>
            <span className="text-[11px] text-[#8f8c84]">
              Atalho: teclas A–D ou 1–4
            </span>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-[#0e1014] border border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold">
                {lastFeedbackStep?.isCorrect ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-300">
                      Resposta correta! +{lastFeedbackStep.pointsEarned} pts
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-rose-400" />
                    <span className="text-rose-300">
                      {state.lastChosenIndex === null
                        ? 'Tempo esgotado!'
                        : 'Resposta incorreta'}
                    </span>
                  </>
                )}
              </div>
              {state.streak >= 2 && state.mode !== 'local' && (
                <span className="inline-flex items-center gap-1 text-xs font-mono-tabular text-[#e5c482]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{state.streak} seguidas</span>
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-[#d6d2c9] leading-relaxed">
              {currentQ.explanation}
            </p>

            <button
              type="button"
              onClick={onNextQuestion}
              className="w-full min-h-[46px] rounded-xl bg-[#c89d54] text-[#0e1014] text-sm font-semibold hover:bg-[#d8ae66] flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span>
                {state.currentIndex + 1 >= totalQ
                  ? 'Ver Resultado Final'
                  : 'Próxima Pergunta'}
              </span>
            </button>
          </div>
        )}

        {state.phase === 'answering' && state.hintRevealed && (
          <div className="p-3.5 rounded-xl bg-[#0e1014] border border-[#c89d54]/35 text-xs text-[#e5c482] leading-relaxed">
            <strong>Pista:</strong> {currentQ.hint}
          </div>
        )}
      </div>
    </div>
  );
};
