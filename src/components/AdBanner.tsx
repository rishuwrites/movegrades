import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { ADS_CONFIG } from '../config/ads';
import { useApp } from '../context/useApp';

interface AdBannerProps {
  placement: 'home' | 'import' | 'archive' | 'review';
}

export const AdBanner: React.FC<AdBannerProps> = ({ placement }) => {
  const { preferences } = useApp();
  const [collapsed, setCollapsed] = useState(false);

  const client = ADS_CONFIG.adsense.client;
  const slot = ADS_CONFIG.adsense.slots[placement];
  const isNative = Capacitor.isNativePlatform();

  useEffect(() => {
    if (isNative || preferences.adFreePro || preferences.consentStatus === 'unset') return;
    if (!client || !slot) return;

    const scriptId = 'mg-adsense-script';
    if (!document.getElementById(scriptId)) {
      const s = document.createElement('script');
      s.id = scriptId;
      s.async = true;
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
      s.crossOrigin = 'anonymous';
      document.head.appendChild(s);
    }

    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {
      // Ignore AdSense push errors in dev
    }
  }, [client, slot, isNative, preferences.adFreePro, preferences.consentStatus]);

  if (preferences.adFreePro || isNative || collapsed) return null;

  if (!client || !slot) {
    if (!import.meta.env.DEV) return null;
    return (
      <div className="no-print flex items-center justify-between rounded-xl border border-dashed border-borderSubtle bg-surface/60 px-4 py-2.5 text-xs text-slate-400">
        <span>
          AdSense Preview ({placement}) • Set <code className="font-mono text-slate-300">VITE_ADSENSE_CLIENT</code> in <code className="font-mono text-slate-300">.env</code>
        </span>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          className="ml-3 rounded px-2 py-0.5 text-[11px] font-medium text-slate-400 hover:bg-elevated hover:text-slate-200"
        >
          Hide
        </button>
      </div>
    );
  }

  return (
    <div className="no-print overflow-hidden rounded-xl border border-borderSubtle bg-surface p-2 text-center">
      <ins
        className="adsbygoogle block"
        style={{ display: 'block' }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
};
