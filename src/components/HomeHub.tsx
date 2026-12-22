import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Dices,
  GraduationCap,
  Grid3X3,
  HelpCircle,
  History,
  Layers,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import chessCardImg from '../assets/images/game_card_chess.jpg';
import trucoCardImg from '../assets/images/game_card_truco.jpg';
import gamaoCardImg from '../assets/images/game_card_backgammon.jpg';
import quizCardImg from '../assets/images/game_card_quiz.jpg';
import sudokuCardImg from '../assets/images/game_card_sudoku.jpg';
import associationsCardImg from '../assets/images/game_card_associations.jpg';
import type { OnlineMatchRecord } from '../types/chess';
import type { TrucoOnlineMatchRecord } from '../types/truco';
import type { GamaoOnlineMatchRecord } from '../types/gamao';

interface HomeHubProps {
  userId?: string | null;
  chessActiveMovesCount: number;
  chessIsOver: boolean;
  trucoPlayerScore: number;
  trucoOpponentScore: number;
  trucoHandNumber: number;
  trucoIsOver: boolean;
  trucoHistoryCount: number;
  gamaoTurnNumber: number;
  gamaoPipWhite: number;
  gamaoPipBlack: number;
  gamaoIsOver: boolean;
  gamaoHistoryCount: number;
  quizThemeLabel: string;
  quizCurrentIndex: number;
  quizTotalQuestions: number;
  quizScore: number;
  quizIsOver: boolean;
  quizHistoryCount: number;
  sudokuDifficultyLabel: string;
  sudokuFilledCount: number;
  sudokuIsOver: boolean;
  sudokuHistoryCount: number;
  assocDifficultyLabel: string;
  assocCompletedCount: number;
  assocTotalCategories: number;
  assocIsOver: boolean;
  assocHistoryCount: number;
  chessOnlineMatches: OnlineMatchRecord[];
  trucoOnlineMatches: TrucoOnlineMatchRecord[];
  gamaoOnlineMatches: GamaoOnlineMatchRecord[];
  chessSavedCount: number;
  trucoSavedCount: number;
  gamaoSavedCount: number;
  quizSavedCount: number;
  sudokuSavedCount: number;
  assocSavedCount: number;
  onPlayChess: () => void;
  onLearnChess: () => void;
  onNewChess: () => void;
  onHistoryChess: () => void;
  onPlayTruco: () => void;
  onLearnTruco: () => void;
  onNewTruco: () => void;
  onHistoryTruco: () => void;
  onPlayGamao: () => void;
  onLearnGamao: () => void;
  onNewGamao: () => void;
  onHistoryGamao: () => void;
  onPlayQuiz: () => void;
  onLearnQuiz: () => void;
  onNewQuiz: () => void;
  onHistoryQuiz: () => void;
  onPlaySudoku: () => void;
  onLearnSudoku: () => void;
  onNewSudoku: () => void;
  onHistorySudoku: () => void;
  onPlayAssociations: () => void;
  onLearnAssociations: () => void;
  onNewAssociations: () => void;
  onHistoryAssociations: () => void;
  onOpenChessOnlineMatch: (match: OnlineMatchRecord) => void;
  onOpenTrucoOnlineMatch: (match: TrucoOnlineMatchRecord) => void;
  onOpenGamaoOnlineMatch: (match: GamaoOnlineMatchRecord) => void;
  onOpenAppModal: () => void;
}

export const HomeHub: React.FC<HomeHubProps> = ({
  userId,
  chessActiveMovesCount,
  chessIsOver,
  trucoPlayerScore,
  trucoOpponentScore,
  trucoHandNumber,
  trucoIsOver,
  trucoHistoryCount,
  gamaoTurnNumber,
  gamaoPipWhite,
  gamaoPipBlack,
  gamaoIsOver,
  gamaoHistoryCount,
  quizThemeLabel,
  quizCurrentIndex,
  quizTotalQuestions,
  quizScore,
  quizIsOver,
  quizHistoryCount,
  sudokuDifficultyLabel,
  sudokuFilledCount,
  sudokuIsOver,
  sudokuHistoryCount,
  assocDifficultyLabel,
  assocCompletedCount,
  assocTotalCategories,
  assocIsOver,
  assocHistoryCount,
  chessOnlineMatches,
  trucoOnlineMatches,
  gamaoOnlineMatches,
  chessSavedCount,
  trucoSavedCount,
  gamaoSavedCount,
  quizSavedCount,
  sudokuSavedCount,
  assocSavedCount,
  onPlayChess,
  onLearnChess,
  onNewChess,
  onHistoryChess,
  onPlayTruco,
  onLearnTruco,
  onNewTruco,
  onHistoryTruco,
  onPlayGamao,
  onLearnGamao,
  onNewGamao,
  onHistoryGamao,
  onPlayQuiz,
  onLearnQuiz,
  onNewQuiz,
  onHistoryQuiz,
  onPlaySudoku,
  onLearnSudoku,
  onNewSudoku,
  onHistorySudoku,
  onPlayAssociations,
  onLearnAssociations,
  onNewAssociations,
  onHistoryAssociations,
  onOpenChessOnlineMatch,
  onOpenTrucoOnlineMatch,
  onOpenGamaoOnlineMatch,
  onOpenAppModal,
}) => {
  const [chessImgFailed, setChessImgFailed] = useState(false);
  const [trucoImgFailed, setTrucoImgFailed] = useState(false);
  const [gamaoImgFailed, setGamaoImgFailed] = useState(false);
  const [quizImgFailed, setQuizImgFailed] = useState(false);
  const [sudokuImgFailed, setSudokuImgFailed] = useState(false);
  const [assocImgFailed, setAssocImgFailed] = useState(false);

  const hasOngoingChess = chessActiveMovesCount > 0 && !chessIsOver;
  const hasOngoingTruco = trucoHistoryCount > 0 && !trucoIsOver;
  const hasOngoingGamao = gamaoHistoryCount > 0 && !gamaoIsOver;
  const hasOngoingQuiz = quizHistoryCount > 0 && !quizIsOver;
  const hasOngoingSudoku = sudokuHistoryCount > 0 && !sudokuIsOver;
  const hasOngoingAssoc = assocHistoryCount > 0 && !assocIsOver;

  const activeChessRooms = chessOnlineMatches.filter((m) => m.status !== 'completed');
  const activeTrucoRooms = trucoOnlineMatches.filter((m) => m.status !== 'completed');
  const activeGamaoRooms = gamaoOnlineMatches.filter((m) => m.status !== 'completed');
  const totalOnlineActive =
    activeChessRooms.length + activeTrucoRooms.length + activeGamaoRooms.length;

  return (
    <main className="flex-1 w-full overflow-y-auto">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10 space-y-8 pb-16">
        {/* Editorial Intro Header */}
        <section className="max-w-2xl space-y-2.5">
          <div className="text-xs font-medium tracking-wide text-[#c89d54]">
            Salão de Jogos · iOS, Android e Web
          </div>
          <h1
            className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold leading-[1.12] tracking-tight text-[#f3f1ec]"
            style={{ textWrap: 'balance' }}
          >
            Escolha sua mesa e jogue com inteligência.
          </h1>
          <p className="text-sm sm:text-[15px] text-[#a8a49c] leading-relaxed">
            Xadrez, Truco Paulista, Gamão Clássico, Quiz Temático e Sudoku com níveis de Amador a
            Profissional, aprendizado passo a passo e estudo pós-jogo.
          </p>
        </section>

        {/* Primary Available Games Grid */}
        <section
          aria-label="Jogos disponíveis"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6 items-stretch"
        >
          {/* GAME CARD 1: XADREZ */}
          <article className="group bg-[#14171d] border border-white/10 hover:border-[#c89d54]/45 rounded-2xl overflow-hidden flex flex-col transition-colors duration-200 shadow-2xl">
            <button
              type="button"
              onClick={onPlayChess}
              className="relative w-full aspect-[16/9] overflow-hidden bg-[#191d26] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c89d54]"
            >
              {!chessImgFailed ? (
                <img
                  src={chessCardImg}
                  alt="Tabuleiro de xadrez clássico em nogueira e maple com peças Staunton"
                  referrerPolicy="no-referrer"
                  onError={() => setChessImgFailed(true)}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#231d17] via-[#171a22] to-[#0e1014]">
                  <span className="font-display text-3xl text-[#e5c482]">♔ ♛</span>
                  <span className="text-xs text-[#a8a49c] mt-1">Tabuleiro 8×8</span>
                </div>
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#14171d] via-[#14171d]/30 to-transparent"
              />
              <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-2">
                <div>
                  <div className="text-[11px] font-medium text-[#e5c482]">
                    Estratégia · Tabuleiro 8×8
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[#f3f1ec] leading-tight">
                    Xadrez Clássico
                  </h2>
                </div>
                {hasOngoingChess && (
                  <span className="text-[11px] font-mono-tabular text-emerald-300 font-semibold whitespace-nowrap shrink-0">
                    {chessActiveMovesCount} lances
                  </span>
                )}
              </div>
            </button>

            <div className="p-5 flex-1 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <p className="text-xs sm:text-[13px] text-[#c7c3ba] leading-relaxed">
                  Avaliação em tempo real, seta do melhor lance, 4 níveis de IA em worker dedicado
                  e gráfico pós-jogo lance a lance.
                </p>
                <div className="text-[11px] text-[#8f8c84] flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>Contra Computador</span>
                  <span aria-hidden="true">·</span>
                  <span>Modo Aprendizado</span>
                  <span aria-hidden="true">·</span>
                  <span>Online</span>
                  <span aria-hidden="true">·</span>
                  <span>Estudo PGN</span>
                </div>
              </div>

              <div className="pt-4 border-t border-white/8 space-y-2.5">
                <button
                  type="button"
                  onClick={onPlayChess}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs sm:text-sm font-semibold hover:bg-[#d8ae66] active:scale-[0.99] transition-all flex items-center justify-between cursor-pointer"
                >
                  <span>{hasOngoingChess ? 'Continuar Xadrez' : 'Jogar Xadrez'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onLearnChess}
                    className="min-h-[42px] px-2.5 rounded-xl bg-[#1a1e26] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-[#c89d54]" />
                    <span>Aprendizado</span>
                  </button>
                  <button
                    type="button"
                    onClick={onNewChess}
                    className="min-h-[42px] px-2.5 rounded-xl bg-[#1a1e26] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <Users className="w-3.5 h-3.5 text-[#c89d54]" />
                    <span>Nova / Online</span>
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* GAME CARD 2: TRUCO PAULISTA */}
          <article className="group bg-[#14171d] border border-white/10 hover:border-[#c89d54]/45 rounded-2xl overflow-hidden flex flex-col transition-colors duration-200 shadow-2xl">
            <button
              type="button"
              onClick={onPlayTruco}
              className="relative w-full aspect-[16/9] overflow-hidden bg-[#0c2d1f] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c89d54]"
            >
              {!trucoImgFailed ? (
                <img
                  src={trucoCardImg}
                  alt="Mesa de feltro verde com cartas de Truco Paulista iluminadas"
                  referrerPolicy="no-referrer"
                  onError={() => setTrucoImgFailed(true)}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0f3827] via-[#0c2d1f] to-[#0a1d15]">
                  <span className="font-display text-3xl text-[#e5c482]">4♣ A♠</span>
                  <span className="text-xs text-[#b9d4c4] mt-1">Mesa Paulista</span>
                </div>
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#14171d] via-[#14171d]/30 to-transparent"
              />
              <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-2">
                <div>
                  <div className="text-[11px] font-medium text-[#e5c482]">
                    Cartas · Queda de 12 Tentos
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[#f3f1ec] leading-tight">
                    Truco Paulista
                  </h2>
                </div>
                {hasOngoingTruco && (
                  <span className="text-[11px] font-mono-tabular text-emerald-300 font-semibold whitespace-nowrap shrink-0">
                    {trucoPlayerScore}×{trucoOpponentScore} · M{trucoHandNumber}
                  </span>
                )}
              </div>
            </button>

            <div className="p-5 flex-1 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <p className="text-xs sm:text-[13px] text-[#c7c3ba] leading-relaxed">
                  Vira dinâmica, Zap e manilhas, carta escondida, Mão de 11 e Mão de Ferro, com 5
                  passos guiados de ensino e reação tática ao vivo.
                </p>
                <div className="text-[11px] text-[#8f8c84] flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>5 Passos Guiados</span>
                  <span aria-hidden="true">·</span>
                  <span>Modo Aprendizado</span>
                  <span aria-hidden="true">·</span>
                  <span>Online</span>
                  <span aria-hidden="true">·</span>
                  <span>Local 2P</span>
                </div>
              </div>

              <div className="pt-4 border-t border-white/8 space-y-2.5">
                <button
                  type="button"
                  onClick={onPlayTruco}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs sm:text-sm font-semibold hover:bg-[#d8ae66] active:scale-[0.99] transition-all flex items-center justify-between cursor-pointer"
                >
                  <span>{hasOngoingTruco ? 'Continuar Truco' : 'Jogar Truco'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onLearnTruco}
                    className="min-h-[42px] px-2.5 rounded-xl bg-[#1a1e26] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-[#c89d54]" />
                    <span>Passos de Ensino</span>
                  </button>
                  <button
                    type="button"
                    onClick={onNewTruco}
                    className="min-h-[42px] px-2.5 rounded-xl bg-[#1a1e26] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <Users className="w-3.5 h-3.5 text-[#c89d54]" />
                    <span>Nova / Online</span>
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* GAME CARD 3: GAMÃO CLÁSSICO */}
          <article className="group bg-[#14171d] border border-white/10 hover:border-[#c89d54]/45 rounded-2xl overflow-hidden flex flex-col transition-colors duration-200 shadow-2xl">
            <button
              type="button"
              onClick={onPlayGamao}
              className="relative w-full aspect-[16/9] overflow-hidden bg-[#241812] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c89d54]"
            >
              {!gamaoImgFailed ? (
                <img
                  src={gamaoCardImg}
                  alt="Tabuleiro artesanal de gamão em nogueira e feltro esmeralda com pedras de marfim e dados"
                  referrerPolicy="no-referrer"
                  onError={() => setGamaoImgFailed(true)}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#2a1a12] via-[#122d21] to-[#0e1014]">
                  <Dices className="w-9 h-9 text-[#e5c482]" />
                  <span className="text-xs text-[#d6d2c9] mt-1">24 Casas</span>
                </div>
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#14171d] via-[#14171d]/30 to-transparent"
              />
              <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-2">
                <div>
                  <div className="text-[11px] font-medium text-[#e5c482]">
                    Dados & Corrida · 24 Casas
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[#f3f1ec] leading-tight">
                    Gamão Clássico
                  </h2>
                </div>
                {hasOngoingGamao && (
                  <span className="text-[11px] font-mono-tabular text-emerald-300 font-semibold whitespace-nowrap shrink-0">
                    T#{gamaoTurnNumber} · Pip {gamaoPipWhite}×{gamaoPipBlack}
                  </span>
                )}
              </div>
            </button>

            <div className="p-5 flex-1 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <p className="text-xs sm:text-[13px] text-[#c7c3ba] leading-relaxed">
                  Regras oficiais de duplas, barra, capturas e recolhimento, com Pip Count ao vivo, 5
                  passos guiados de ensino e melhor sequência destacada.
                </p>
                <div className="text-[11px] text-[#8f8c84] flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>5 Passos Guiados</span>
                  <span aria-hidden="true">·</span>
                  <span>Modo Aprendizado</span>
                  <span aria-hidden="true">·</span>
                  <span>Online</span>
                  <span aria-hidden="true">·</span>
                  <span>Pip Count</span>
                </div>
              </div>

              <div className="pt-4 border-t border-white/8 space-y-2.5">
                <button
                  type="button"
                  onClick={onPlayGamao}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs sm:text-sm font-semibold hover:bg-[#d8ae66] active:scale-[0.99] transition-all flex items-center justify-between cursor-pointer"
                >
                  <span>{hasOngoingGamao ? 'Continuar Gamão' : 'Jogar Gamão'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onLearnGamao}
                    className="min-h-[42px] px-2.5 rounded-xl bg-[#1a1e26] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-[#c89d54]" />
                    <span>Passos de Ensino</span>
                  </button>
                  <button
                    type="button"
                    onClick={onNewGamao}
                    className="min-h-[42px] px-2.5 rounded-xl bg-[#1a1e26] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <Users className="w-3.5 h-3.5 text-[#c89d54]" />
                    <span>Nova / Online</span>
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* GAME CARD 4: QUIZ TEMÁTICO */}
          <article className="group bg-[#14171d] border border-white/10 hover:border-[#c89d54]/45 rounded-2xl overflow-hidden flex flex-col transition-colors duration-200 shadow-2xl">
            <button
              type="button"
              onClick={onPlayQuiz}
              className="relative w-full aspect-[16/9] overflow-hidden bg-[#161a24] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c89d54]"
            >
              {!quizImgFailed ? (
                <img
                  src={quizCardImg}
                  alt="Palco editorial de quiz temático com globos, instrumentos musicais, bússola e ícones de conhecimento"
                  referrerPolicy="no-referrer"
                  onError={() => setQuizImgFailed(true)}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#1f2433] via-[#171c28] to-[#0e1014]">
                  <Sparkles className="w-9 h-9 text-[#e5c482]" />
                  <span className="text-xs text-[#d6d2c9] mt-1">16+ Temas & Livre</span>
                </div>
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#14171d] via-[#14171d]/30 to-transparent"
              />
              <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-2">
                <div>
                  <div className="text-[11px] font-medium text-[#e5c482]">
                    Desafios · 16+ Temas & Livre
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[#f3f1ec] leading-tight">
                    Quiz Temático
                  </h2>
                </div>
                {hasOngoingQuiz && (
                  <span className="text-[11px] font-mono-tabular text-emerald-300 font-semibold whitespace-nowrap shrink-0">
                    Q{Math.min(quizCurrentIndex + 1, quizTotalQuestions)}/{quizTotalQuestions} ·{' '}
                    {quizScore} pts
                  </span>
                )}
              </div>
            </button>

            <div className="p-5 flex-1 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <p className="text-xs sm:text-[13px] text-[#c7c3ba] leading-relaxed">
                  Geografia, Matemática, Música, Aviação, Dança, Personagens e mais 10 temas — além
                  de busca livre, criador próprio e explicações comentadas.
                </p>
                <div className="text-[11px] text-[#8f8c84] flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>{hasOngoingQuiz ? quizThemeLabel : '16+ Temas'}</span>
                  <span aria-hidden="true">·</span>
                  <span>Modo Aprendizado</span>
                  <span aria-hidden="true">·</span>
                  <span>Duelo 2P</span>
                  <span aria-hidden="true">·</span>
                  <span>Quiz Próprio</span>
                </div>
              </div>

              <div className="pt-4 border-t border-white/8 space-y-2.5">
                <button
                  type="button"
                  onClick={onPlayQuiz}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs sm:text-sm font-semibold hover:bg-[#d8ae66] active:scale-[0.99] transition-all flex items-center justify-between cursor-pointer"
                >
                  <span>{hasOngoingQuiz ? 'Continuar Quiz' : 'Jogar Quiz'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onLearnQuiz}
                    className="min-h-[42px] px-2.5 rounded-xl bg-[#1a1e26] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-[#c89d54]" />
                    <span>Passos de Ensino</span>
                  </button>
                  <button
                    type="button"
                    onClick={onNewQuiz}
                    className="min-h-[42px] px-2.5 rounded-xl bg-[#1a1e26] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#c89d54]" />
                    <span>Escolher Tema</span>
                  </button>
                </div>
              </div>
            </div>
          </article>
          {/* GAME CARD 5: SUDOKU */}
          <article className="group bg-[#14171d] border border-white/10 hover:border-[#c89d54]/45 rounded-2xl overflow-hidden flex flex-col transition-colors duration-200 shadow-2xl">
            <button
              type="button"
              onClick={onPlaySudoku}
              className="relative w-full aspect-[16/9] overflow-hidden bg-[#1a1612] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c89d54]"
            >
              {!sudokuImgFailed ? (
                <img
                  src={sudokuCardImg}
                  alt="Tabuleiro artesanal de Sudoku em nogueira e maple com peças numéricas de latão e marfim"
                  referrerPolicy="no-referrer"
                  onError={() => setSudokuImgFailed(true)}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#271f17] via-[#171a22] to-[#0e1014]">
                  <Grid3X3 className="w-9 h-9 text-[#e5c482]" />
                  <span className="text-xs text-[#d6d2c9] mt-1">Grade 9×9</span>
                </div>
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#14171d] via-[#14171d]/30 to-transparent"
              />
              <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-2">
                <div>
                  <div className="text-[11px] font-medium text-[#e5c482]">
                    Lógica · Amador a Profissional
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[#f3f1ec] leading-tight">
                    Sudoku Clássico
                  </h2>
                </div>
                {hasOngoingSudoku && (
                  <span className="text-[11px] font-mono-tabular text-emerald-300 font-semibold whitespace-nowrap shrink-0">
                    {sudokuDifficultyLabel} · {sudokuFilledCount}/81
                  </span>
                )}
              </div>
            </button>

            <div className="p-5 flex-1 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <p className="text-xs sm:text-[13px] text-[#c7c3ba] leading-relaxed">
                  Seis níveis de Amador até Profissional com solução única, notas a lápis,
                  auto-notas, dicas que explicam a técnica e 5 passos guiados de ensino.
                </p>
                <div className="text-[11px] text-[#8f8c84] flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>6 Níveis</span>
                  <span aria-hidden="true">·</span>
                  <span>Modo Aprendizado</span>
                  <span aria-hidden="true">·</span>
                  <span>Notas & Auto-notas</span>
                  <span aria-hidden="true">·</span>
                  <span>Dicas Lógicas</span>
                </div>
              </div>

              <div className="pt-4 border-t border-white/8 space-y-2.5">
                <button
                  type="button"
                  onClick={onPlaySudoku}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs sm:text-sm font-semibold hover:bg-[#d8ae66] active:scale-[0.99] transition-all flex items-center justify-between cursor-pointer"
                >
                  <span>{hasOngoingSudoku ? 'Continuar Sudoku' : 'Jogar Sudoku'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onLearnSudoku}
                    className="min-h-[42px] px-2.5 rounded-xl bg-[#1a1e26] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-[#c89d54]" />
                    <span>Passos de Ensino</span>
                  </button>
                  <button
                    type="button"
                    onClick={onNewSudoku}
                    className="min-h-[42px] px-2.5 rounded-xl bg-[#1a1e26] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#c89d54]" />
                    <span>Escolher Nível</span>
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* GAME CARD 6: ASSOCIAÇÕES SOLITÁRIO */}
          <article className="group bg-[#14171d] border border-white/10 hover:border-[#c89d54]/45 rounded-2xl overflow-hidden flex flex-col transition-colors duration-200 shadow-2xl">
            <button
              type="button"
              onClick={onPlayAssociations}
              className="relative w-full aspect-[16/9] overflow-hidden bg-[#161c19] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c89d54]"
            >
              {!assocImgFailed ? (
                <img
                  src={associationsCardImg}
                  alt="Cartas artesanais de Associações Solitário organizadas em colunas sobre mesa de nogueira com coroas douradas"
                  referrerPolicy="no-referrer"
                  onError={() => setAssocImgFailed(true)}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#162b22] via-[#171a22] to-[#0e1014]">
                  <Layers className="w-9 h-9 text-[#e5c482]" />
                  <span className="text-xs text-[#d6d2c9] mt-1">Paciência de Palavras</span>
                </div>
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#14171d] via-[#14171d]/30 to-transparent"
              />
              <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-2">
                <div>
                  <div className="text-[11px] font-medium text-[#e5c482]">
                    Paciência · Palavras e Categorias
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[#f3f1ec] leading-tight">
                    Associações Solitário
                  </h2>
                </div>
                {hasOngoingAssoc && (
                  <span className="text-[11px] font-mono-tabular text-emerald-300 font-semibold whitespace-nowrap shrink-0">
                    {assocDifficultyLabel} · {assocCompletedCount}/{assocTotalCategories}
                  </span>
                )}
              </div>
            </button>

            <div className="p-5 flex-1 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <p className="text-xs sm:text-[13px] text-[#c7c3ba] leading-relaxed">
                  Combine lógica de paciência com associação de ideias: ancore as cartas
                  com coroa, agrupe palavras por tema, libere o monte e conclua todas as categorias.
                </p>
                <div className="text-[11px] text-[#8f8c84] flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>6 Níveis</span>
                  <span aria-hidden="true">·</span>
                  <span>5 Pacotes Temáticos</span>
                  <span aria-hidden="true">·</span>
                  <span>37 Categorias</span>
                  <span aria-hidden="true">·</span>
                  <span>Dicas Guiadas</span>
                </div>
              </div>

              <div className="pt-4 border-t border-white/8 space-y-2.5">
                <button
                  type="button"
                  onClick={onPlayAssociations}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs sm:text-sm font-semibold hover:bg-[#d8ae66] active:scale-[0.99] transition-all flex items-center justify-between cursor-pointer"
                >
                  <span>{hasOngoingAssoc ? 'Continuar Associações' : 'Jogar Associações'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onLearnAssociations}
                    className="min-h-[42px] px-2.5 rounded-xl bg-[#1a1e26] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-[#c89d54]" />
                    <span>Passos de Ensino</span>
                  </button>
                  <button
                    type="button"
                    onClick={onNewAssociations}
                    className="min-h-[42px] px-2.5 rounded-xl bg-[#1a1e26] border border-white/10 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#c89d54]" />
                    <span>Escolher Tema</span>
                  </button>
                </div>
              </div>
            </div>
          </article>
        </section>

        {/* Active Online Matches Strip (Shown whenever user has live rooms) */}
        {totalOnlineActive > 0 && (
          <section className="bg-[#14171d] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#f3f1ec]">
                Salas Online em Andamento
              </h2>
              <span className="text-xs font-mono-tabular text-[#a8a49c]">
                {totalOnlineActive} {totalOnlineActive === 1 ? 'mesa ativa' : 'mesas ativas'}
              </span>
            </div>

            <div className="divide-y divide-white/8">
              {activeChessRooms.map((m) => {
                const isMyTurn =
                  m.status === 'active' &&
                  ((m.turn === 'w' && m.whitePlayerId === userId) ||
                    (m.turn === 'b' && m.blackPlayerId === userId));
                return (
                  <div
                    key={m.id}
                    className="py-3 flex items-center justify-between gap-3 first:pt-1 last:pb-1"
                  >
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-medium text-[#f3f1ec] truncate">
                        Xadrez · {m.whitePlayerName} vs {m.blackPlayerName}
                      </div>
                      <div className="text-[11px] text-[#9d9a92] mt-0.5 flex items-center gap-2">
                        <span className="font-mono-tabular">{m.inviteCode}</span>
                        <span aria-hidden="true">·</span>
                        <span className={isMyTurn ? 'text-emerald-300 font-semibold' : ''}>
                          {m.status === 'waiting'
                            ? 'Aguardando amigo'
                            : isMyTurn
                              ? 'Sua vez de jogar'
                              : 'Vez do adversário'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenChessOnlineMatch(m)}
                      className="min-h-[40px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Retomar
                    </button>
                  </div>
                );
              })}

              {activeTrucoRooms.map((m) => {
                const myRole = m.hostId === userId ? 'host' : 'guest';
                const isMyTurn = m.status === 'active' && m.turn === myRole;
                return (
                  <div
                    key={m.id}
                    className="py-3 flex items-center justify-between gap-3 first:pt-1 last:pb-1"
                  >
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-medium text-[#f3f1ec] truncate">
                        Truco · {m.hostName} ({m.hostScore}) × ({m.guestScore}){' '}
                        {m.guestName || 'Aguardando amigo'}
                      </div>
                      <div className="text-[11px] text-[#9d9a92] mt-0.5 flex items-center gap-2">
                        <span className="font-mono-tabular">{m.inviteCode}</span>
                        <span aria-hidden="true">·</span>
                        <span className={isMyTurn ? 'text-emerald-300 font-semibold' : ''}>
                          {m.status === 'waiting'
                            ? 'Aguardando amigo'
                            : isMyTurn
                              ? 'Sua vez de agir'
                              : 'Vez do adversário'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenTrucoOnlineMatch(m)}
                      className="min-h-[40px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Retomar
                    </button>
                  </div>
                );
              })}

              {activeGamaoRooms.map((m) => {
                const myRole = m.hostId === userId ? 'host' : 'guest';
                const isMyTurn = m.status === 'active' && m.turn === myRole;
                return (
                  <div
                    key={m.id}
                    className="py-3 flex items-center justify-between gap-3 first:pt-1 last:pb-1"
                  >
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-medium text-[#f3f1ec] truncate">
                        Gamão · {m.hostName} (Pip {m.hostPip}) × (Pip {m.guestPip}){' '}
                        {m.guestName || 'Aguardando amigo'}
                      </div>
                      <div className="text-[11px] text-[#9d9a92] mt-0.5 flex items-center gap-2">
                        <span className="font-mono-tabular">{m.inviteCode}</span>
                        <span aria-hidden="true">·</span>
                        <span className={isMyTurn ? 'text-emerald-300 font-semibold' : ''}>
                          {m.status === 'waiting'
                            ? 'Aguardando amigo'
                            : isMyTurn
                              ? 'Sua vez de rolar'
                              : 'Vez do adversário'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenGamaoOnlineMatch(m)}
                      className="min-h-[40px] px-4 rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Retomar
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Bottom 6-Item Utility Strip (3x2 on desktop, Zero Dead Clicks) */}
        <section
          aria-label="Recursos e acesso rápido"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-2 border-t border-white/10"
        >
          <button
            type="button"
            onClick={onHistoryChess}
            className="text-left p-4 rounded-2xl bg-[#14171d] border border-white/10 hover:border-white/25 transition-colors flex items-start gap-3 cursor-pointer"
          >
            <History className="w-4 h-4 text-[#c89d54] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#f3f1ec]">
                Histórico de Xadrez
              </div>
              <div className="text-[11px] text-[#9d9a92] mt-1 leading-relaxed">
                {chessSavedCount > 0
                  ? `${chessSavedCount} partida(s) salva(s) para revisão.`
                  : 'Salve na nuvem e estude cada lance.'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onHistoryTruco}
            className="text-left p-4 rounded-2xl bg-[#14171d] border border-white/10 hover:border-white/25 transition-colors flex items-start gap-3 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#c89d54] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#f3f1ec]">
                Histórico de Truco
              </div>
              <div className="text-[11px] text-[#9d9a92] mt-1 leading-relaxed">
                {trucoSavedCount > 0
                  ? `${trucoSavedCount} queda(s) salva(s) com gráfico.`
                  : 'Reveja mãos e continue de qualquer ponto.'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onHistoryGamao}
            className="text-left p-4 rounded-2xl bg-[#14171d] border border-white/10 hover:border-white/25 transition-colors flex items-start gap-3 cursor-pointer"
          >
            <Dices className="w-4 h-4 text-[#c89d54] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#f3f1ec]">
                Histórico de Gamão
              </div>
              <div className="text-[11px] text-[#9d9a92] mt-1 leading-relaxed">
                {gamaoSavedCount > 0
                  ? `${gamaoSavedCount} partida(s) com análise de turnos.`
                  : 'Estude capturas, primes e corrida de pips.'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onHistoryQuiz}
            className="text-left p-4 rounded-2xl bg-[#14171d] border border-white/10 hover:border-white/25 transition-colors flex items-start gap-3 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-[#c89d54] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#f3f1ec]">
                Histórico de Quiz
              </div>
              <div className="text-[11px] text-[#9d9a92] mt-1 leading-relaxed">
                {quizSavedCount > 0
                  ? `${quizSavedCount} rodada(s) salva(s) com explicações.`
                  : 'Reveja respostas e acertos por tema.'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onHistorySudoku}
            className="text-left p-4 rounded-2xl bg-[#14171d] border border-white/10 hover:border-white/25 transition-colors flex items-start gap-3 cursor-pointer"
          >
            <Grid3X3 className="w-4 h-4 text-[#c89d54] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#f3f1ec]">
                Histórico de Sudoku
              </div>
              <div className="text-[11px] text-[#9d9a92] mt-1 leading-relaxed">
                {sudokuSavedCount > 0
                  ? `${sudokuSavedCount} grade(s) salva(s) com análise lógica.`
                  : 'Retome grades ou estude suas jogadas.'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onHistoryAssociations}
            className="text-left p-4 rounded-2xl bg-[#14171d] border border-white/10 hover:border-white/25 transition-colors flex items-start gap-3 cursor-pointer"
          >
            <Layers className="w-4 h-4 text-[#c89d54] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#f3f1ec]">
                Histórico de Associações
              </div>
              <div className="text-[11px] text-[#9d9a92] mt-1 leading-relaxed">
                {assocSavedCount > 0
                  ? `${assocSavedCount} partida(s) salva(s) para revisão.`
                  : 'Retome mesas ou reveja cada associação.'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenAppModal}
            className="text-left p-4 rounded-2xl bg-[#14171d] border border-white/10 hover:border-white/25 transition-colors flex items-start gap-3 cursor-pointer sm:col-span-2 lg:col-span-3"
          >
            <Smartphone className="w-4 h-4 text-[#c89d54] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#f3f1ec]">
                App iOS e Android
              </div>
              <div className="text-[11px] text-[#9d9a92] mt-1 leading-relaxed">
                Instale no celular ou baixe os projetos nativos para jogar offline em qualquer lugar.
              </div>
            </div>
          </button>
        </section>
      </div>
    </main>
  );
};
