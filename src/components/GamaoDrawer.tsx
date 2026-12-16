import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Flag,
  GraduationCap,
  History,
  Play,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { DifficultyLevel } from '../types/chess';
import {
  GAMAO_LESSONS,
  type GamaoAnalyzedTurn,
  type GamaoGameRecord,
  type GamaoMode,
  type GamaoOnlineMatchRecord,
} from '../types/gamao';

interface GamaoDrawerProps {
  open: boolean;
  activeSubTab: 'new' | 'lessons' | 'history' | 'study';
  onChangeSubTab: (tab: 'new' | 'lessons' | 'history' | 'study') => void;
  onClose: () => void;
  user: User | null;
  onSignIn: () => void;
  onStartLocalOrAi: (params: {
    mode: 'ai' | 'learning' | 'local';
    difficulty: DifficultyLevel;
  }) => void;
  onCreateOnlineMatch: () => Promise<void>;
  onJoinOnlineMatch: (code: string) => Promise<void>;
  cloudGames: GamaoGameRecord[];
  onlineMatches: GamaoOnlineMatchRecord[];
  onResumeCloudGame: (game: GamaoGameRecord) => void;
  onStudyCloudGame: (game: GamaoGameRecord) => void;
  onDeleteCloudGame: (gameId: string) => void;
  onOpenOnlineMatch: (match: GamaoOnlineMatchRecord) => void;
  currentMode: GamaoMode;
  currentHistory: GamaoAnalyzedTurn[];
  playerAccuracy: number;
  isStudying: boolean;
  studyIndex: number;
  onStudyJump: (index: number) => void;
  onContinueFromStudy: () => void;
  activeOnlineMatch: GamaoOnlineMatchRecord | null;
  onResignOnline: () => void;
  onCopyInviteLink: () => void;
  inviteCopied: boolean;
}

const DIFFICULTIES: Array<{ id: DifficultyLevel; label: string; desc: string }> = [
  { id: 'beginner', label: 'Iniciante', desc: 'Corrida simples' },
  { id: 'intermediate', label: 'Intermediário', desc: 'Constrói pontos' },
  { id: 'advanced', label: 'Avançado', desc: 'Usa primes e âncoras' },
  { id: 'master', label: 'Mestre', desc: 'Máxima precisão tática' },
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

function resultLabelPt(result: string): string {
  if (result === 'white_win' || result === 'host_win') return 'Brancas venceram';
  if (result === 'black_win' || result === 'guest_win') return 'Pretas venceram';
  return 'Em andamento';
}

export const GamaoDrawer: React.FC<GamaoDrawerProps> = ({
  open,
  activeSubTab,
  onChangeSubTab,
  onClose,
  user,
  onSignIn,
  onStartLocalOrAi,
  onCreateOnlineMatch,
  onJoinOnlineMatch,
  cloudGames,
  onlineMatches,
  onResumeCloudGame,
  onStudyCloudGame,
  onDeleteCloudGame,
  onOpenOnlineMatch,
  currentMode,
  currentHistory,
  playerAccuracy,
  isStudying,
  studyIndex,
  onStudyJump,
  onContinueFromStudy,
  activeOnlineMatch,
  onResignOnline,
  onCopyInviteLink,
  inviteCopied,
}) => {
  const [selectedMode, setSelectedMode] = useState<'ai' | 'learning' | 'local' | 'online'>('learning');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('intermediate');
  const [joinCode, setJoinCode] = useState('');
  const [onlineBusy, setOnlineBusy] = useState(false);
  const [onlineError, setOnlineError] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'active' | 'completed'>('all');

  const [lessonIdx, setLessonIdx] = useState(0);
  const [selectedQuizOption, setSelectedQuizOption] = useState<Record<string, number>>({});

  if (!open) return null;

  const lesson = GAMAO_LESSONS[lessonIdx];
  const chosenOptionIdx = selectedQuizOption[lesson.id];

  const handleCreateClick = async () => {
    setOnlineError('');
    if (selectedMode === 'online') {
      if (!user) {
        onSignIn();
        return;
      }
      setOnlineBusy(true);
      try {
        await onCreateOnlineMatch();
      } catch (err) {
        setOnlineError(err instanceof Error ? err.message : 'Falha ao criar sala de Gamão.');
      } finally {
        setOnlineBusy(false);
      }
      return;
    }

    onStartLocalOrAi({
      mode: selectedMode,
      difficulty,
    });
    onClose();
  };

  const handleJoinClick = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    if (!joinCode.trim()) return;
    setOnlineError('');
    setOnlineBusy(true);
    try {
      await onJoinOnlineMatch(joinCode.trim());
      setJoinCode('');
      onClose();
    } catch (err) {
      setOnlineError(err instanceof Error ? err.message : 'Sala não encontrada ou indisponível.');
    } finally {
      setOnlineBusy(false);
    }
  };

  const evalPoints = (() => {
    if (currentHistory.length === 0) return '';
    const w = 320;
    const h = 68;
    return currentHistory
      .map((step, idx) => {
        const x = currentHistory.length === 1 ? w / 2 : (idx / (currentHistory.length - 1)) * w;
        const clamped = Math.max(5, Math.min(95, step.evalScore));
        const y = h - ((clamped - 5) / 90) * (h - 12) - 6;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  })();

  const filteredCloudGames = cloudGames.filter((g) => {
    if (historyFilter === 'active') return g.status === 'active';
    if (historyFilter === 'completed') return g.status === 'completed';
    return true;
  });

  const activeOnlineList = onlineMatches.filter((m) => m.status !== 'completed');
  const completedOnlineList = onlineMatches.filter((m) => m.status === 'completed');

  return (
    <div
      className="fixed inset-0 z-40 flex items-end md:items-stretch md:justify-end bg-black/60"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full md:w-[440px] max-h-[88dvh] md:max-h-full md:h-full bg-[#14171d] border-t md:border-t-0 md:border-l border-white/12 rounded-t-3xl md:rounded-none flex flex-col shadow-2xl">
        <div className="md:hidden w-10 h-1.5 bg-white/20 rounded-full mx-auto mt-2.5 mb-1 shrink-0" />

        {/* Drawer Header */}
        <div className="px-4 md:px-5 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 overflow-x-auto">
            {[
              { id: 'new' as const, label: 'Nova' },
              { id: 'lessons' as const, label: 'Passos' },
              { id: 'history' as const, label: 'Nuvem' },
              { id: 'study' as const, label: 'Jogadas' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeSubTab(t.id)}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  activeSubTab === t.id
                    ? 'bg-[#c89d54] text-[#0e1014] font-semibold'
                    : 'text-[#a8a49c] hover:text-[#f3f1ec]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel do Gamão"
            className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-white/10 flex items-center justify-center text-[#a8a49c] hover:text-[#f3f1ec] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-5 space-y-5 pb-8">
          {/* TAB 1: NEW MATCH */}
          {activeSubTab === 'new' && (
            <>
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#a8a49c]">
                  Modo de Jogo (Gamão Clássico)
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'learning' as const, title: 'Modo Aprendizado', desc: 'Dicas de corrida e análise' },
                    { id: 'ai' as const, title: 'Contra Computador', desc: 'IA tática de 4 níveis' },
                    { id: 'online' as const, title: 'Online com Amigo', desc: 'Tempo real via link' },
                    { id: 'local' as const, title: '2 Jogadores Local', desc: 'Mesmo aparelho' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMode(m.id)}
                      className={`min-h-[60px] p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        selectedMode === m.id
                          ? 'bg-[#1f242f] border-[#c89d54] text-[#f3f1ec]'
                          : 'bg-[#0e1014] border-white/10 text-[#a8a49c] hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-semibold text-[#f3f1ec]">{m.title}</div>
                      <div className="text-[11px] text-[#8f8c84] mt-0.5">{m.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {(selectedMode === 'ai' || selectedMode === 'learning') && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-[#a8a49c]">
                    Nível do Adversário
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {DIFFICULTIES.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDifficulty(d.id)}
                        className={`min-h-[48px] px-3 py-2 rounded-lg border text-left cursor-pointer transition-colors ${
                          difficulty === d.id
                            ? 'bg-[#1f242f] border-[#c89d54] text-[#f3f1ec]'
                            : 'bg-[#0e1014] border-white/10 text-[#a8a49c]'
                        }`}
                      >
                        <div className="text-xs font-semibold text-[#f3f1ec]">{d.label}</div>
                        <div className="text-[11px] text-[#8f8c84]">{d.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {onlineError && (
                <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200">
                  {onlineError}
                </div>
              )}

              <button
                type="button"
                disabled={onlineBusy}
                onClick={handleCreateClick}
                className="w-full min-h-[48px] rounded-xl bg-[#c89d54] text-[#0e1014] font-semibold text-sm hover:bg-[#d8ae66] disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {selectedMode === 'online' ? (
                  <>
                    <Users className="w-4 h-4" />
                    <span>
                      {user
                        ? onlineBusy
                          ? 'Criando sala...'
                          : 'Criar Sala de Gamão & Convidar'
                        : 'Entrar com Google para Jogar Online'}
                    </span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>Iniciar Partida de Gamão</span>
                  </>
                )}
              </button>

              <div className="pt-4 border-t border-white/10 space-y-2.5">
                <h3 className="text-xs font-semibold text-[#a8a49c]">
                  Entrar em Sala de Gamão
                </h3>
                <form onSubmit={handleJoinClick} className="flex gap-2">
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                    placeholder="Código ex: GAM-7K9M"
                    className="flex-1 min-h-[44px] px-3 rounded-lg bg-[#0e1014] border border-white/12 text-xs text-[#f3f1ec] placeholder-[#6f6c65] focus:outline-none focus:border-[#c89d54]"
                  />
                  <button
                    type="submit"
                    disabled={onlineBusy || !joinCode.trim()}
                    className="min-h-[44px] px-4 rounded-lg bg-[#1d212a] border border-white/12 text-xs font-semibold text-[#f3f1ec] hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                  >
                    Entrar
                  </button>
                </form>
              </div>
            </>
          )}

          {/* TAB 2: INTERACTIVE STEP-BY-STEP GAMÃO LESSONS */}
          {activeSubTab === 'lessons' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs text-[#a8a49c]">
                  Passo{' '}
                  <span className="font-mono-tabular text-[#f3f1ec] font-semibold">
                    {lesson.stepNumber}
                  </span>{' '}
                  de <span className="font-mono-tabular">{GAMAO_LESSONS.length}</span>
                </div>
                <div className="flex items-center gap-1">
                  {GAMAO_LESSONS.map((l, idx) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setLessonIdx(idx)}
                      className={`min-h-[34px] min-w-[34px] rounded-lg text-xs font-mono-tabular font-semibold cursor-pointer transition-colors ${
                        idx === lessonIdx
                          ? 'bg-[#c89d54] text-[#0e1014]'
                          : 'bg-[#0e1014] border border-white/10 text-[#9d9a92] hover:text-[#f3f1ec]'
                      }`}
                    >
                      {l.stepNumber}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#0e1014] border border-white/10 space-y-3">
                <div>
                  <div className="text-[11px] text-[#e5c482] font-medium">
                    {lesson.subtitle}
                  </div>
                  <h3 className="text-base font-semibold text-[#f3f1ec] mt-0.5">
                    {lesson.stepNumber}. {lesson.title}
                  </h3>
                </div>
                <p className="text-xs text-[#d6d2c9] leading-relaxed">{lesson.summary}</p>

                {/* Visual Mini-Board Diagram */}
                <div className="pt-2 border-t border-white/8 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[#a8a49c]">
                    <span>{lesson.exampleNote}</span>
                    <span className="font-mono-tabular text-[#e5c482]">
                      Dados: {lesson.exampleDice[0]} e {lesson.exampleDice[1]}
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5 bg-[#122d21] border border-[#c89d54]/25 rounded-xl p-2">
                    {lesson.exampleSlice.map((col) => (
                      <div
                        key={col.pointLabel}
                        className={`rounded-lg py-1.5 px-1 flex flex-col items-center gap-1 min-h-[76px] ${
                          col.highlight
                            ? 'bg-[#c89d54]/20 ring-1 ring-[#c89d54]/60'
                            : 'bg-black/25'
                        }`}
                      >
                        <span className="text-[10px] font-mono-tabular text-[#c7c3ba]">
                          #{col.pointLabel}
                        </span>
                        <div className="flex flex-col items-center -space-y-1 mt-auto">
                          {Array.from({ length: Math.min(4, col.white) }).map((_, i) => (
                            <span
                              key={`w${i}`}
                              className="w-4 h-4 rounded-full bg-[#f4efe4] border border-[#61523f]"
                            />
                          ))}
                          {Array.from({ length: Math.min(4, col.black) }).map((_, i) => (
                            <span
                              key={`b${i}`}
                              className="w-4 h-4 rounded-full bg-[#1c2029] border border-[#9aa2b4]/60"
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <ul className="space-y-1.5 pt-2 border-t border-white/8 text-xs text-[#c7c3ba]">
                  {lesson.bullets.map((b, i) => (
                    <li key={i} className="leading-relaxed">
                      • {b}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Interactive Quiz Check */}
              <div className="p-4 rounded-xl bg-[#0e1014] border border-white/10 space-y-2.5">
                <div className="text-xs font-semibold text-[#e5c482] flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4" />
                  <span>Prática Rápida</span>
                </div>
                <p className="text-xs text-[#f3f1ec] leading-relaxed">{lesson.quizQuestion}</p>
                <div className="space-y-2">
                  {lesson.quizOptions.map((opt, oIdx) => {
                    const isSelected = chosenOptionIdx === oIdx;
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() =>
                          setSelectedQuizOption((prev) => ({
                            ...prev,
                            [lesson.id]: oIdx,
                          }))
                        }
                        className={`w-full min-h-[42px] px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          isSelected
                            ? opt.correct
                              ? 'bg-emerald-500/18 border-emerald-400/50 text-emerald-200'
                              : 'bg-rose-500/18 border-rose-400/50 text-rose-200'
                            : 'bg-[#14171d] border-white/10 text-[#d6d2c9] hover:border-white/25'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {isSelected && opt.correct && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
                {typeof chosenOptionIdx === 'number' && (
                  <p
                    className={`text-xs leading-relaxed pt-1 ${
                      lesson.quizOptions[chosenOptionIdx]?.correct
                        ? 'text-emerald-300'
                        : 'text-amber-300'
                    }`}
                  >
                    {lesson.quizOptions[chosenOptionIdx]?.feedback}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={lessonIdx === 0}
                  onClick={() => setLessonIdx((i) => Math.max(0, i - 1))}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#0e1014] border border-white/10 text-xs text-[#f3f1ec] disabled:opacity-35 flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Anterior</span>
                </button>
                {lessonIdx < GAMAO_LESSONS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setLessonIdx((i) => Math.min(GAMAO_LESSONS.length - 1, i + 1))}
                    className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>Próximo Passo</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onStartLocalOrAi({ mode: 'learning', difficulty: 'intermediate' });
                      onClose();
                    }}
                    className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Praticar no Modo Aprendizado</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: CLOUD HISTORY & UNFINISHED GAMÃO GAMES */}
          {activeSubTab === 'history' && (
            <>
              {!user && (
                <div className="p-4 rounded-xl bg-[#1a1e26] border border-[#c89d54]/30 space-y-3">
                  <div className="text-sm font-semibold text-[#f3f1ec]">
                    Salvamento Automático em Nuvem
                  </div>
                  <p className="text-xs text-[#a8a49c] leading-relaxed">
                    Entre com sua conta Google para salvar suas partidas de Gamão na nuvem, retomar de onde parou em qualquer celular e jogar online com amigos.
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="w-full min-h-[44px] rounded-lg bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] cursor-pointer"
                  >
                    Entrar com Google
                  </button>
                </div>
              )}

              {activeOnlineList.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-[#e5c482]">
                    Salas de Gamão Online em Andamento
                  </h3>
                  <div className="space-y-2">
                    {activeOnlineList.map((m) => {
                      const myRole = m.hostId === user?.uid ? 'host' : 'guest';
                      const isMyTurn = m.status === 'active' && m.turn === myRole;
                      return (
                        <div
                          key={m.id}
                          className="p-3 rounded-xl bg-[#0e1014] border border-white/10 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f3f1ec] truncate">
                              {m.hostName} vs {m.guestName || 'Aguardando...'}
                            </div>
                            <div className="text-[11px] text-[#9d9a92] mt-0.5 flex items-center gap-1.5">
                              <span>{m.inviteCode}</span>
                              <span aria-hidden="true">·</span>
                              <span className={isMyTurn ? 'text-emerald-300 font-semibold' : ''}>
                                {m.status === 'waiting'
                                  ? 'Aguardando amigo'
                                  : isMyTurn
                                    ? 'Sua vez'
                                    : 'Vez do adversário'}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onOpenOnlineMatch(m);
                              onClose();
                            }}
                            className="min-h-[40px] px-3.5 rounded-lg bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] shrink-0 cursor-pointer"
                          >
                            Abrir
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#a8a49c] flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5" />
                    <span>Partidas de Gamão Salvas</span>
                  </h3>
                  <div className="flex items-center gap-1 bg-[#0e1014] p-0.5 rounded-lg border border-white/8">
                    {[
                      { id: 'all' as const, label: 'Todas' },
                      { id: 'active' as const, label: 'Ativas' },
                      { id: 'completed' as const, label: 'Concluídas' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setHistoryFilter(f.id)}
                        className={`min-h-[32px] px-2.5 py-1 rounded text-[11px] cursor-pointer ${
                          historyFilter === f.id
                            ? 'bg-white/12 text-[#f3f1ec] font-medium'
                            : 'text-[#8f8c84] hover:text-[#f3f1ec]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredCloudGames.length === 0 && completedOnlineList.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#8f8c84]">
                    Nenhuma partida de Gamão salva ainda. Jogue um turno para salvar automaticamente.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {filteredCloudGames.map((g) => (
                      <div
                        key={g.id}
                        className="p-3.5 rounded-xl bg-[#0e1014] border border-white/10 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f3f1ec]">
                              {g.mode === 'learning'
                                ? 'Modo Aprendizado'
                                : g.mode === 'ai'
                                  ? `Contra Computador (${g.difficulty})`
                                  : '2 Jogadores Local'}
                            </div>
                            <div className="text-[11px] text-[#9d9a92] mt-0.5 flex flex-wrap items-center gap-1.5">
                              <span>{resultLabelPt(g.result)}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular">
                                Pip {g.pipWhite} × {g.pipBlack}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{formatDatePt(g.updatedAtMs)}</span>
                            </div>
                          </div>
                          {user && (
                            <button
                              type="button"
                              onClick={() => onDeleteCloudGame(g.id)}
                              aria-label="Excluir partida de Gamão"
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#7c7972] hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        <div className="text-[11px] text-[#a8a49c] pt-2 border-t border-white/8">
                          Precisão tática:{' '}
                          <strong className="font-mono-tabular text-[#f3f1ec]">{g.accuracy}%</strong>
                          {' · '}
                          <span className="font-mono-tabular">{g.moveCount} turnos</span>
                        </div>

                        <div className="flex items-center gap-2">
                          {g.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => {
                                onResumeCloudGame(g);
                                onClose();
                              }}
                              className="flex-1 min-h-[42px] rounded-lg bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5" />
                              <span>Continuar</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onStudyCloudGame(g);
                              onClose();
                            }}
                            className="flex-1 min-h-[42px] rounded-lg bg-[#1d212a] border border-white/10 text-[#f3f1ec] text-xs font-medium hover:bg-white/10 flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Estudar Pós-Jogo</span>
                          </button>
                        </div>
                      </div>
                    ))}

                    {completedOnlineList.map((m) => (
                      <div
                        key={m.id}
                        className="p-3.5 rounded-xl bg-[#0e1014] border border-white/10 space-y-2"
                      >
                        <div className="text-xs font-semibold text-[#f3f1ec]">
                          Online: {m.hostName} vs {m.guestName}
                        </div>
                        <div className="text-[11px] text-[#9d9a92] flex items-center gap-1.5">
                          <span>{resultLabelPt(m.result)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{m.moveCount} turnos</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onOpenOnlineMatch(m);
                            onClose();
                          }}
                          className="w-full min-h-[42px] rounded-lg bg-[#1d212a] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Revisar Partida Online</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB 4: POST-GAME STUDY & TURN LOG */}
          {activeSubTab === 'study' && (
            <div className="space-y-4">
              {currentMode === 'online' && activeOnlineMatch && (
                <div className="p-3.5 rounded-xl bg-[#0e1014] border border-white/12 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#f3f1ec]">
                      Sala {activeOnlineMatch.inviteCode}
                    </span>
                    <button
                      type="button"
                      onClick={onCopyInviteLink}
                      className="text-[#e5c482] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{inviteCopied ? 'Copiado!' : 'Copiar convite'}</span>
                    </button>
                  </div>
                  <div className="text-xs text-[#a8a49c]">
                    {activeOnlineMatch.hostName} (Pip {activeOnlineMatch.hostPip}) × (Pip{' '}
                    {activeOnlineMatch.guestPip}) {activeOnlineMatch.guestName || 'Aguardando amigo...'}
                  </div>

                  {activeOnlineMatch.status === 'active' && (
                    <button
                      type="button"
                      onClick={onResignOnline}
                      className="w-full min-h-[42px] rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 hover:bg-rose-500/25 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>Desistir da Partida</span>
                    </button>
                  )}
                </div>
              )}

              <div className="p-3 rounded-xl bg-[#0e1014] border border-white/10 flex items-center justify-between">
                <span className="text-xs text-[#8f8c84]">Precisão Tática</span>
                <span className="text-lg font-mono-tabular font-semibold text-[#f3f1ec]">
                  {playerAccuracy}%
                </span>
              </div>

              {currentHistory.length > 0 && (
                <div className="p-3 rounded-xl bg-[#0e1014] border border-white/10 space-y-2">
                  <div className="text-[11px] text-[#a8a49c] flex items-center justify-between">
                    <span>Gráfico de Vantagem (Pip & Posição)</span>
                    <span>Brancas ↑ / Pretas ↓</span>
                  </div>
                  <svg viewBox="0 0 320 68" className="w-full h-[68px] overflow-visible">
                    <line
                      x1="0"
                      y1="34"
                      x2="320"
                      y2="34"
                      stroke="rgba(255,255,255,0.14)"
                      strokeDasharray="3 3"
                    />
                    <polyline
                      fill="none"
                      stroke="#c89d54"
                      strokeWidth="2"
                      strokeLinejoin="round"
                      points={evalPoints}
                    />
                  </svg>
                </div>
              )}

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#a8a49c]">
                  Registro de Turnos (Toque para Estudar)
                </h3>
                {currentHistory.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#8f8c84]">
                    Nenhum turno registrado ainda.
                  </p>
                ) : (
                  <div className="rounded-xl bg-[#0e1014] border border-white/10 divide-y divide-white/6 max-h-64 overflow-y-auto">
                    {currentHistory.map((step, idx) => (
                      <button
                        key={`${step.turnNumber}_${idx}`}
                        type="button"
                        onClick={() => {
                          onStudyJump(idx + 1);
                          onClose();
                        }}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 text-xs cursor-pointer transition-colors ${
                          isStudying && studyIndex === idx + 1
                            ? 'bg-[#c89d54] text-[#0e1014] font-semibold'
                            : 'text-[#d6d2c9] hover:bg-white/6'
                        }`}
                      >
                        <span className="truncate">
                          <span className="font-mono-tabular opacity-75">
                            T{step.turnNumber} ({step.diceLabel}) ·{' '}
                          </span>
                          {step.side === 'w' ? 'Brancas: ' : 'Pretas: '}
                          {step.actionLabel}
                        </span>
                        <span className="font-mono-tabular text-[11px] shrink-0">
                          {step.evalScore}%
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {isStudying && (
                <button
                  type="button"
                  onClick={() => {
                    onContinueFromStudy();
                    onClose();
                  }}
                  className="w-full min-h-[46px] rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Continuar Jogando Desta Posição</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
