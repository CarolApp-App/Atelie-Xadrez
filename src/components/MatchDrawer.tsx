import React, { useState } from 'react';
import {
  BookOpen,
  Copy,
  Flag,
  Handshake,
  History,
  Play,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AnalyzedMove,
  BoardTheme,
  DifficultyLevel,
  GameMode,
  GameRecord,
  OnlineMatchRecord,
  PieceColor,
} from '../types/chess';

interface MatchDrawerProps {
  open: boolean;
  activeSubTab: 'new' | 'history' | 'study';
  onChangeSubTab: (tab: 'new' | 'history' | 'study') => void;
  onClose: () => void;
  user: User | null;
  onSignIn: () => void;
  theme: BoardTheme;
  onChangeTheme: (theme: BoardTheme) => void;
  onStartLocalOrAi: (params: {
    mode: 'ai' | 'learning' | 'local';
    difficulty: DifficultyLevel;
    playerColor: PieceColor;
    timeControl: string;
    initialSeconds: number;
  }) => void;
  onCreateOnlineMatch: (params: {
    colorChoice: 'w' | 'b' | 'random';
    timeControl: string;
    initialSeconds: number;
  }) => Promise<void>;
  onJoinOnlineMatch: (code: string) => Promise<void>;
  cloudGames: GameRecord[];
  onlineMatches: OnlineMatchRecord[];
  onResumeCloudGame: (game: GameRecord) => void;
  onStudyCloudGame: (game: GameRecord) => void;
  onDeleteCloudGame: (gameId: string) => void;
  onOpenOnlineMatch: (match: OnlineMatchRecord) => void;
  currentMode: GameMode;
  currentMoves: AnalyzedMove[];
  currentPgn: string;
  currentFen: string;
  whiteAccuracy: number;
  blackAccuracy: number;
  isStudying: boolean;
  studyIndex: number;
  onStudyJump: (index: number) => void;
  onContinueFromCurrentFen: () => void;
  activeOnlineMatch: OnlineMatchRecord | null;
  onOfferDraw: () => void;
  onAcceptDraw: () => void;
  onDeclineDraw: () => void;
  onResignOnline: () => void;
  onCopyInviteLink: () => void;
  inviteCopied: boolean;
}

const TIME_CONTROLS = [
  { id: 'none', label: 'Sem relógio', seconds: 0 },
  { id: '5m', label: '5 min', seconds: 300 },
  { id: '10m', label: '10 min', seconds: 600 },
  { id: '15m', label: '15 min', seconds: 900 },
];

const DIFFICULTIES: Array<{ id: DifficultyLevel; label: string; elo: string }> = [
  { id: 'beginner', label: 'Iniciante', elo: '~600' },
  { id: 'intermediate', label: 'Intermediário', elo: '~1100' },
  { id: 'advanced', label: 'Avançado', elo: '~1550' },
  { id: 'master', label: 'Mestre', elo: '~1950' },
];

const THEME_OPTIONS: Array<{ id: BoardTheme; label: string; swatch: string }> = [
  { id: 'walnut', label: 'Nogueira', swatch: '#6e472b' },
  { id: 'marble', label: 'Mármore', swatch: '#d6d4ce' },
  { id: 'gold', label: 'Ouro', swatch: '#d4ab5c' },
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
  if (result === 'white_win') return 'Vitória das Brancas';
  if (result === 'black_win') return 'Vitória das Pretas';
  if (result === 'draw') return 'Empate';
  return 'Em andamento';
}

export const MatchDrawer: React.FC<MatchDrawerProps> = ({
  open,
  activeSubTab,
  onChangeSubTab,
  onClose,
  user,
  onSignIn,
  theme,
  onChangeTheme,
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
  currentMoves,
  currentPgn,
  currentFen,
  whiteAccuracy,
  blackAccuracy,
  isStudying,
  studyIndex,
  onStudyJump,
  onContinueFromCurrentFen,
  activeOnlineMatch,
  onOfferDraw,
  onAcceptDraw,
  onDeclineDraw,
  onResignOnline,
  onCopyInviteLink,
  inviteCopied,
}) => {
  const [selectedMode, setSelectedMode] = useState<'ai' | 'learning' | 'local' | 'online'>('ai');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('intermediate');
  const [colorChoice, setColorChoice] = useState<'w' | 'b' | 'random'>('w');
  const [timeControlId, setTimeControlId] = useState<string>('10m');
  const [joinCode, setJoinCode] = useState('');
  const [onlineBusy, setOnlineBusy] = useState(false);
  const [onlineError, setOnlineError] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [copiedNotation, setCopiedNotation] = useState(false);

  if (!open) return null;

  const chosenTc = TIME_CONTROLS.find((t) => t.id === timeControlId) || TIME_CONTROLS[2];

  const handleCreateClick = async () => {
    setOnlineError('');
    if (selectedMode === 'online') {
      if (!user) {
        onSignIn();
        return;
      }
      setOnlineBusy(true);
      try {
        await onCreateOnlineMatch({
          colorChoice,
          timeControl: chosenTc.id,
          initialSeconds: chosenTc.seconds,
        });
      } catch (err) {
        setOnlineError(err instanceof Error ? err.message : 'Falha ao criar sala.');
      } finally {
        setOnlineBusy(false);
      }
      return;
    }

    const pColor: PieceColor =
      colorChoice === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : colorChoice;
    onStartLocalOrAi({
      mode: selectedMode,
      difficulty,
      playerColor: pColor,
      timeControl: chosenTc.id,
      initialSeconds: chosenTc.seconds,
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
    if (currentMoves.length === 0) return '';
    const w = 320;
    const h = 68;
    return currentMoves
      .map((m, idx) => {
        const x = currentMoves.length === 1 ? w / 2 : (idx / (currentMoves.length - 1)) * w;
        const clamped = Math.max(-700, Math.min(700, m.evalCp));
        const y = h / 2 - (clamped / 700) * (h / 2 - 6);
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

  const movePairs: Array<{ moveNum: number; white?: AnalyzedMove; black?: AnalyzedMove; wIdx: number; bIdx: number }> = [];
  for (let i = 0; i < currentMoves.length; i += 2) {
    movePairs.push({
      moveNum: i / 2 + 1,
      white: currentMoves[i],
      black: currentMoves[i + 1],
      wIdx: i + 1,
      bIdx: i + 2,
    });
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-end md:items-stretch md:justify-end bg-black/60"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full md:w-[440px] max-h-[88dvh] md:max-h-full md:h-full bg-[#14171d] border-t md:border-t-0 md:border-l border-white/12 rounded-t-3xl md:rounded-none flex flex-col shadow-2xl">
        {/* Mobile Grab Handle */}
        <div className="md:hidden w-10 h-1.5 bg-white/20 rounded-full mx-auto mt-2.5 mb-1 shrink-0" />

        {/* Drawer Header */}
        <div className="px-4 md:px-5 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => onChangeSubTab('new')}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                activeSubTab === 'new'
                  ? 'bg-[#c89d54] text-[#0e1014] font-semibold'
                  : 'text-[#a8a49c] hover:text-[#f3f1ec]'
              }`}
            >
              Nova Partida
            </button>
            <button
              type="button"
              onClick={() => onChangeSubTab('history')}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                activeSubTab === 'history'
                  ? 'bg-[#c89d54] text-[#0e1014] font-semibold'
                  : 'text-[#a8a49c] hover:text-[#f3f1ec]'
              }`}
            >
              Histórico & Nuvem
            </button>
            <button
              type="button"
              onClick={() => onChangeSubTab('study')}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                activeSubTab === 'study'
                  ? 'bg-[#c89d54] text-[#0e1014] font-semibold'
                  : 'text-[#a8a49c] hover:text-[#f3f1ec]'
              }`}
            >
              Lances
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel"
            className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-white/10 flex items-center justify-center text-[#a8a49c] hover:text-[#f3f1ec] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-5 space-y-5 pb-8">
          {/* TAB 1: NEW MATCH */}
          {activeSubTab === 'new' && (
            <>
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#a8a49c]">
                  Modo de Jogo
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'ai' as const, title: 'Contra Computador', desc: 'IA tática ajustável' },
                    { id: 'learning' as const, title: 'Modo Aprendizado', desc: 'Análise e reação ao vivo' },
                    { id: 'online' as const, title: 'Online com Amigo', desc: 'Tempo real via link' },
                    { id: 'local' as const, title: '2 Jogadores Local', desc: 'Mesmo dispositivo' },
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
                    Nível do Computador
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {DIFFICULTIES.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDifficulty(d.id)}
                        className={`min-h-[44px] px-3 py-2 rounded-lg border text-xs flex items-center justify-between cursor-pointer transition-colors ${
                          difficulty === d.id
                            ? 'bg-[#1f242f] border-[#c89d54] text-[#f3f1ec] font-semibold'
                            : 'bg-[#0e1014] border-white/10 text-[#a8a49c]'
                        }`}
                      >
                        <span>{d.label}</span>
                        <span className="font-mono-tabular text-[11px] text-[#8f8c84]">{d.elo}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedMode !== 'local' && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-[#a8a49c]">
                    Sua Cor
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'w' as const, label: 'Brancas' },
                      { id: 'b' as const, label: 'Pretas' },
                      { id: 'random' as const, label: 'Aleatório' },
                    ].map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setColorChoice(c.id)}
                        className={`min-h-[44px] rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                          colorChoice === c.id
                            ? 'bg-[#c89d54] text-[#0e1014] border-[#c89d54] font-semibold'
                            : 'bg-[#0e1014] border-white/10 text-[#a8a49c]'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#a8a49c]">
                  Controle de Tempo
                </h3>
                <div className="grid grid-cols-4 gap-2">
                  {TIME_CONTROLS.map((tc) => (
                    <button
                      key={tc.id}
                      type="button"
                      onClick={() => setTimeControlId(tc.id)}
                      className={`min-h-[44px] rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                        timeControlId === tc.id
                          ? 'bg-[#1f242f] border-[#c89d54] text-[#f3f1ec] font-semibold'
                          : 'bg-[#0e1014] border-white/10 text-[#a8a49c]'
                      }`}
                    >
                      {tc.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Board Theme Selector (accessible on mobile too) */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#a8a49c]">
                  Visual do Tabuleiro
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {THEME_OPTIONS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onChangeTheme(t.id)}
                      className={`min-h-[44px] px-2.5 rounded-lg border text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                        theme === t.id
                          ? 'bg-[#1f242f] border-[#c89d54] text-[#f3f1ec] font-semibold'
                          : 'bg-[#0e1014] border-white/10 text-[#a8a49c]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-white/25 shrink-0"
                        style={{ backgroundColor: t.swatch }}
                      />
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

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
                          : 'Criar Sala Online & Convidar Amigo'
                        : 'Entrar com Google para Jogar Online'}
                    </span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>Iniciar Partida</span>
                  </>
                )}
              </button>

              <div className="pt-4 border-t border-white/10 space-y-2.5">
                <h3 className="text-xs font-semibold text-[#a8a49c]">
                  Entrar em Sala de Amigo
                </h3>
                <form onSubmit={handleJoinClick} className="flex gap-2">
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                    placeholder="Código ex: XAD-7K9M"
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

          {/* TAB 2: CLOUD HISTORY & UNFINISHED GAMES */}
          {activeSubTab === 'history' && (
            <>
              {!user && (
                <div className="p-4 rounded-xl bg-[#1a1e26] border border-[#c89d54]/30 space-y-3">
                  <div className="text-sm font-semibold text-[#f3f1ec]">
                    Salvamento Automático em Nuvem
                  </div>
                  <p className="text-xs text-[#a8a49c] leading-relaxed">
                    Entre com sua conta Google para salvar automaticamente suas partidas em andamento na nuvem, continuar de qualquer dispositivo e jogar online em tempo real com amigos.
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
                    Partidas Online em Andamento
                  </h3>
                  <div className="space-y-2">
                    {activeOnlineList.map((m) => {
                      const isMyTurn =
                        m.status === 'active' &&
                        ((m.turn === 'w' && m.whitePlayerId === user?.uid) ||
                          (m.turn === 'b' && m.blackPlayerId === user?.uid));
                      return (
                        <div
                          key={m.id}
                          className="p-3 rounded-xl bg-[#0e1014] border border-white/10 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f3f1ec] truncate">
                              {m.whitePlayerName} vs {m.blackPlayerName}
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
                    <span>Partidas Salvas & Estudo</span>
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
                    Nenhuma partida salva encontrada. Jogue uma partida para salvá-la automaticamente.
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
                              <span className="font-mono-tabular">{g.moveCount} lances</span>
                              <span aria-hidden="true">·</span>
                              <span>{formatDatePt(g.updatedAtMs)}</span>
                            </div>
                          </div>
                          {user && (
                            <button
                              type="button"
                              onClick={() => onDeleteCloudGame(g.id)}
                              aria-label="Excluir partida"
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#7c7972] hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-[#a8a49c] pt-2 border-t border-white/8">
                          <span>
                            Precisão Brancas: <strong className="font-mono-tabular text-[#f3f1ec]">{g.whiteAccuracy}%</strong>
                            {' · '}
                            Pretas: <strong className="font-mono-tabular text-[#f3f1ec]">{g.blackAccuracy}%</strong>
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
                          Online: {m.whitePlayerName} vs {m.blackPlayerName}
                        </div>
                        <div className="text-[11px] text-[#9d9a92] flex items-center gap-1.5">
                          <span>{resultLabelPt(m.result)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{m.moveCount} lances</span>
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

          {/* TAB 3: STUDY & ALGEBRAIC MOVE LIST */}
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
                    Brancas: <strong className="text-[#f3f1ec]">{activeOnlineMatch.whitePlayerName}</strong>
                    {' · '}
                    Pretas: <strong className="text-[#f3f1ec]">{activeOnlineMatch.blackPlayerName}</strong>
                  </div>

                  {activeOnlineMatch.status === 'active' && (
                    <>
                      {activeOnlineMatch.drawOfferBy &&
                        activeOnlineMatch.drawOfferBy !== user?.uid && (
                          <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-400/30 space-y-2">
                            <p className="text-xs text-amber-200">
                              Seu adversário ofereceu empate.
                            </p>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={onAcceptDraw}
                                className="flex-1 min-h-[40px] py-1.5 rounded bg-emerald-500 text-[#0e1014] text-xs font-semibold cursor-pointer"
                              >
                                Aceitar
                              </button>
                              <button
                                type="button"
                                onClick={onDeclineDraw}
                                className="flex-1 min-h-[40px] py-1.5 rounded bg-white/10 text-xs text-[#f3f1ec] cursor-pointer"
                              >
                                Recusar
                              </button>
                            </div>
                          </div>
                        )}

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={onOfferDraw}
                          disabled={activeOnlineMatch.drawOfferBy === user?.uid}
                          className="flex-1 min-h-[42px] rounded-lg bg-[#1d212a] border border-white/10 text-xs text-[#f3f1ec] hover:bg-white/10 disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Handshake className="w-3.5 h-3.5" />
                          <span>
                            {activeOnlineMatch.drawOfferBy === user?.uid
                              ? 'Empate oferecido'
                              : 'Oferecer Empate'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={onResignOnline}
                          className="flex-1 min-h-[42px] rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 hover:bg-rose-500/25 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          <span>Desistir</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-[#0e1014] border border-white/10">
                  <div className="text-[11px] text-[#8f8c84]">Precisão Brancas</div>
                  <div className="text-lg font-mono-tabular font-semibold text-[#f3f1ec] mt-0.5">
                    {whiteAccuracy}%
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#0e1014] border border-white/10">
                  <div className="text-[11px] text-[#8f8c84]">Precisão Pretas</div>
                  <div className="text-lg font-mono-tabular font-semibold text-[#f3f1ec] mt-0.5">
                    {blackAccuracy}%
                  </div>
                </div>
              </div>

              {currentMoves.length > 0 && (
                <div className="p-3 rounded-xl bg-[#0e1014] border border-white/10 space-y-2">
                  <div className="text-[11px] text-[#a8a49c] flex items-center justify-between">
                    <span>Gráfico de Vantagem (Pós-Jogo)</span>
                    <span>Brancas ↑ / Pretas ↓</span>
                  </div>
                  <svg viewBox="0 0 320 68" className="w-full h-[68px] overflow-visible">
                    <line x1="0" y1="34" x2="320" y2="34" stroke="rgba(255,255,255,0.14)" strokeDasharray="3 3" />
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
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#a8a49c]">
                    Registro de Lances
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(currentPgn || currentFen);
                      setCopiedNotation(true);
                      window.setTimeout(() => setCopiedNotation(false), 1800);
                    }}
                    className="text-xs text-[#e5c482] hover:underline cursor-pointer"
                  >
                    {copiedNotation ? 'PGN copiado!' : 'Copiar PGN'}
                  </button>
                </div>

                {movePairs.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#8f8c84]">
                    Nenhum lance realizado ainda.
                  </p>
                ) : (
                  <div className="rounded-xl bg-[#0e1014] border border-white/10 divide-y divide-white/6 max-h-64 overflow-y-auto">
                    {movePairs.map((pair) => (
                      <div
                        key={pair.moveNum}
                        className="grid grid-cols-[40px_1fr_1fr] items-center text-xs px-2 py-1"
                      >
                        <span className="font-mono-tabular text-[#7c7972]">
                          {pair.moveNum}.
                        </span>
                        {pair.white && (
                          <button
                            type="button"
                            onClick={() => {
                              onStudyJump(pair.wIdx);
                              onClose();
                            }}
                            className={`min-h-[36px] text-left px-2 py-1 rounded font-mono-tabular cursor-pointer ${
                              isStudying && studyIndex === pair.wIdx
                                ? 'bg-[#c89d54] text-[#0e1014] font-semibold'
                                : 'text-[#f3f1ec] hover:bg-white/8'
                            }`}
                          >
                            {pair.white.san}
                          </button>
                        )}
                        {pair.black ? (
                          <button
                            type="button"
                            onClick={() => {
                              onStudyJump(pair.bIdx);
                              onClose();
                            }}
                            className={`min-h-[36px] text-left px-2 py-1 rounded font-mono-tabular cursor-pointer ${
                              isStudying && studyIndex === pair.bIdx
                                ? 'bg-[#c89d54] text-[#0e1014] font-semibold'
                                : 'text-[#d6d2c9] hover:bg-white/8'
                            }`}
                          >
                            {pair.black.san}
                          </button>
                        ) : (
                          <span />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {isStudying && (
                <button
                  type="button"
                  onClick={() => {
                    onContinueFromCurrentFen();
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
