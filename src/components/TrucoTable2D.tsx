import React, { useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  GraduationCap,
  History,
  Lightbulb,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  TrucoGameState,
  TrucoMode,
  TrucoRecommendation,
  TrucoSide,
} from '../types/truco';
import {
  canAskTruco,
  getActiveActor,
  getNextStake,
  otherSide,
  stakeLabelPt,
} from '../services/trucoEngine';
import { TrucoCardView } from './TrucoCardView';

interface TrucoTable2DProps {
  gameState: TrucoGameState;
  mode: TrucoMode;
  mySide: TrucoSide;
  myName: string;
  opponentName: string;
  isAiThinking: boolean;
  isOnlineWaiting: boolean;
  isStudying: boolean;
  showingHint: boolean;
  recommendation: TrucoRecommendation | null;
  canUndo: boolean;
  soundEnabled: boolean;
  onPlayCard: (cardId: string, hidden: boolean) => void;
  onAskTruco: () => void;
  onRespondBet: (decision: 'accept' | 'raise' | 'fold') => void;
  onRespondMao11: (decision: 'accept' | 'fold') => void;
  onUndo: () => void;
  onToggleHint: () => void;
  onNewGame: () => void;
  onOpenHistory: () => void;
  onOpenLessons: () => void;
  onToggleSound: () => void;
  onRematch: () => void;
}

export const TrucoTable2D: React.FC<TrucoTable2DProps> = ({
  gameState,
  mode,
  mySide,
  myName,
  opponentName,
  isAiThinking,
  isOnlineWaiting,
  isStudying,
  showingHint,
  recommendation,
  canUndo,
  soundEnabled,
  onPlayCard,
  onAskTruco,
  onRespondBet,
  onRespondMao11,
  onUndo,
  onToggleHint,
  onNewGame,
  onOpenHistory,
  onOpenLessons,
  onToggleSound,
  onRematch,
}) => {
  const [playHiddenMode, setPlayHiddenMode] = useState(false);
  const [localPrivacyGateSide, setLocalPrivacyGateSide] = useState<TrucoSide | null>(null);

  const activeActor = getActiveActor(gameState);

  // Reset facedown toggle on new round/hand
  useEffect(() => {
    if (gameState.roundNumber === 1) {
      setPlayHiddenMode(false);
    }
  }, [gameState.roundNumber, gameState.handNumber]);

  // Privacy hand-off guard for 2-player Local Truco
  useEffect(() => {
    if (mode === 'local' && !isStudying && !gameState.matchWinner) {
      setLocalPrivacyGateSide(activeActor);
    } else {
      setLocalPrivacyGateSide(null);
    }
  }, [mode, activeActor, isStudying, gameState.matchWinner]);

  const oppSide = otherSide(mySide);
  const bottomSide: TrucoSide = mode === 'local' && !isStudying ? activeActor : mySide;
  const topSide: TrucoSide = otherSide(bottomSide);

  const bottomHand = bottomSide === 'player' ? gameState.playerHand : gameState.opponentHand;
  const topHand = topSide === 'player' ? gameState.playerHand : gameState.opponentHand;

  const bottomScore = bottomSide === 'player' ? gameState.playerScore : gameState.opponentScore;
  const topScore = topSide === 'player' ? gameState.playerScore : gameState.opponentScore;

  const bottomLabel =
    mode === 'local'
      ? bottomSide === 'player'
        ? 'Jogador 1'
        : 'Jogador 2'
      : myName;
  const topLabel =
    mode === 'local'
      ? topSide === 'player'
        ? 'Jogador 1'
        : 'Jogador 2'
      : opponentName;

  const canHumanAct =
    !isStudying &&
    !gameState.matchWinner &&
    !isAiThinking &&
    !(mode === 'online' && isOnlineWaiting) &&
    (mode === 'local' || activeActor === mySide);

  const canPlayCardNow =
    canHumanAct && !gameState.pendingBet && !gameState.pendingMaoDe11;

  const canHideToggle =
    canPlayCardNow && gameState.roundNumber >= 2 && !gameState.isMaoDeFerro;

  const askTrucoAvailable =
    canHumanAct && canAskTruco(gameState, bottomSide);

  const nextRaiseStake = getNextStake(gameState.stake);
  const askTrucoLabel =
    nextRaiseStake === 3
      ? 'Pedir Truco!'
      : nextRaiseStake === 6
        ? 'Pedir Seis!'
        : nextRaiseStake === 9
          ? 'Pedir Nove!'
          : 'Pedir Doze!';

  const pendingBetForViewer =
    !isStudying &&
    !gameState.matchWinner &&
    gameState.pendingBet &&
    gameState.pendingBet.to === bottomSide
      ? gameState.pendingBet
      : null;

  const pendingMao11ForViewer =
    !isStudying &&
    !gameState.matchWinner &&
    gameState.pendingMaoDe11 === bottomSide;

  const waitingResponseFromOpponent =
    !isStudying &&
    !gameState.matchWinner &&
    ((gameState.pendingBet && gameState.pendingBet.to !== bottomSide) ||
      (gameState.pendingMaoDe11 && gameState.pendingMaoDe11 !== bottomSide));

  const nextBetRaise =
    pendingBetForViewer ? getNextStake(pendingBetForViewer.targetStake) : null;

  const isAskTrucoRecommended =
    showingHint &&
    recommendation &&
    (recommendation.actionType === 'ask_truco' || recommendation.actionType === 'raise_bet');

  const roundResultLabel = (winner: TrucoSide | 'tie' | undefined) => {
    if (!winner) return 'Pendente';
    if (winner === 'tie') return 'Melou';
    return winner === bottomSide ? 'Nossa' : 'Deles';
  };

  return (
    <div className="w-full flex flex-col items-center">
      {/* Main Truco Felt Arena */}
      <div className="w-full rounded-2xl border border-[#c89d54]/25 bg-gradient-to-b from-[#0f3827] via-[#0c2d1f] to-[#0a2319] shadow-2xl p-3 sm:p-4 space-y-3">
        {/* Top Scoreboard Bar (Nós x Eles + Tentos + Rodadas) */}
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/12">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[11px] text-[#b9d4c4] font-medium truncate max-w-[74px]">
                {bottomLabel}
              </span>
              <span className="font-mono-tabular text-lg sm:text-xl font-bold text-[#f3f1ec]">
                {bottomScore}
              </span>
            </div>
            <span className="text-xs text-[#89a996]">×</span>
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono-tabular text-lg sm:text-xl font-bold text-[#e5c482]">
                {topScore}
              </span>
              <span className="text-[11px] text-[#b9d4c4] font-medium truncate max-w-[74px]">
                {topLabel}
              </span>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-xs font-semibold text-[#e5c482] font-mono-tabular">
              {gameState.isMaoDeFerro
                ? 'Mão de Ferro'
                : stakeLabelPt(gameState.stake)}
            </div>
            <div className="text-[10px] text-[#b9d4c4]">
              Mão #{gameState.handNumber} · Rodada {gameState.roundNumber}/3
            </div>
          </div>
        </div>

        {/* Completed Round Strip (Explicit Text Labels) */}
        <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
          {[1, 2, 3].map((rNum) => {
            const rec = gameState.completedRounds[rNum - 1];
            const isCurrent = !rec && gameState.roundNumber === rNum && !gameState.matchWinner;
            return (
              <div
                key={rNum}
                className={`py-1 px-2 rounded-lg border ${
                  rec
                    ? rec.winner === bottomSide
                      ? 'bg-emerald-500/18 border-emerald-400/35 text-emerald-200'
                      : rec.winner === 'tie'
                        ? 'bg-amber-500/15 border-amber-400/30 text-amber-200'
                        : 'bg-rose-500/15 border-rose-400/30 text-rose-200'
                    : isCurrent
                      ? 'bg-white/10 border-[#c89d54]/45 text-[#f3f1ec]'
                      : 'bg-black/20 border-white/8 text-[#89a996]'
                }`}
              >
                <span className="font-mono-tabular">R{rNum}: </span>
                <span className="font-medium">
                  {rec ? roundResultLabel(rec.winner) : isCurrent ? 'Atual' : '—'}
                </span>
              </div>
            );
          })}
        </div>

        {/* Opponent Hand (Top) */}
        <div className="flex flex-col items-center gap-1.5 pt-1">
          <div className="flex items-center justify-center gap-2 min-h-[78px] sm:min-h-[84px]">
            {topHand.length === 0 ? (
              <span className="text-xs text-[#89a996]">Sem cartas na mão</span>
            ) : (
              topHand.map((c) => (
                <TrucoCardView
                  key={c.id}
                  card={c}
                  manilhaRank={gameState.manilhaRank}
                  faceDown={!isStudying}
                  size="sm"
                />
              ))
            )}
          </div>
        </div>

        {/* Center Felt Zone: Vira + Played Table Cards */}
        <div className="rounded-xl bg-black/22 border border-white/10 p-3 sm:p-4 flex items-center justify-between gap-3 min-h-[138px] sm:min-h-[154px]">
          {/* Vira + Manilha Legend */}
          <div className="flex flex-col items-center shrink-0">
            <TrucoCardView
              card={gameState.vira}
              size="sm"
              subtitle={`Manilha: ${gameState.manilhaRank}`}
            />
          </div>

          {/* Active Table Battle Cards */}
          <div className="flex-1 flex flex-col items-center justify-center gap-2">
            {gameState.currentRoundCards.length === 0 ? (
              <div className="text-center space-y-1 px-2">
                {gameState.lastHandSummary ? (
                  <>
                    <div className="text-xs font-semibold text-[#e5c482]">
                      {gameState.lastHandSummary.winner === bottomSide
                        ? `Você levou +${gameState.lastHandSummary.pointsAwarded} tento(s)!`
                        : `${topLabel} levou +${gameState.lastHandSummary.pointsAwarded} tento(s)`}
                    </div>
                    <div className="text-[11px] text-[#b9d4c4]">
                      {gameState.lastHandSummary.reason}
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-[#b9d4c4]">
                    {isOnlineWaiting
                      ? 'Aguardando amigo entrar na sala...'
                      : 'Mesa limpa — escolha uma carta abaixo'}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-center gap-4 sm:gap-6">
                {gameState.currentRoundCards.map((pc, idx) => (
                  <TrucoCardView
                    key={`${pc.side}_${pc.card.id}_${idx}`}
                    card={pc.card}
                    manilhaRank={gameState.manilhaRank}
                    faceDown={pc.hidden}
                    hiddenPlayBadge={pc.hidden}
                    size="md"
                    subtitle={pc.side === bottomSide ? bottomLabel : topLabel}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Match Winner Banner */}
        {gameState.matchWinner && (
          <div className="rounded-xl bg-[#14171d] border border-[#c89d54]/50 p-3.5 text-center space-y-2.5">
            <div className="text-sm font-semibold text-[#f3f1ec]">
              {gameState.matchWinner === mySide
                ? 'Vitória na queda de 12 tentos!'
                : `${opponentName} fechou os 12 tentos`}
            </div>
            <div className="text-xs text-[#a8a49c]">{gameState.resultReason}</div>
            {mode !== 'online' && !isStudying && (
              <button
                type="button"
                onClick={onRematch}
                className="min-h-[44px] px-5 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] cursor-pointer"
              >
                Jogar Nova Queda
              </button>
            )}
          </div>
        )}

        {/* Pending Truco / Seis / Nove / Doze Call Prompt */}
        {pendingBetForViewer && (
          <div className="rounded-xl bg-[#14171d] border border-[#c89d54]/60 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-semibold text-[#f3f1ec]">
                {topLabel} pediu{' '}
                {pendingBetForViewer.targetStake === 3
                  ? 'TRUCO!'
                  : pendingBetForViewer.targetStake === 6
                    ? 'SEIS!'
                    : pendingBetForViewer.targetStake === 9
                      ? 'NOVE!'
                      : 'DOZE!'}
              </span>
              <span className="text-[11px] font-mono-tabular text-[#e5c482]">
                Vale {pendingBetForViewer.targetStake} tentos
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onRespondBet('accept')}
                className={`min-h-[44px] rounded-xl bg-emerald-500 text-[#0e1014] text-xs font-semibold hover:bg-emerald-400 cursor-pointer ${
                  showingHint && recommendation?.actionType === 'accept_bet'
                    ? 'ring-2 ring-white'
                    : ''
                }`}
              >
                Aceitar
              </button>
              <button
                type="button"
                disabled={!nextBetRaise}
                onClick={() => onRespondBet('raise')}
                className={`min-h-[44px] rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer ${
                  showingHint && recommendation?.actionType === 'raise_bet'
                    ? 'ring-2 ring-white'
                    : ''
                }`}
              >
                {nextBetRaise ? `Pedir ${nextBetRaise}` : 'Máximo'}
              </button>
              <button
                type="button"
                onClick={() => onRespondBet('fold')}
                className={`min-h-[44px] rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-semibold hover:bg-rose-500/30 cursor-pointer ${
                  showingHint && recommendation?.actionType === 'fold_bet'
                    ? 'ring-2 ring-emerald-400'
                    : ''
                }`}
              >
                Correr
              </button>
            </div>
          </div>
        )}

        {/* Pending Mão de 11 Prompt */}
        {pendingMao11ForViewer && (
          <div className="rounded-xl bg-[#14171d] border border-[#c89d54]/60 p-3 space-y-2.5">
            <div className="text-xs sm:text-sm font-semibold text-[#f3f1ec]">
              Mão de 11! Você está a 1 ponto da vitória.
            </div>
            <p className="text-[11px] text-[#a8a49c]">
              Olhe suas cartas abaixo. Aceitar vale 3 tentos; correr cede apenas 1 tento ao adversário.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onRespondMao11('accept')}
                className={`min-h-[44px] rounded-xl bg-emerald-500 text-[#0e1014] text-xs font-semibold hover:bg-emerald-400 cursor-pointer ${
                  showingHint && recommendation?.actionType === 'accept_11'
                    ? 'ring-2 ring-white'
                    : ''
                }`}
              >
                Aceitar (valendo 3)
              </button>
              <button
                type="button"
                onClick={() => onRespondMao11('fold')}
                className={`min-h-[44px] rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-semibold hover:bg-rose-500/30 cursor-pointer ${
                  showingHint && recommendation?.actionType === 'fold_11'
                    ? 'ring-2 ring-emerald-400'
                    : ''
                }`}
              >
                Correr (cede 1)
              </button>
            </div>
          </div>
        )}

        {waitingResponseFromOpponent && (
          <div className="rounded-xl bg-[#14171d]/90 border border-white/12 p-2.5 text-center text-xs text-[#e5c482]">
            Aguardando resposta de {topLabel}...
          </div>
        )}

        {/* Bottom Player Hand */}
        {localPrivacyGateSide ? (
          <div className="rounded-xl bg-[#14171d] border border-[#c89d54]/45 p-5 text-center space-y-3">
            <div className="text-xs sm:text-sm font-semibold text-[#f3f1ec]">
              Passe o dispositivo para {bottomLabel}
            </div>
            <p className="text-[11px] text-[#a8a49c]">
              As cartas ficam ocultas durante a troca de jogador para manter o jogo justo.
            </p>
            <button
              type="button"
              onClick={() => setLocalPrivacyGateSide(null)}
              className="min-h-[46px] px-6 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] cursor-pointer"
            >
              Revelar Cartas de {bottomLabel}
            </button>
          </div>
        ) : (
          <div className="space-y-2.5 pt-1">
            {gameState.isMaoDeFerro && !gameState.matchWinner && (
              <div className="text-center text-[11px] text-[#e5c482] font-medium">
                11×11 Mão de Ferro — Cartas jogadas no escuro!
              </div>
            )}
            <div className="flex items-center justify-center gap-2.5 sm:gap-3.5 min-h-[118px] sm:min-h-[132px]">
              {bottomHand.map((card) => {
                const isSuggested =
                  showingHint &&
                  recommendation?.actionType === 'play_card' &&
                  recommendation.cardId === card.id;
                const forceFaceDown = gameState.isMaoDeFerro && !isStudying;
                return (
                  <TrucoCardView
                    key={card.id}
                    card={card}
                    manilhaRank={gameState.manilhaRank}
                    faceDown={forceFaceDown}
                    size="lg"
                    highlighted={Boolean(isSuggested)}
                    disabled={!canPlayCardNow}
                    onClick={() =>
                      onPlayCard(
                        card.id,
                        gameState.isMaoDeFerro
                          ? true
                          : isSuggested && recommendation?.playHidden
                            ? true
                            : playHiddenMode
                      )
                    }
                  />
                );
              })}
            </div>

            {/* Direct Table Action Row (Hide Card + Pedir Truco) */}
            {!gameState.matchWinner && !isStudying && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  disabled={!canHideToggle}
                  onClick={() => setPlayHiddenMode((v) => !v)}
                  className={`min-h-[44px] px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                    playHiddenMode
                      ? 'bg-white/15 border-[#c89d54] text-[#f3f1ec]'
                      : 'bg-[#14171d] border-white/12 text-[#d6d2c9] hover:bg-white/10'
                  }`}
                >
                  {playHiddenMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  <span>{playHiddenMode ? 'Carta Fechada' : 'Esconder Carta'}</span>
                </button>

                <button
                  type="button"
                  disabled={!askTrucoAvailable}
                  onClick={onAskTruco}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center whitespace-nowrap transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                    isAskTrucoRecommended
                      ? 'bg-emerald-500 text-[#0e1014] ring-2 ring-white'
                      : 'bg-[#c89d54] text-[#0e1014] hover:bg-[#d8ae66]'
                  }`}
                >
                  {askTrucoLabel}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Desktop Inline Truco Action Bar (mirrors Chess BottomDock) */}
      <div className="hidden lg:flex items-center justify-between gap-2 w-full pt-2.5">
        <button
          type="button"
          onClick={onOpenLessons}
          className="min-h-[40px] px-3 rounded-xl bg-[#14171d] border border-white/10 text-xs font-medium text-[#e5c482] hover:bg-white/10 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <GraduationCap className="w-4 h-4" />
          <span>Aprender Truco (Passos)</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="min-h-[40px] px-3 rounded-xl bg-[#14171d] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Desfazer</span>
          </button>

          <button
            type="button"
            onClick={onToggleHint}
            className={`min-h-[40px] px-3 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              showingHint
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                : 'bg-[#14171d] border-white/10 text-[#f3f1ec] hover:bg-white/10'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>Melhor Jogada</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#14171d] border border-white/10 text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-[#8f8c84]" />}
          </button>

          <button
            type="button"
            onClick={onNewGame}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nova</span>
          </button>
        </div>
      </div>

      {/* Mobile Fixed Thumb-Zone Bottom Bar for Truco */}
      <nav
        aria-label="Controles móveis do Truco"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 min-h-15 pb-safe bg-[#111319] border-t border-white/12 grid grid-cols-5 items-center px-1"
      >
        <button
          type="button"
          onClick={onNewGame}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[#e5c482] active:scale-95 transition-transform cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          <span className="text-[10px] font-medium">Nova</span>
        </button>

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[#d6d2c9] disabled:opacity-35 active:scale-95 transition-transform cursor-pointer"
        >
          <RotateCcw className="w-5 h-5" />
          <span className="text-[10px] font-medium">Desfazer</span>
        </button>

        <button
          type="button"
          onClick={onToggleHint}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform cursor-pointer ${
            showingHint ? 'text-emerald-300' : 'text-[#d6d2c9]'
          }`}
        >
          <Lightbulb className="w-5 h-5" />
          <span className="text-[10px] font-medium">Analisar</span>
        </button>

        <button
          type="button"
          onClick={onOpenLessons}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[#d6d2c9] active:scale-95 transition-transform cursor-pointer"
        >
          <GraduationCap className="w-5 h-5" />
          <span className="text-[10px] font-medium">Passos</span>
        </button>

        <button
          type="button"
          onClick={onOpenHistory}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[#d6d2c9] active:scale-95 transition-transform cursor-pointer"
        >
          <History className="w-5 h-5" />
          <span className="text-[10px] font-medium">Partidas</span>
        </button>
      </nav>
    </div>
  );
};
