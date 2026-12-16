import React, { useMemo, useState } from 'react';
import {
  Check,
  Chrome,
  Copy,
  Download,
  ExternalLink,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

function getPublicAppUrl(): { url: string; isDevIframe: boolean } {
  if (typeof window === 'undefined') {
    return { url: '', isDevIframe: false };
  }
  const { origin, hostname } = window.location;
  if (hostname.startsWith('ais-dev-')) {
    return {
      url: origin.replace('://ais-dev-', '://ais-pre-'),
      isDevIframe: true,
    };
  }
  return { url: origin, isDevIframe: false };
}

interface AndroidAppModalProps {
  open: boolean;
  onClose: () => void;
}

export const AndroidAppModal: React.FC<AndroidAppModalProps> = ({ open, onClose }) => {
  const {
    isInstallable,
    isInstalled,
    installOutcome,
    isIOS,
    isAndroid,
    isChrome,
    isInIframe,
    isInAppBrowser,
    install,
  } = usePWAInstall();

  const [platformTab, setPlatformTab] = useState<'android' | 'ios'>(() =>
    isIOS ? 'ios' : 'android'
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [installing, setInstalling] = useState(false);

  const { url: appShareUrl, isDevIframe } = useMemo(() => getPublicAppUrl(), []);
  const chromeInstallUrl = appShareUrl ? `${appShareUrl}/?install=1` : '/?install=1';
  const androidChromeIntentUrl = useMemo(() => {
    if (!appShareUrl) return '';
    const stripped = appShareUrl.replace(/^https?:\/\//, '');
    const scheme = appShareUrl.startsWith('http://') ? 'http' : 'https';
    return `intent://${stripped}/?install=1#Intent;scheme=${scheme};package=com.android.chrome;end`;
  }, [appShareUrl]);

  if (!open) return null;

  const handleCopyUrl = async () => {
    if (!appShareUrl) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(appShareUrl);
      } else {
        const el = document.createElement('textarea');
        el.value = appShareUrl;
        el.setAttribute('readonly', 'true');
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Clipboard blocked by browser policy; input remains selectable manually
    }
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
                App iOS, Android & Chrome
              </h2>
              <p className="text-xs text-[#9d9a92]">
                Instale para jogar Xadrez, Truco e Gamão em tela cheia e offline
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
            Chrome / Android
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

        {/* Chrome / Android Tab */}
        {platformTab === 'android' && (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-[#0e1014] border border-[#c89d54]/35 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#e5c482]">
                <Chrome className="w-4 h-4" />
                <span>Instalar no Google Chrome (Celular ou PC)</span>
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
                  <span>{installing ? 'Instalando...' : 'Instalar App no Chrome Agora'}</span>
                </button>
              ) : isInIframe ? (
                <div className="space-y-2.5">
                  <p className="text-xs text-[#c7c3ba] leading-relaxed">
                    O Chrome bloqueia a instalação enquanto o app está dentro desta janela de visualização. Abra em uma nova aba do Chrome para instalar com 1 toque:
                  </p>
                  <a
                    href={chromeInstallUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[46px] rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] flex items-center justify-center gap-2 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Abrir no Chrome para Instalar</span>
                  </a>
                  {isDevIframe && (
                    <p className="text-[11px] text-[#8f8c84] leading-relaxed">
                      Dica: no ambiente de rascunho é preciso estar logado na mesma conta Google no Chrome. No seu endereço publicado (ex: Vercel), o link instala direto sem login.
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {installOutcome === 'dismissed' && (
                    <p className="text-xs text-amber-300 leading-relaxed">
                      Janela de instalação fechada. Você ainda pode instalar pelo menu do Chrome abaixo:
                    </p>
                  )}

                  {isAndroid && (!isChrome || isInAppBrowser) && androidChromeIntentUrl && (
                    <a
                      href={androidChromeIntentUrl}
                      className="w-full min-h-[46px] rounded-xl bg-[#c89d54] text-[#0e1014] text-xs font-semibold hover:bg-[#d8ae66] flex items-center justify-center gap-2 transition-colors"
                    >
                      <Chrome className="w-4 h-4" />
                      <span>Abrir Direto no Google Chrome</span>
                    </a>
                  )}

                  {isAndroid ? (
                    <ol className="text-xs text-[#c7c3ba] space-y-1.5 leading-relaxed list-decimal list-inside">
                      <li>
                        Certifique-se de estar no navegador <strong>Google Chrome</strong> (e não dentro do WhatsApp ou Instagram).
                      </li>
                      <li>
                        Toque no menu <strong>⋮</strong> (canto superior direito) e escolha{' '}
                        <strong>Adicionar à tela inicial</strong> &gt; <strong>Instalar</strong>.
                      </li>
                    </ol>
                  ) : (
                    <ol className="text-xs text-[#c7c3ba] space-y-1.5 leading-relaxed list-decimal list-inside">
                      <li>
                        Clique no ícone <strong>Instalar (⊕)</strong> no canto direito da barra de endereços do Chrome.
                      </li>
                      <li>
                        Ou abra o menu <strong>⋮ &gt; Transmitir, salvar e compartilhar &gt; Instalar página como app</strong>.
                      </li>
                    </ol>
                  )}
                </div>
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

        {/* Direct App Link */}
        <div className="p-3.5 rounded-xl bg-[#0e1014] border border-white/10 space-y-2">
          <div className="text-[11px] text-[#8f8c84]">
            Link direto do App para instalar no Chrome ou Safari
          </div>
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
              {copiedLink ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedLink ? 'Copiado' : 'Copiar'}</span>
            </button>
          </div>
          <a
            href={chromeInstallUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[11px] text-[#e5c482] hover:underline"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Abrir em nova aba para instalar no Chrome</span>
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
  const { isInstalled, isInstallable } = usePWAInstall();

  if (isInstalled) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={onOpenAndroidModal}
      className={`min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
        isInstallable
          ? 'bg-[#c89d54]/20 border-[#c89d54] text-[#f3f1ec] hover:bg-[#c89d54]/30'
          : 'bg-[#181b22] border-[#c89d54]/45 text-[#e5c482] hover:bg-[#c89d54]/15'
      }`}
      title="Instalar no Chrome, iOS ou Android"
    >
      {isInstallable ? (
        <Download className="w-3.5 h-3.5 shrink-0 text-[#e5c482]" />
      ) : (
        <Smartphone className="w-3.5 h-3.5 shrink-0" />
      )}
      <span className="hidden sm:inline">
        {isInstallable ? 'Instalar App' : 'App iOS/Android'}
      </span>
      <span className="sm:hidden">{isInstallable ? 'Instalar' : 'App'}</span>
    </button>
  );
};
