import React, { useState } from 'react';
import { Check, Copy, Download, ExternalLink, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

const SHARED_APP_URL =
  'https://ais-pre-3r46pk5ixwsacytba2pzes-392053739622.us-west2.run.app';

interface AndroidAppModalProps {
  open: boolean;
  onClose: () => void;
}

export const AndroidAppModal: React.FC<AndroidAppModalProps> = ({ open, onClose }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [platformTab, setPlatformTab] = useState<'android' | 'ios'>(() =>
    isIOS ? 'ios' : 'android'
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [installing, setInstalling] = useState(false);

  if (!open) return null;

  const appShareUrl =
    typeof window !== 'undefined' && window.location.hostname.includes('ais-pre-')
      ? window.location.origin
      : SHARED_APP_URL;

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(appShareUrl);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2200);
  };

  const handleNativeInstall = async () => {
    setInstalling(true);
    try {
      await install();
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md bg-[#14171d] border-t sm:border border-white/12 rounded-t-3xl sm:rounded-2xl shadow-2xl p-5 pb-safe space-y-4 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Ícone Atelier Jogos"
              className="w-12 h-12 rounded-xl border border-white/15 shrink-0"
            />
            <div>
              <h2 className="font-display text-xl font-semibold text-[#f3f1ec]">
                App iOS & Android
              </h2>
              <p className="text-xs text-[#9d9a92]">
                Instale no iPhone, iPad ou Android com tela cheia e suporte offline
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de instalação"
            className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-white/10 flex items-center justify-center text-[#a8a49c] hover:text-[#f3f1ec] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Platform Switcher */}
        <div className="grid grid-cols-2 gap-1.5 bg-[#0e1014] p-1 rounded-xl border border-white/10">
          <button
            type="button"
            onClick={() => setPlatformTab('android')}
            className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              platformTab === 'android'
                ? 'bg-[#c89d54] text-[#0e1014]'
                : 'text-[#a8a49c] hover:text-[#f3f1ec]'
            }`}
          >
            Android
          </button>
          <button
            type="button"
            onClick={() => setPlatformTab('ios')}
            className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              platformTab === 'ios'
                ? 'bg-[#c89d54] text-[#0e1014]'
                : 'text-[#a8a49c] hover:text-[#f3f1ec]'
            }`}
          >
            iOS (iPhone / iPad)
          </button>
        </div>

        {/* Android Tab */}
        {platformTab === 'android' && (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-[#0e1014] border border-[#c89d54]/35 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#e5c482]">
                <Smartphone className="w-4 h-4" />
                <span>Instalar Direto no Celular Android</span>
              </div>

              {isInstalled ? (
                <p className="text-xs text-emerald-300">
                  Aplicativo já instalado e rodando em modo tela cheia.
                </p>
              ) : isInstallable ? (
                <button
                  type="button"
                  disabled={installing}
                  onClick={handleNativeInstall}
                  className="w-full min-h-[46px] rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{installing ? 'Instalando...' : 'Instalar App Agora'}</span>
                </button>
              ) : (
                <p className="text-xs text-[#c7c3ba] leading-relaxed">
                  1. Abra o link abaixo no <strong>Google Chrome do Android</strong>.<br />
                  2. Toque em <strong>Instalar</strong> (ou menu <strong>⋮ &gt; Adicionar à tela inicial</strong>) para jogar Xadrez e Truco como app nativo e offline.
                </p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-[#0e1014] border border-white/10 space-y-3">
              <div>
                <div className="text-xs font-semibold text-[#f3f1ec]">
                  Pacote Nativo Android Studio (Kotlin)
                </div>
                <p className="text-[11px] text-[#9d9a92] mt-1 leading-relaxed">
                  Projeto Android completo (.zip) com Kotlin, WebView, deep links e Gradle pronto para gerar o <strong>.apk</strong> no Android Studio.
                </p>
              </div>
              <a
                href="/downloads/atelier-xadrez-android.zip"
                download="atelier-xadrez-android.zip"
                className="w-full min-h-[44px] rounded-xl bg-[#1d212a] border border-white/12 text-xs font-semibold text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4 text-[#e5c482]" />
                <span>Baixar Projeto Android (.zip)</span>
              </a>
            </div>
          </div>
        )}

        {/* iOS Tab */}
        {platformTab === 'ios' && (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-[#0e1014] border border-[#c89d54]/35 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#e5c482]">
                <Share className="w-4 h-4" />
                <span>Instalar no iPhone / iPad (iOS Safari)</span>
              </div>

              {isInstalled ? (
                <p className="text-xs text-emerald-300">
                  Aplicativo já instalado na Tela de Início do iOS em modo tela cheia.
                </p>
              ) : (
                <ol className="text-xs text-[#c7c3ba] space-y-1.5 leading-relaxed list-decimal list-inside">
                  <li>
                    Abra o link abaixo no navegador <strong>Safari</strong> do seu iPhone ou iPad.
                  </li>
                  <li>
                    Toque no botão <strong>Compartilhar</strong> (ícone de quadrado com seta para cima).
                  </li>
                  <li>
                    Role e toque em <strong>Adicionar à Tela de Início</strong> para abrir em tela cheia com ícone nativo.
                  </li>
                </ol>
              )}
            </div>

            <div className="p-4 rounded-xl bg-[#0e1014] border border-white/10 space-y-3">
              <div>
                <div className="text-xs font-semibold text-[#f3f1ec]">
                  Pacote Nativo iOS Xcode (SwiftUI)
                </div>
                <p className="text-[11px] text-[#9d9a92] mt-1 leading-relaxed">
                  Projeto SwiftUI com WKWebView, suporte a Google Login, safe-area do iPhone e ícones prontos para compilar no Xcode.
                </p>
              </div>
              <a
                href="/downloads/atelier-xadrez-ios.zip"
                download="atelier-xadrez-ios.zip"
                className="w-full min-h-[44px] rounded-xl bg-[#1d212a] border border-white/12 text-xs font-semibold text-[#f3f1ec] hover:bg-white/10 flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4 text-[#e5c482]" />
                <span>Baixar Projeto iOS (.zip)</span>
              </a>
            </div>
          </div>
        )}

        {/* Shared Direct App Link */}
        <div className="p-3.5 rounded-xl bg-[#0e1014] border border-white/10 space-y-2">
          <div className="text-[11px] text-[#8f8c84]">Link direto do App (iOS & Android)</div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={appShareUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="flex-1 min-h-[42px] px-3 rounded-lg bg-[#14171d] border border-white/10 text-[11px] font-mono-tabular text-[#f3f1ec] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopyUrl}
              className="min-h-[42px] px-3 rounded-lg bg-[#1d212a] border border-white/12 text-xs font-medium text-[#f3f1ec] hover:bg-white/10 flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Copiado' : 'Copiar'}</span>
            </button>
          </div>
          <a
            href={appShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] text-[#e5c482] hover:underline"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Abrir aplicativo em nova aba</span>
          </a>
        </div>
      </div>
    </div>
  );
};

interface PWAInstallButtonProps {
  onOpenAndroidModal: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  onOpenAndroidModal,
}) => {
  const { isInstalled } = usePWAInstall();

  if (isInstalled) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={onOpenAndroidModal}
      className="min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#181b22] border border-[#c89d54]/45 text-[#e5c482] hover:bg-[#c89d54]/15 transition-colors flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
      title="Instalar no iOS ou Android"
    >
      <Smartphone className="w-3.5 h-3.5 shrink-0" />
      <span className="hidden sm:inline">App iOS/Android</span>
      <span className="sm:hidden">App</span>
    </button>
  );
};
