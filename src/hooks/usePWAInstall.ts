import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __deferredPwaPrompt?: BeforeInstallPromptEvent | null;
    __pwaInstalled?: boolean;
  }
}

let sharedDeferredPrompt: BeforeInstallPromptEvent | null =
  typeof window !== 'undefined' ? (window.__deferredPwaPrompt ?? null) : null;
let sharedIsInstalled =
  typeof window !== 'undefined' ? Boolean(window.__pwaInstalled) : false;

const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((cb) => cb());
}

function checkStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

if (typeof window !== 'undefined') {
  if (checkStandalone()) {
    sharedIsInstalled = true;
    window.__pwaInstalled = true;
  }

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    const promptEvent = e as BeforeInstallPromptEvent;
    sharedDeferredPrompt = promptEvent;
    window.__deferredPwaPrompt = promptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    sharedIsInstalled = true;
    sharedDeferredPrompt = null;
    window.__pwaInstalled = true;
    window.__deferredPwaPrompt = null;
    notifyListeners();
  });
}

function detectEnvironment() {
  if (typeof window === 'undefined') {
    return {
      isIOS: false,
      isAndroid: false,
      isChrome: false,
      isInIframe: false,
      isInAppBrowser: false,
    };
  }
  const ua = window.navigator.userAgent.toLowerCase();
  const isIOS =
    /iphone|ipad|ipod/.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  const isAndroid = /android/.test(ua);
  const isChrome =
    /chrome|crios|chromium/.test(ua) &&
    !/edg|opr|opera|samsungbrowser|ucbrowser/.test(ua);
  const isInAppBrowser =
    /; wv\)|fban|fbav|instagram|whatsapp|micromessenger|line\//.test(ua);
  let isInIframe = false;
  try {
    isInIframe = window.self !== window.top;
  } catch {
    isInIframe = true;
  }
  return { isIOS, isAndroid, isChrome, isInIframe, isInAppBrowser };
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => sharedDeferredPrompt
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(
    () => sharedIsInstalled || checkStandalone()
  );
  const [installOutcome, setInstallOutcome] = useState<'accepted' | 'dismissed' | null>(
    null
  );
  const [env] = useState(() => detectEnvironment());

  useEffect(() => {
    if (window.__deferredPwaPrompt && !sharedDeferredPrompt) {
      sharedDeferredPrompt = window.__deferredPwaPrompt;
    }
    if (window.__pwaInstalled || checkStandalone()) {
      sharedIsInstalled = true;
    }

    const sync = () => {
      setDeferredPrompt(sharedDeferredPrompt);
      setIsInstalled(sharedIsInstalled || checkStandalone());
    };

    listeners.add(sync);
    sync();

    const displayMedia = window.matchMedia('(display-mode: standalone)');
    const onDisplayModeChange = () => {
      if (displayMedia.matches) {
        sharedIsInstalled = true;
        window.__pwaInstalled = true;
        sync();
      }
    };
    displayMedia.addEventListener?.('change', onDisplayModeChange);

    return () => {
      listeners.delete(sync);
      displayMedia.removeEventListener?.('change', onDisplayModeChange);
    };
  }, []);

  const install = useCallback(async () => {
    const promptToUse = sharedDeferredPrompt || window.__deferredPwaPrompt;
    if (!promptToUse) return false;
    try {
      await promptToUse.prompt();
      const { outcome } = await promptToUse.userChoice;
      setInstallOutcome(outcome);
      if (outcome === 'accepted') {
        sharedIsInstalled = true;
        sharedDeferredPrompt = null;
        window.__pwaInstalled = true;
        window.__deferredPwaPrompt = null;
        notifyListeners();
        return true;
      }
      // After user dismisses, Chrome consumes the prompt event until a reload/re-eligibility
      sharedDeferredPrompt = null;
      window.__deferredPwaPrompt = null;
      notifyListeners();
      return false;
    } catch {
      return false;
    }
  }, []);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    installOutcome,
    isIOS: env.isIOS,
    isAndroid: env.isAndroid,
    isChrome: env.isChrome,
    isInIframe: env.isInIframe,
    isInAppBrowser: env.isInAppBrowser,
    install,
  };
}
