import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-18 lg:bottom-4 left-3 right-3 sm:left-4 sm:right-auto z-40 flex items-center gap-2.5 rounded-xl bg-[#1f1a12] border border-amber-500/40 px-3.5 py-2.5 text-xs font-medium text-amber-200 shadow-xl max-w-sm"
    >
      <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
      <span>
        Modo offline ativo — jogue contra IA ou no Aprendizado; a nuvem sincroniza ao reconectar.
      </span>
    </div>
  );
};
