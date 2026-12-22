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
  ASSOCIATIONS_DIFFICULTIES,
  ASSOCIATIONS_LESSONS,
  ASSOCIATIONS_PACKS,
  type AssociationsAnalyzedMove,
  type AssociationsDifficulty,
  type AssociationsGameRecord,
  type AssociationsMode,
  type AssociationsPackId,
} from '../types/associations';
import {
  formatAssociationsTime,
  getAssociationsDifficultyMeta,
} from '../services/associationsEngine';

interface AssociationsDrawerProps {
  open: boolean;
  activeSubTab: 'new' | 'lessons' | 'history' | 'study';
  onChangeSubTab: (tab: 'new' | 'lessons' | 'history' | 'study') => void;
  onClose: () => void;
  user: User | null;
  onSignIn: () => void;
  currentDifficulty: AssociationsDifficulty;
  currentMode: AssociationsMode;
  currentPackId: AssociationsPackId;
  onStartAssociations: (params: {
    difficulty: AssociationsDifficulty;
    mode: AssociationsMode;
    packId: AssociationsPackId;
  }) => void;
  cloudGames: AssociationsGameRecord[];
  onResumeCloudGame: (game: AssociationsGameRecord) => void;
  onStudyCloudGame: (game: AssociationsGameRecord) => void;
  onDeleteCloudGame: (gameId: string) => void;
  currentHistory: AssociationsAnalyzedMove[];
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

export const AssociationsDrawer: React.FC<AssociationsDrawerProps> = ({
  open,
  activeSubTab,
  onChangeSubTab,
  onClose,
  user,
  onSignIn,
  currentDifficulty,
  currentMode,
  currentPackId,
  onStartAssociations,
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
  const [pickedDiff, setPickedDiff] =
    useState<AssociationsDifficulty>(currentDifficulty);
  const [pickedMode, setPickedMode] = useState<AssociationsMode>(currentMode);
  const [pickedPack, setPickedPack] = useState<AssociationsPackId>(currentPackId);
  const [lessonIdx, setLessonIdx] = useState(0);
  const [lessonChoice, setLessonChoice] = useState<number | null>(null);
  const [historyFilter, setHistoryFilter] = useState<
    'all' | 'active' | 'completed'
  >('all');

  if (!open) return null;

  const lesson = ASSOCIATIONS_LESSONS[lessonIdx] || ASSOCIATIONS_LESSONS[0];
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

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu de Associações Solitário"
        className="relative w-full sm:max-w-md max-h-[88dvh] sm:max-h-none bg-[#12151b] border-t sm:border-t-0 sm:border-l border-white/12 rounded-t-2xl sm:rounded-none flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#f3f1ec]">
              Associações Solitário
            </h2>
            <p className="text-[11px] text-[#9d9a92]">
              Escolha tema, nível ou revise suas jogadas
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel"
            className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-white/10 flex items-center justify-center text-[#c7c3ba] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-tab Segmented Bar */}
        <div className="shrink-0 px-4 pt-3 pb-2 border-b border-white/8">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#181c24]">
            {[
              { id: 'new' as const, label: 'Novo', Icon: SlidersHorizontal },
              { id: 'lessons' as const, label: 'Passos', Icon: GraduationCap },
              { id: 'history' as const, label: 'Histórico', Icon: History },
              { id: 'study' as const, label: 'Revisão', Icon: BookOpen },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onChangeSubTab(id)}
                className={`min-h-[38px] rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  activeSubTab === id
                    ? 'bg-[#c89d54] text-[#0e1014] font-semibold'
                    : 'text-[#a8a49c] hover:text-[#f3f1ec]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {activeSubTab === 'new' && (
            <div className="space-y-5">
              {/* Mode Selector */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#f3f1ec]">Modo de jogo</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPickedMode('learning')}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                      pickedMode === 'learning'
                        ? 'border-[#c89d54] bg-[#c89d54]/12'
                        : 'border-white/10 bg-[#181c24] hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#f3f1ec]">Aprendizado</div>
                    <div className="text-[11px] text-[#a8a49c] mt-0.5">
                      Movimentos livres e dicas com pistas
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickedMode('solo')}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                      pickedMode === 'solo'
                        ? 'border-[#c89d54] bg-[#c89d54]/12'
                        : 'border-white/10 bg-[#181c24] hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#f3f1ec]">Desafio Solo</div>
                    <div className="text-[11px] text-[#a8a49c] mt-0.5">
                      Limite de movimentos por nível
                    </div>
                  </button>
                </div>
              </div>

              {/* Theme Pack Selector */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#f3f1ec]">Pacote de temas</div>
                <div className="space-y-1.5">
                  {ASSOCIATIONS_PACKS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPickedPack(p.id)}
                      className={`w-full p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        pickedPack === p.id
                          ? 'border-[#c89d54] bg-[#c89d54]/12'
                          : 'border-white/10 bg-[#181c24] hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-semibold text-[#f3f1ec]">{p.label}</div>
                      <div className="text-[11px] text-[#9d9a92] mt-0.5">{p.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty Selector */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#f3f1ec]">
                  Dificuldade (Amador a Profissional)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {ASSOCIATIONS_DIFFICULTIES.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setPickedDiff(d.id)}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        pickedDiff === d.id
                          ? 'border-[#c89d54] bg-[#c89d54]/12'
                          : 'border-white/10 bg-[#181c24] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-[#f3f1ec]">{d.label}</span>
                        <span className="text-[10px] font-mono-tabular text-[#e5c482]">
                          {d.categoriesCount} cat.
                        </span>
                      </div>
                      <div className="text-[10px] text-[#9d9a92] mt-0.5 leading-snug">
                        {d.description}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onStartAssociations({
                    difficulty: pickedDiff,
                    mode: pickedMode,
                    packId: pickedPack,
                  });
                }}
                className="w-full min-h-[48px] rounded-xl bg-[#c89d54] text-[#0e1014] text-sm font-semibold hover:bg-[#d8ae66] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Começar partida</span>
              </button>
            </div>
          )}

          {activeSubTab === 'lessons' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#a8a49c]">
                <span>
                  Passo {lesson.step} de {ASSOCIATIONS_LESSONS.length}
                </span>
                <span>{lesson.concept}</span>
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-lg font-semibold text-[#f3f1ec]">
                  {lesson.title}
                </h3>
                <p className="text-xs text-[#c7c3ba] leading-relaxed">
                  {lesson.description}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-[#181c24] border border-white/10 space-y-2">
                <div className="text-[11px] font-medium text-[#e5c482]">Exemplo visual</div>
                <div className="flex flex-wrap gap-1.5 text-xs text-[#f3f1ec]">
                  {lesson.exampleCards.map((item, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0e1014] border border-white/12 font-medium"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#f3f1ec]">
                  {lesson.question}
                </div>
                <div className="space-y-1.5">
                  {lesson.options.map((opt, idx) => {
                    const chosen = lessonChoice === idx;
                    const isRight = idx === lesson.correctIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setLessonChoice(idx)}
                        className={`w-full p-3 rounded-xl border text-left text-xs transition-colors cursor-pointer ${
                          lessonChoice === null
                            ? 'border-white/10 bg-[#181c24] text-[#f3f1ec] hover:border-white/25'
                            : isRight
                              ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200'
                              : chosen
                                ? 'border-rose-400/70 bg-rose-500/15 text-rose-200'
                                : 'border-white/8 bg-[#181c24]/60 text-[#9d9a92]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {lessonChoice !== null && (
                  <p className="text-xs text-[#d6d2c9] leading-relaxed pt-1">
                    {lesson.explanation}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  disabled={lessonIdx === 0}
                  onClick={() => {
                    setLessonIdx((i) => Math.max(0, i - 1));
                    setLessonChoice(null);
                  }}
                  className="min-h-[40px] px-3 rounded-lg bg-[#181c24] border border-white/10 text-xs text-[#f3f1ec] disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Anterior</span>
                </button>
                <button
                  type="button"
                  disabled={lessonIdx >= ASSOCIATIONS_LESSONS.length - 1}
                  onClick={() => {
                    setLessonIdx((i) =>
                      Math.min(ASSOCIATIONS_LESSONS.length - 1, i + 1)
                    );
                    setLessonChoice(null);
                  }}
                  className="min-h-[40px] px-3 rounded-lg bg-[#c89d54] text-[#0e1014] text-xs font-semibold disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                >
                  <span>Próximo</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {activeSubTab === 'history' && (
            <div className="space-y-4">
              {!user ? (
                <div className="p-4 rounded-xl bg-[#181c24] border border-white/10 space-y-3 text-center">
                  <p className="text-xs text-[#c7c3ba]">
                    Entre com Google para salvar e sincronizar suas partidas de
                    Associações na nuvem.
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="min-h-[42px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold cursor-pointer"
                  >
                    Entrar com Google
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#181c24]">
                    {[
                      { id: 'all' as const, label: 'Todas' },
                      { id: 'active' as const, label: 'Ativas' },
                      { id: 'completed' as const, label: 'Finalizadas' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setHistoryFilter(f.id)}
                        className={`min-h-[34px] rounded-lg text-[11px] font-medium cursor-pointer ${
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
                    <p className="py-8 text-center text-xs text-[#8f8c84]">
                      Nenhuma partida encontrada neste filtro.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {filteredGames.map((g) => {
                        const meta = getAssociationsDifficultyMeta(g.difficulty);
                        return (
                          <div
                            key={g.id}
                            className="p-3 rounded-xl bg-[#181c24] border border-white/10 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f3f1ec]">
                                  {g.result === 'win' ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                  ) : g.result === 'loss' ? (
                                    <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                                  ) : null}
                                  <span>{meta.label}</span>
                                  <span className="text-[#8f8c84] font-normal">
                                    · {g.completedCount}/{g.totalCategories} cat.
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#9d9a92] mt-0.5">
                                  {g.score} pts · {formatAssociationsTime(g.elapsedSec)} ·{' '}
                                  {formatDatePt(g.updatedAtMs)}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onDeleteCloudGame(g.id)}
                                aria-label="Excluir partida"
                                className="p-1.5 text-[#8f8c84] hover:text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                            <div className="flex items-center gap-2">
                              {g.status === 'active' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onResumeCloudGame(g);
                                    onClose();
                                  }}
                                  className="min-h-[34px] px-3 rounded-lg bg-[#c89d54] text-[#0e1014] text-[11px] font-semibold cursor-pointer"
                                >
                                  Retomar
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  onStudyCloudGame(g);
                                  onChangeSubTab('study');
                                }}
                                className="min-h-[34px] px-3 rounded-lg bg-white/5 border border-white/10 text-[#f3f1ec] text-[11px] font-medium hover:bg-white/10 cursor-pointer"
                              >
                                Revisar
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeSubTab === 'study' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#c7c3ba]">
                <span>
                  {currentHistory.length} {currentHistory.length === 1 ? 'registro' : 'registros'}
                </span>
                <span className="font-mono-tabular text-[#e5c482]">
                  Precisão: {accuracy}%
                </span>
              </div>

              {isStudying && (
                <button
                  type="button"
                  onClick={() => {
                    onContinueFromStudy();
                    onClose();
                  }}
                  className="w-full min-h-[40px] rounded-xl bg-[#1a1e26] border border-[#c89d54]/40 text-xs font-medium text-[#e5c482] cursor-pointer"
                >
                  Voltar ao jogo ativo
                </button>
              )}

              {currentHistory.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#8f8c84]">
                  Faça algumas jogadas para ver a análise passo a passo aqui.
                </p>
              ) : (
                <div className="divide-y divide-white/8">
                  {currentHistory.map((h, i) => {
                    const active = isStudying && studyIndex === i + 1;
                    return (
                      <button
                        key={`${h.stepNumber}_${i}`}
                        type="button"
                        onClick={() => onStudyJump(i + 1)}
                        className={`w-full py-2.5 px-2 text-left rounded-lg transition-colors cursor-pointer ${
                          active ? 'bg-[#c89d54]/15' : 'hover:bg-white/5'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span
                            className={`font-semibold ${
                              h.isCorrect ? 'text-[#f3f1ec]' : 'text-rose-300'
                            }`}
                          >
                            {h.stepNumber}. {h.cardLabel || h.action}
                          </span>
                          <span className="font-mono-tabular text-[10px] text-[#9d9a92]">
                            {formatAssociationsTime(h.elapsedSec)}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#a8a49c] mt-0.5 leading-snug">
                          {h.comment}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
