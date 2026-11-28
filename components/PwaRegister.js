'use client';

import { useEffect, useState } from 'react';

// Registers the service worker and shows an "Install app" button when the browser allows it.
export default function PwaRegister() {
  const [installEvent, setInstallEvent] = useState(null);
  const [showIosHint, setShowIosHint] = useState(false);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      if (process.env.NODE_ENV === 'production') {
        navigator.serviceWorker.register('/sw.js').catch((err) => console.warn('SW registration failed', err));
      } else {
        // Avoid stale caches while developing
        navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
      }
    }

    const onPrompt = (e) => {
      e.preventDefault();
      setInstallEvent(e);
    };
    const onInstalled = () => setInstallEvent(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);

    // iPhone/iPad Safari has no install prompt – show a hint instead
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    let dismissed = false;
    try { dismissed = localStorage.getItem('mw-ios-hint') === '1'; } catch {}
    if (isIos && !standalone && !dismissed) setShowIosHint(true);

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function install() {
    if (!installEvent) return;
    installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  }

  function dismissIos() {
    setShowIosHint(false);
    try { localStorage.setItem('mw-ios-hint', '1'); } catch {}
  }

  return (
    <>
      {installEvent ? (
        <button className="btn-primary install-btn" onClick={install}>Install app</button>
      ) : null}
      {showIosHint ? (
        <div className="ios-hint">
          <span>Install: tap <b>Share</b> then <b>Add to Home Screen</b></span>
          <button className="btn-link" onClick={dismissIos} aria-label="Dismiss">✕</button>
        </div>
      ) : null}
    </>
  );
}
