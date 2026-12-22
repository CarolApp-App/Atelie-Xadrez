import React, { useState } from 'react';
import { Bell, LogIn, LogOut } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { TurnNotificationItem } from '../types/chess';
import { PWAInstallButton } from './AndroidAppModal';

interface TopBarProps {
  user: User | null;
  authReady: boolean;
  activeGame: 'home' | 'chess' | 'truco' | 'gamao' | 'quiz' | 'sudoku' | 'associations';
  activeTab: 'play' | 'matches' | 'learn';
  notifications: TurnNotificationItem[];
  browserNotifPermission: NotificationPermission | 'unsupported';
  onSelectGame: (game: 'home' | 'chess' | 'truco' | 'gamao' | 'quiz' | 'sudoku' | 'associations') => void;
  onSelectTab: (tab: 'play' | 'matches' | 'learn') => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onEnableBrowserNotifications: () => void;
  onOpenMatchFromNotif: (matchId: string, gameType?: 'chess' | 'truco' | 'gamao') => void;
  onClearNotifications: () => void;
  onOpenAndroidModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  user,
  authReady,
  activeGame,
  activeTab,
  notifications,
  browserNotifPermission,
  onSelectGame,
  onSelectTab,
  onSignIn,
  onSignOut,
  onEnableBrowserNotifications,
  onOpenMatchFromNotif,
  onClearNotifications,
  onOpenAndroidModal,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="shrink-0 z-30 min-h-13 md:min-h-14 pt-safe px-3.5 md:px-6 flex items-center justify-between gap-4 md:gap-8 bg-[#0e1014] border-b border-white/10">
      {/* Zone 1: Brand wordmark */}
      <button
        type="button"
        onClick={() => {
          onSelectGame('home');
          onSelectTab('play');
        }}
        className="font-display text-xl md:text-2xl font-semibold tracking-tight text-[#f3f1ec] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#e5c482] transition-colors"
      >
        Atelier Jogos
      </button>

      {/* Zone 2: Concise navigation links (single-line items) */}
      <nav className="hidden md:flex items-center gap-3 lg:gap-4.5 text-sm font-medium">
        <button
          type="button"
          onClick={() => {
            onSelectGame('home');
            onSelectTab('play');
          }}
          className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
            activeGame === 'home' && activeTab === 'play'
              ? 'text-[#f3f1ec] border-[#c89d54]'
              : 'text-[#9d9a92] border-transparent hover:text-[#f3f1ec]'
          }`}
        >
          Início
        </button>
        <button
          type="button"
          onClick={() => {
            onSelectGame('chess');
            onSelectTab('play');
          }}
          className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
            activeGame === 'chess' && activeTab === 'play'
              ? 'text-[#f3f1ec] border-[#c89d54]'
              : activeGame === 'chess'
                ? 'text-[#e5c482] border-transparent hover:text-[#f3f1ec]'
                : 'text-[#9d9a92] border-transparent hover:text-[#f3f1ec]'
          }`}
        >
          Xadrez
        </button>
        <button
          type="button"
          onClick={() => {
            onSelectGame('truco');
            onSelectTab('play');
          }}
          className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
            activeGame === 'truco' && activeTab === 'play'
              ? 'text-[#f3f1ec] border-[#c89d54]'
              : activeGame === 'truco'
                ? 'text-[#e5c482] border-transparent hover:text-[#f3f1ec]'
                : 'text-[#9d9a92] border-transparent hover:text-[#f3f1ec]'
          }`}
        >
          Truco
        </button>
        <button
          type="button"
          onClick={() => {
            onSelectGame('gamao');
            onSelectTab('play');
          }}
          className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
            activeGame === 'gamao' && activeTab === 'play'
              ? 'text-[#f3f1ec] border-[#c89d54]'
              : activeGame === 'gamao'
                ? 'text-[#e5c482] border-transparent hover:text-[#f3f1ec]'
                : 'text-[#9d9a92] border-transparent hover:text-[#f3f1ec]'
          }`}
        >
          Gamão
        </button>
        <button
          type="button"
          onClick={() => {
            onSelectGame('quiz');
            onSelectTab('play');
          }}
          className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
            activeGame === 'quiz' && activeTab === 'play'
              ? 'text-[#f3f1ec] border-[#c89d54]'
              : activeGame === 'quiz'
                ? 'text-[#e5c482] border-transparent hover:text-[#f3f1ec]'
                : 'text-[#9d9a92] border-transparent hover:text-[#f3f1ec]'
          }`}
        >
          Quiz
        </button>
        <button
          type="button"
          onClick={() => {
            onSelectGame('sudoku');
            onSelectTab('play');
          }}
          className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
            activeGame === 'sudoku' && activeTab === 'play'
              ? 'text-[#f3f1ec] border-[#c89d54]'
              : activeGame === 'sudoku'
                ? 'text-[#e5c482] border-transparent hover:text-[#f3f1ec]'
                : 'text-[#9d9a92] border-transparent hover:text-[#f3f1ec]'
          }`}
        >
          Sudoku
        </button>
        <button
          type="button"
          onClick={() => {
            onSelectGame('associations');
            onSelectTab('play');
          }}
          className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
            activeGame === 'associations' && activeTab === 'play'
              ? 'text-[#f3f1ec] border-[#c89d54]'
              : activeGame === 'associations'
                ? 'text-[#e5c482] border-transparent hover:text-[#f3f1ec]'
                : 'text-[#9d9a92] border-transparent hover:text-[#f3f1ec]'
          }`}
        >
          Associações
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('matches')}
          className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
            activeTab === 'matches'
              ? 'text-[#f3f1ec] border-[#c89d54]'
              : 'text-[#9d9a92] border-transparent hover:text-[#f3f1ec]'
          }`}
        >
          Partidas
        </button>
      </nav>

      {/* Zone 3: iOS/Android App Install, Notifications & User Action */}
      <div className="flex items-center gap-2 shrink-0 relative">
        <PWAInstallButton onOpenAndroidModal={onOpenAndroidModal} />
        <button
          type="button"
          onClick={() => {
            setNotifOpen((v) => !v);
            setAccountOpen(false);
          }}
          aria-label="Notificações de turno"
          className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#c7c3ba] hover:text-[#f3f1ec] hover:bg-white/5 transition-colors cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute top-2 right-2 text-[10px] font-mono-tabular font-semibold bg-[#c89d54] text-[#0e1014] px-1 rounded leading-tight">
              {unreadCount}
            </span>
          )}
        </button>

        {authReady && !user && (
          <button
            type="button"
            onClick={onSignIn}
            className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#c89d54] text-[#0e1014] text-xs md:text-sm font-semibold hover:bg-[#d8ae66] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Entrar</span>
          </button>
        )}

        {authReady && user && (
          <button
            type="button"
            onClick={() => {
              setAccountOpen((v) => !v);
              setNotifOpen(false);
            }}
            className="min-h-[40px] px-2.5 py-1 rounded-lg bg-[#181b22] border border-white/10 hover:border-white/25 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Jogador'}
                referrerPolicy="no-referrer"
                className="w-6 h-6 rounded-full object-cover"
              />
            ) : (
              <span className="w-6 h-6 rounded-full bg-[#c89d54] text-[#0e1014] text-xs font-bold flex items-center justify-center">
                {(user.displayName || user.email || 'J').charAt(0).toUpperCase()}
              </span>
            )}
            <span className="hidden sm:inline text-xs font-medium text-[#f3f1ec] max-w-[110px] truncate">
              {user.displayName || user.email?.split('@')[0]}
            </span>
          </button>
        )}

        {/* Notifications Popover */}
        {notifOpen && (
          <div className="absolute right-0 top-12 w-72 sm:w-80 bg-[#161920] border border-white/12 rounded-xl shadow-2xl p-3 z-50">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <span className="text-xs font-semibold text-[#f3f1ec]">
                Notificações de Partidas
              </span>
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={onClearNotifications}
                  className="text-xs text-[#9d9a92] hover:text-[#f3f1ec] cursor-pointer"
                >
                  Limpar
                </button>
              )}
            </div>

            {browserNotifPermission === 'default' && (
              <div className="mt-2.5 p-2.5 rounded-lg bg-[#1d222c] border border-[#c89d54]/30 space-y-2">
                <p className="text-xs text-[#d6d2c9]">
                  Ative alertas do navegador para saber quando for a sua vez ou do adversário.
                </p>
                <button
                  type="button"
                  onClick={onEnableBrowserNotifications}
                  className="w-full min-h-[38px] py-1.5 px-3 rounded-md bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] cursor-pointer"
                >
                  Ativar Notificações
                </button>
              </div>
            )}

            {notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#8f8c84]">
                Nenhuma notificação recente.
              </p>
            ) : (
              <div className="mt-2 max-h-64 overflow-y-auto divide-y divide-white/8">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      onOpenMatchFromNotif(n.matchId, n.gameType);
                      setNotifOpen(false);
                    }}
                    className="w-full text-left py-2.5 px-1.5 hover:bg-white/5 rounded transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-[#f3f1ec]">{n.title}</div>
                    <div className="text-xs text-[#a8a49c] mt-0.5">{n.message}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Account Popover */}
        {accountOpen && user && (
          <div className="absolute right-0 top-12 w-60 bg-[#161920] border border-white/12 rounded-xl shadow-2xl p-3 z-50 space-y-3">
            <div>
              <div className="text-xs font-semibold text-[#f3f1ec] truncate">
                {user.displayName || 'Jogador'}
              </div>
              <div className="text-xs text-[#8f8c84] truncate">{user.email}</div>
            </div>
            <div className="text-xs text-[#9d9a92]">
              Salvamento automático em nuvem ativo
            </div>
            <button
              type="button"
              onClick={() => {
                setAccountOpen(false);
                onSignOut();
              }}
              className="w-full min-h-[40px] py-2 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-[#f3f1ec] flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair da conta</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
