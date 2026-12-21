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
import {
  SUDOKU_DIFFICULTIES,
  SUDOKU_LESSONS,
  type SudokuAnalyzedMove,
  type SudokuDifficulty,
  type SudokuGameRecord,
  type SudokuMode,
} from '../types/sudoku';
import { formatSudokuTime, getDifficultyMeta } from '../services/sudokuEngine';

interface SudokuDrawerProps {
  open: boolean;
  activeSubTab: 'new' | 'lessons' | 'history' | 'study';
  onChangeSubTab: (tab: 'new' | 'lessons' | 'history' | 'study') => void;
  onClose: () => void;
  user: User | null;
  onSignIn: () => void;
  currentDifficulty: SudokuDifficulty;
  currentMode: SudokuMode;
  onStartSudoku: (params: { difficulty: SudokuDifficulty; mode: SudokuMode }) => void;
  cloudGames: SudokuGameRecord[];
  onResumeCloudGame: (game: SudokuGameRecord) => void;
  onStudyCloudGame: (game: SudokuGameRecord) => void;
  onDeleteCloudGame: (gameId: string) => void;
  currentHistory: SudokuAnalyzedMove[];
  accuracy: number;
  isStudying: boolean;
  studyIndex: number;
  onStudyJump: (index: number) => void;
  onContinueFromStudy: () => void;
}

function formatDatePt(ms?: number): string {
  if (!ms) return 'Agora';
  return new Date(ms).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const SudokuDrawer: React.FC<SudokuDrawerProps> = ({
  open,
  activeSubTab,
  onChangeSubTab,
  onClose,
  user,
  onSignIn,
  currentDifficulty,
  currentMode,
  onStartSudoku,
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
  const [pickedDiff, setPickedDiff] = useState<SudokuDifficulty>(currentDifficulty);
  const [pickedMode, setPickedMode] = useState<SudokuMode>(currentMode);
  const [lessonIdx, setLessonIdx] = useState(0);
  const [lessonChoice, setLessonChoice] = useState<number | null>(null);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'active' | 'completed'>('all');

  if (!open) return null;

  const lesson = SUDOKU_LESSONS[lessonIdx] || SUDOKU_LESSONS[0];
  const filteredGames = cloudGames.filter((g) => {
    if (historyFilter === 'all') return true;
    return g.status === historyFilter;
  });

  return (
    <div className="fixed inset-0 z-50 flex justify-end items-end sm:items-stretch">
      <div
        className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full sm:max-w-md max-h-[90dvh] sm:max-h-none sm:h-full bg-[#12151b] border-t sm:border-t-0 sm:border-l border-white/12 rounded-t-3xl sm:rounded-none shadow-2xl flex flex-col overflow-hidden">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#f3f1ec]">Sudoku</h2>
            <p className="text-xs text-[#9d9a92]">Níveis de Amador até Profissional</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel do Sudoku"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/5 hover:bg-white/12 flex items-center justify-center text-[#c7c3ba] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="px-4 py-2.5 border-b border-white/8 grid grid-cols-4 gap-1 shrink-0 bg-[#0f1217]">
          {(
            [
              { id: 'new', label: 'Novo', icon: SlidersHorizontal },
              { id: 'lessons', label: 'Passos', icon: GraduationCap },
              { id: 'history', label: 'Histórico', icon: History },
              { id: 'study', label: 'Revisão', icon: BookOpen },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onChangeSubTab(id)}
              className={`min-h-[40px] rounded-lg text-xs font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                activeSubTab === id
                  ? 'bg-[#c89d54] text-[#0e1014] font-semibold'
                  : 'text-[#a8a49c] hover:text-[#f3f1ec] hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {activeSubTab === 'new' && (
            <div className="space-y-5">
              {/* Mode selection */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#f3f1ec]">Modo de Jogo</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPickedMode('learning')}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      pickedMode === 'learning'
                        ? 'bg-[#c89d54]/15 border-[#c89d54] text-[#f3f1ec]'
                        : 'bg-[#171b23] border-white/10 text-[#c7c3ba] hover:bg-white/5'
                    }`}
                  >
                    <div className="text-xs font-semibold">Aprendizado</div>
                    <div className="text-[11px] text-[#9d9a92] mt-0.5 leading-snug">
                      Erros livres, alertas ao vivo e dicas guiadas
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickedMode('solo')}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      pickedMode === 'solo'
                        ? 'bg-[#c89d54]/15 border-[#c89d54] text-[#f3f1ec]'
                        : 'bg-[#171b23] border-white/10 text-[#c7c3ba] hover:bg-white/5'
                    }`}
                  >
                    <div className="text-xs font-semibold">Desafio Solo</div>
                    <div className="text-[11px] text-[#9d9a92] mt-0.5 leading-snug">
                      Máximo de 3 erros, estilo competição
                    </div>
                  </button>
                </div>
              </div>

              {/* 6 Difficulty Levels (Amador -> Profissional) */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#f3f1ec]">
                  Escolha o Nível (Amador até Profissional)
                </div>
                <div className="space-y-2">
                  {SUDOKU_DIFFICULTIES.map((lvl) => {
                    const selected = pickedDiff === lvl.id;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => setPickedDiff(lvl.id)}
                        className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#c89d54]/15 border-[#c89d54]'
                            : 'bg-[#171b23] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#f3f1ec]">{lvl.label}</div>
                          <div className="text-[11px] text-[#9d9a92] mt-0.5">{lvl.description}</div>
                        </div>
                        <span className="shrink-0 text-xs font-mono-tabular text-[#e5c482]">
                          {lvl.clues} pistas
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onStartSudoku({ difficulty: pickedDiff, mode: pickedMode });
                  onClose();
                }}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-sm font-semibold hover:bg-[#d8ae66] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Iniciar {getDifficultyMeta(pickedDiff).label}</span>
              </button>
            </div>
          )}

          {activeSubTab === 'lessons' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#9d9a92]">
                <span>
                  Passo {lesson.stepNumber} de {SUDOKU_LESSONS.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setLessonIdx((i) => Math.max(0, i - 1));
                      setLessonChoice(null);
                    }}
                    disabled={lessonIdx === 0}
                    aria-label="Lição anterior"
                    className="min-h-[34px] min-w-[34px] rounded-lg bg-[#1a1e26] border border-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLessonIdx((i) => Math.min(SUDOKU_LESSONS.length - 1, i + 1));
                      setLessonChoice(null);
                    }}
                    disabled={lessonIdx === SUDOKU_LESSONS.length - 1}
                    aria-label="Próxima lição"
                    className="min-h-[34px] min-w-[34px] rounded-lg bg-[#1a1e26] border border-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-display text-2xl font-semibold text-[#f3f1ec]">
                  {lesson.title}
                </h3>
                <div className="text-xs font-medium text-[#e5c482]">{lesson.subtitle}</div>
                <p className="text-xs sm:text-[13px] text-[#c7c3ba] leading-relaxed pt-1">
                  {lesson.summary}
                </p>
              </div>

              <ul className="space-y-2 text-xs text-[#d6d2c9] leading-relaxed">
                {lesson.bullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#c89d54] font-mono-tabular shrink-0">0{i + 1}.</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-3 border-t border-white/10 space-y-2.5">
                <div className="text-xs font-semibold text-[#f3f1ec]">
                  Verificação rápida: {lesson.quizQuestion}
                </div>
                <div className="space-y-2">
                  {lesson.quizOptions.map((opt, idx) => {
                    const picked = lessonChoice === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setLessonChoice(idx)}
                        className={`w-full p-3 rounded-xl border text-left text-xs leading-relaxed transition-colors cursor-pointer ${
                          picked
                            ? opt.correct
                              ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-100'
                              : 'bg-rose-950/60 border-rose-500/60 text-rose-100'
                            : 'bg-[#171b23] border-white/10 text-[#d6d2c9] hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {picked && opt.correct && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          )}
                          {picked && !opt.correct && (
                            <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          )}
                          <span>{opt.label}</span>
                        </div>
                        {picked && (
                          <div className="mt-1.5 text-[11px] opacity-90">{opt.feedback}</div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onStartSudoku({ difficulty: 'amateur', mode: 'learning' });
                  onClose();
                }}
                className="w-full min-h-[44px] rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] cursor-pointer"
              >
                Praticar no Nível Amador (Aprendizado)
              </button>
            </div>
          )}

          {activeSubTab === 'history' && (
            <div className="space-y-4">
              {!user ? (
                <div className="p-4 rounded-2xl bg-[#171b23] border border-white/10 space-y-3 text-center">
                  <p className="text-xs text-[#c7c3ba] leading-relaxed">
                    Entre com Google para salvar automaticamente seus tabuleiros de Sudoku na nuvem e
                    retomar de qualquer dispositivo.
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="min-h-[42px] px-5 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] cursor-pointer"
                  >
                    Entrar com Google
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#171b23]">
                    {(
                      [
                        { id: 'all', label: 'Todos' },
                        { id: 'active', label: 'Em aberto' },
                        { id: 'completed', label: 'Concluídos' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setHistoryFilter(f.id)}
                        className={`min-h-[36px] rounded-lg text-xs font-medium cursor-pointer ${
                          historyFilter === f.id
                            ? 'bg-[#c89d54] text-[#0e1014] font-semibold'
                            : 'text-[#a8a49c] hover:text-[#f3f1ec]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {filteredGames.length === 0 ? (
                    <p className="py-10 text-center text-xs text-[#8f8c84]">
                      Nenhum Sudoku salvo neste filtro ainda.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredGames.map((g) => (
                        <div
                          key={g.id}
                          className="p-3.5 rounded-xl bg-[#171b23] border border-white/10 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#f3f1ec]">
                                {getDifficultyMeta(g.difficulty).label} ·{' '}
                                {g.mode === 'learning' ? 'Aprendizado' : 'Solo'}
                              </div>
                              <div className="text-[11px] text-[#9d9a92] mt-0.5 font-mono-tabular">
                                {formatDatePt(g.updatedAtMs)} · {formatSudokuTime(g.elapsedSec)} ·{' '}
                                {g.filledCount}/81 · {g.accuracy}%
                              </div>
                              {g.resultReason && (
                                <div className="text-[11px] text-[#e5c482] mt-0.5">
                                  {g.resultReason}
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => onDeleteCloudGame(g.id)}
                              aria-label="Excluir partida"
                              className="p-1.5 text-[#8f8c84] hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            {g.status === 'active' && (
                              <button
                                type="button"
                                onClick={() => {
                                  onResumeCloudGame(g);
                                  onClose();
                                }}
                                className="min-h-[38px] rounded-lg bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] cursor-pointer"
                              >
                                Retomar
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                onStudyCloudGame(g);
                                onClose();
                              }}
                              className={`min-h-[38px] rounded-lg bg-white/8 hover:bg-white/14 text-xs font-medium text-[#f3f1ec] cursor-pointer ${
                                g.status !== 'active' ? 'col-span-2' : ''
                              }`}
                            >
                              Revisar Jogadas
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeSubTab === 'study' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#171b23] border border-white/10 flex items-center justify-between">
                <div>
                  <div className="text-xs text-[#9d9a92]">Precisão Lógica</div>
                  <div className="text-2xl font-mono-tabular font-semibold text-[#f3f1ec]">
                    {accuracy}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onContinueFromStudy();
                    onClose();
                  }}
                  className="min-h-[40px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] cursor-pointer"
                >
                  Novo Jogo
                </button>
              </div>

              {currentHistory.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#8f8c84]">
                  Nenhuma jogada registrada ainda. Preencha células no tabuleiro para ver a análise.
                </p>
              ) : (
                <div className="divide-y divide-white/8">
                  {currentHistory.map((m, idx) => {
                    const active = isStudying && studyIndex === idx;
                    return (
                      <button
                        key={`${m.stepNumber}_${idx}`}
                        type="button"
                        onClick={() => {
                          onStudyJump(idx);
                          onClose();
                        }}
                        className={`w-full text-left py-2.5 px-2 rounded-lg transition-colors cursor-pointer ${
                          active ? 'bg-[#c89d54]/15' : 'hover:bg-white/5'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono-tabular font-semibold text-[#f3f1ec]">
                            #{m.stepNumber} · L{m.row}C{m.col} → {m.newValue}
                          </span>
                          <span
                            className={`text-[11px] font-medium ${
                              m.isCorrect
                                ? m.usedHint
                                  ? 'text-amber-300'
                                  : 'text-emerald-300'
                                : 'text-rose-400'
                            }`}
                          >
                            {m.isCorrect ? (m.usedHint ? 'Dica' : 'Correto') : 'Erro'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#a8a49c] mt-0.5 truncate">
                          {m.technique} · {formatSudokuTime(m.elapsedSec)}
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
