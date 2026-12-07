'use client';

import React, { useEffect, useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function PwaManager() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showAndroidBanner, setShowAndroidBanner] = useState(false);
  const [showIosBanner, setShowIosBanner] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Register Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const dismissedAt = Number(localStorage.getItem('mc_pwa_dismissed_at') || 0);
    const recentlyDismissed = Date.now() - dismissedAt < 1000 * 60 * 60 * 24 * 3;
    if (recentlyDismissed) return;

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    if (isStandalone) return;

    const ua = window.navigator.userAgent || '';
    const isIos = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
    const isSafari = /^((?!chrome|android).)*safari/i.test(ua);
    if (isIos && isSafari) {
      setShowIosBanner(true);
    }

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowAndroidBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const dismissBanner = () => {
    setShowAndroidBanner(false);
    setShowIosBanner(false);
    try {
      localStorage.setItem('mc_pwa_dismissed_at', String(Date.now()));
    } catch {
      // ignore
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice?.outcome === 'accepted') {
      setShowAndroidBanner(false);
    }
    setDeferredPrompt(null);
  };

  if (!showAndroidBanner && !showIosBanner) return null;

  return (
    <div className="no-print fixed bottom-20 lg:bottom-5 right-4 left-4 sm:left-auto sm:max-w-sm z-40 animate-in slide-in-from-bottom-5">
      <div className="rounded-2xl border border-primary/30 bg-card/95 backdrop-blur-md p-4 shadow-xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Smartphone className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-foreground">
                Pasang Aplikasi MasterCleaner
              </p>
              <button
                type="button"
                onClick={dismissBanner}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
                aria-label="Tutup banner instalasi"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {showAndroidBanner ? (
              <>
                <p className="mt-1 text-xs text-muted-foreground">
                  Akses kasir, nota, dan keuangan lebih cepat langsung dari layar utama perangkat Anda.
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <Button size="sm" onClick={handleInstallClick} className="h-8 gap-1.5">
                    <Download className="h-3.5 w-3.5" />
                    Install Aplikasi
                  </Button>
                  <Button size="sm" variant="ghost" onClick={dismissBanner} className="h-8">
                    Nanti
                  </Button>
                </div>
              </>
            ) : (
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                Di Safari iPhone/iPad: ketuk ikon{' '}
                <Share className="inline h-3.5 w-3.5 text-primary mx-0.5" />{' '}
                <strong>Bagikan</strong> lalu pilih <strong>Add to Home Screen</strong>.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
