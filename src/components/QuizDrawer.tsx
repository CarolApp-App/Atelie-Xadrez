import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  History,
  Play,
  SlidersHorizontal,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { DifficultyLevel } from '../types/chess';
import {
  QUIZ_LESSONS,
  type QuizAnalyzedStep,
  type QuizGameRecord,
  type QuizMode,
  type QuizThemeId,
} from '../types/quiz';
import { QUIZ_THEMES } from '../services/quizEngine';

interface QuizDrawerProps {
  open: boolean;
  activeSubTab: 'new' | 'lessons' | 'history' | 'study';
  onChangeSubTab: (tab: 'new' | 'lessons' | 'history' | 'study') => void;
  onClose: () => void;
  user: User | null;
  onSignIn: () => void;
  onStartQuiz: (params: {
    selectedThemes: QuizThemeId[];
    customTopicQuery: string;
    mode: QuizMode;
    difficulty: DifficultyLevel;
    questionCount: number;
    timeLimitSec: number;
  }) => void;
  onOpenThemeSetup: () => void;
  cloudGames: QuizGameRecord[];
  onResumeCloudGame: (game: QuizGameRecord) => void;
  onStudyCloudGame: (game: QuizGameRecord) => void;
  onDeleteCloudGame: (gameId: string) => void;
  currentHistory: QuizAnalyzedStep[];
  accuracy: number;
  isStudying: boolean;
  studyIndex: number;
  onStudyJump: (index: number) => void;
  onContinueFromStudy: () => void;
}

const DIFFICULTIES: Array<{ id: DifficultyLevel; label: string; desc: string }> = [
  { id: 'beginner', label: 'Iniciante', desc: 'Conceitos base' },
  { id: 'intermediate', label: 'Intermediário', desc: 'Desafio equilibrado' },
  { id: 'advanced', label: 'Avançado', desc: 'Detalhes profundos' },
  { id: 'master', label: 'Mestre', desc: 'Nível especialista' },
];

function formatDatePt(ms?: number): string {
  if (!ms) return 'Agora';
  return new Date(ms).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const QuizDrawer: React.FC<QuizDrawerProps> = ({
  open,
  activeSubTab,
  onChangeSubTab,
  onClose,
  user,
  onSignIn,
  onStartQuiz,
  onOpenThemeSetup,
  cloudGames,
  onResumeCloudGame,
  onStudyCloudGame,
  onDeleteCloudGame,
  currentHistory,
  accuracy,
  isStudying,
  studyIndex,
  onStudyJump,
  onContinueFromStudy,
}) => {
  const [selectedMode, setSelectedMode] = useState<QuizMode>('learning');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('intermediate');
  const [selectedTheme, setSelectedTheme] = useState<QuizThemeId>('aleatorio');
  const [customTopic, setCustomTopic] = useState('');
  const [questionCount, setQuestionCount] = useState(10);
  const [timeLimitSec, setTimeLimitSec] = useState(30);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'active' | 'completed'>('all');

  const [lessonIdx, setLessonIdx] = useState(0);
  const [selectedLessonOption, setSelectedLessonOption] = useState<Record<string, number>>({});

  if (!open) return null;

  const lesson = QUIZ_LESSONS[lessonIdx];
  const chosenOptionIdx = selectedLessonOption[lesson.id];

  const filteredGames = cloudGames.filter((g) => {
    if (historyFilter === 'all') return true;
    return g.status === historyFilter;
  });

  const handleQuickStart = () => {
    onStartQuiz({
      selectedThemes: [selectedTheme],
      customTopicQuery: customTopic.trim(),
      mode: selectedMode,
      difficulty,
      questionCount,
      timeLimitSec: selectedMode === 'learning' ? 0 : timeLimitSec,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="w-full max-w-md h-full bg-[#12151b] border-l border-white/10 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 pt-4 pb-3 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#f3f1ec]">
            Salão de Quiz
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel do Quiz"
            className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-white/10 flex items-center justify-center text-[#a8a49c] hover:text-[#f3f1ec] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 flex items-center gap-4 border-b border-white/10 text-xs font-medium overflow-x-auto">
          <button
            type="button"
            onClick={() => onChangeSubTab('new')}
            className={`pb-2.5 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeSubTab === 'new'
                ? 'border-[#c89d54] text-[#f3f1ec]'
                : 'border-transparent text-[#8f8c84] hover:text-[#f3f1ec]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Novo Quiz</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab('lessons')}
            className={`pb-2.5 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeSubTab === 'lessons'
                ? 'border-[#c89d54] text-[#f3f1ec]'
                : 'border-transparent text-[#8f8c84] hover:text-[#f3f1ec]'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Passos</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab('history')}
            className={`pb-2.5 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeSubTab === 'history'
                ? 'border-[#c89d54] text-[#f3f1ec]'
                : 'border-transparent text-[#8f8c84] hover:text-[#f3f1ec]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Histórico</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab('study')}
            className={`pb-2.5 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeSubTab === 'study'
                ? 'border-[#c89d54] text-[#f3f1ec]'
                : 'border-transparent text-[#8f8c84] hover:text-[#f3f1ec]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Revisão</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {activeSubTab === 'new' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#181b22] border border-[#c89d54]/30 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#f3f1ec]">
                    Seletor Completo & Criador de Temas
                  </div>
                  <div className="text-[11px] text-[#9d9a92]">
                    Combine vários assuntos ou crie seu próprio baralho
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onOpenThemeSetup();
                    onClose();
                  }}
                  className="min-h-[38px] px-3 rounded-lg bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Abrir Seletor
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#a8a49c]" htmlFor="drawer-topic-input">
                  Ou digite um assunto específico
                </label>
                <input
                  id="drawer-topic-input"
                  type="text"
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  placeholder="Ex.: Aviação, Ballet, Capitais, Beatles..."
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#181b22] border border-white/12 text-xs text-[#f3f1ec] placeholder:text-[#6f6c66] focus:outline-none focus:border-[#c89d54]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-medium text-[#a8a49c]">Tema Rápido</div>
                <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
                  {QUIZ_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSelectedTheme(t.id);
                        setCustomTopic('');
                      }}
                      className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                        selectedTheme === t.id && !customTopic.trim()
                          ? 'bg-[#c89d54]/20 border-[#c89d54] text-[#f3f1ec] font-semibold'
                          : 'bg-[#181b22] border-white/8 text-[#c7c3ba] hover:border-white/25'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-medium text-[#a8a49c]">Modo de Jogo</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'learning' as const, label: 'Aprendizado' },
                    { id: 'solo' as const, label: 'Solo' },
                    { id: 'local' as const, label: 'Duelo 2P' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMode(m.id)}
                      className={`min-h-[40px] rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                        selectedMode === m.id
                          ? 'bg-[#c89d54] text-[#0e1014] border-[#c89d54] font-semibold'
                          : 'bg-[#181b22] border-white/10 text-[#c7c3ba] hover:border-white/25'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-[#a8a49c]">Perguntas</div>
                  <div className="grid grid-cols-3 gap-1">
                    {[5, 10, 15].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setQuestionCount(cnt)}
                        className={`min-h-[38px] rounded-lg border text-xs font-mono-tabular cursor-pointer ${
                          questionCount === cnt
                            ? 'bg-[#c89d54]/20 border-[#c89d54] text-[#f3f1ec] font-semibold'
                            : 'bg-[#181b22] border-white/10 text-[#a8a49c]'
                        }`}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-[#a8a49c]">Tempo</div>
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { val: 0, label: 'Livre' },
                      { val: 20, label: '20s' },
                      { val: 30, label: '30s' },
                    ].map((t) => (
                      <button
                        key={t.val}
                        type="button"
                        disabled={selectedMode === 'learning'}
                        onClick={() => setTimeLimitSec(t.val)}
                        className={`min-h-[38px] rounded-lg border text-xs font-mono-tabular cursor-pointer disabled:opacity-40 ${
                          (selectedMode === 'learning' ? 0 : timeLimitSec) === t.val
                            ? 'bg-[#c89d54]/20 border-[#c89d54] text-[#f3f1ec] font-semibold'
                            : 'bg-[#181b22] border-white/10 text-[#a8a49c]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-medium text-[#a8a49c]">Nível</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {DIFFICULTIES.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDifficulty(d.id)}
                      className={`text-left px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                        difficulty === d.id
                          ? 'bg-[#c89d54]/15 border-[#c89d54] text-[#f3f1ec]'
                          : 'bg-[#181b22] border-white/10 text-[#a8a49c]'
                      }`}
                    >
                      <div className="font-semibold">{d.label}</div>
                      <div className="text-[10px] opacity-80">{d.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleQuickStart}
                className="w-full min-h-[46px] rounded-xl bg-[#c89d54] text-[#0e1014] text-sm font-semibold hover:bg-[#d8ae66] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Iniciar Rodada</span>
              </button>
            </div>
          )}

          {activeSubTab === 'lessons' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#a8a49c]">
                <span>
                  Passo{' '}
                  <strong className="font-mono-tabular text-[#f3f1ec]">
                    {lesson.stepNumber}
                  </strong>{' '}
                  de {QUIZ_LESSONS.length}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={lessonIdx <= 0}
                    onClick={() => setLessonIdx((i) => Math.max(0, i - 1))}
                    className="min-h-[36px] min-w-[36px] rounded-lg bg-[#181b22] border border-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                    aria-label="Passo anterior"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={lessonIdx >= QUIZ_LESSONS.length - 1}
                    onClick={() =>
                      setLessonIdx((i) => Math.min(QUIZ_LESSONS.length - 1, i + 1))
                    }
                    className="min-h-[36px] min-w-[36px] rounded-lg bg-[#181b22] border border-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                    aria-label="Próximo passo"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#181b22] border border-white/10 space-y-3">
                <div>
                  <div className="text-[11px] font-medium text-[#e5c482]">
                    {lesson.subtitle}
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#f3f1ec] mt-0.5">
                    {lesson.title}
                  </h3>
                </div>
                <p className="text-xs text-[#c7c3ba] leading-relaxed">{lesson.summary}</p>
                <ul className="space-y-1.5 text-xs text-[#d6d2c9] list-disc list-inside">
                  {lesson.bullets.map((b, i) => (
                    <li key={i} className="leading-relaxed">
                      {b}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-2xl bg-[#181b22] border border-white/10 space-y-2.5">
                <div className="text-xs font-semibold text-[#e5c482]">
                  Checagem Rápida
                </div>
                <p className="text-xs text-[#f3f1ec] leading-relaxed">
                  {lesson.quizQuestion}
                </p>
                <div className="space-y-2">
                  {lesson.quizOptions.map((opt, idx) => {
                    const isPicked = chosenOptionIdx === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setSelectedLessonOption((prev) => ({
                            ...prev,
                            [lesson.id]: idx,
                          }))
                        }
                        className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                          isPicked
                            ? opt.correct
                              ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-200'
                              : 'bg-rose-950/60 border-rose-500/60 text-rose-200'
                            : 'bg-[#12151b] border-white/10 text-[#d6d2c9] hover:border-white/25'
                        }`}
                      >
                        <div className="font-medium">{opt.label}</div>
                        {isPicked && (
                          <div className="mt-1 text-[11px] opacity-90">{opt.feedback}</div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeSubTab === 'history' && (
            <div className="space-y-4">
              {!user && (
                <div className="p-3.5 rounded-xl bg-[#181b22] border border-[#c89d54]/35 flex items-center justify-between gap-3">
                  <p className="text-xs text-[#c7c3ba]">
                    Entre com Google para sincronizar seus Quizzes entre dispositivos.
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="min-h-[38px] px-3 rounded-lg bg-[#c89d54] text-[#0e1014] text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Entrar
                  </button>
                </div>
              )}

              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#181b22] border border-white/10">
                {[
                  { id: 'all' as const, label: 'Todas' },
                  { id: 'active' as const, label: 'Em curso' },
                  { id: 'completed' as const, label: 'Concluídas' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setHistoryFilter(f.id)}
                    className={`min-h-[34px] rounded-lg text-xs font-medium cursor-pointer ${
                      historyFilter === f.id
                        ? 'bg-[#c89d54] text-[#0e1014] font-semibold'
                        : 'text-[#9d9a92] hover:text-[#f3f1ec]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {filteredGames.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#8f8c84]">
                  Nenhum Quiz salvo neste filtro ainda.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {filteredGames.map((g) => (
                    <div
                      key={g.id}
                      className="p-3.5 rounded-xl bg-[#181b22] border border-white/10 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f3f1ec] truncate">
                            {g.themeLabel}
                          </div>
                          <div className="text-[11px] text-[#9d9a92] mt-0.5 font-mono-tabular">
                            {g.score} pts · {g.correctCount}/{g.totalQuestions} ({g.accuracy}%) ·{' '}
                            {formatDatePt(g.updatedAtMs)}
                          </div>
                        </div>
                        <span className="text-[11px] text-[#e5c482] shrink-0">
                          {g.status === 'active' ? 'Em aberto' : 'Finalizado'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {g.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => {
                              onResumeCloudGame(g);
                              onClose();
                            }}
                            className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] cursor-pointer"
                          >
                            Continuar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onStudyCloudGame(g)}
                          className="flex-1 min-h-[38px] px-3 rounded-lg bg-white/8 text-[#f3f1ec] text-xs font-medium hover:bg-white/15 cursor-pointer"
                        >
                          Revisar
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCloudGame(g.id)}
                          aria-label="Excluir partida de Quiz"
                          className="min-h-[38px] min-w-[38px] rounded-lg bg-white/5 hover:bg-rose-950/60 text-[#9d9a92] hover:text-rose-300 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeSubTab === 'study' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#181b22] border border-white/10 flex items-center justify-between">
                <div>
                  <div className="text-xs text-[#9d9a92]">Precisão da Sessão</div>
                  <div className="text-xl font-mono-tabular font-semibold text-[#f3f1ec]">
                    {accuracy}%
                  </div>
                </div>
                {isStudying && (
                  <button
                    type="button"
                    onClick={onContinueFromStudy}
                    className="min-h-[38px] px-3 rounded-lg bg-[#c89d54] text-[#0e1014] text-xs font-semibold cursor-pointer"
                  >
                    Jogar Tema Novamente
                  </button>
                )}
              </div>

              {currentHistory.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#8f8c84]">
                  Responda às perguntas da rodada para revisar cada explicação aqui.
                </p>
              ) : (
                <div className="space-y-2">
                  {currentHistory.map((step, idx) => {
                    const isFocused = isStudying && studyIndex === idx;
                    return (
                      <button
                        key={step.stepNumber}
                        type="button"
                        onClick={() => onStudyJump(idx)}
                        className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                          isFocused
                            ? 'bg-[#c89d54]/15 border-[#c89d54]'
                            : 'bg-[#181b22] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#f3f1ec]">
                            {step.isCorrect ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                            )}
                            <span>
                              #{step.stepNumber} · {step.themeLabel}
                            </span>
                          </span>
                          <span className="font-mono-tabular text-[11px] text-[#e5c482]">
                            +{step.pointsEarned} pts
                          </span>
                        </div>
                        <div className="text-xs text-[#d6d2c9] line-clamp-2">
                          {step.prompt}
                        </div>
                        <div className="text-[11px] text-emerald-300">
                          Correta: {step.options[step.correctIndex]}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
