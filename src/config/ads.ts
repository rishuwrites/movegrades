export const ADS_CONFIG = {
  // Switch to false ONLY when ready to ship production AdMob / AdSense IDs
  useTestAds: true,

  // Official Google Mobile Ads Test IDs for Android
  androidTestIds: {
    appId: 'ca-app-pub-3940256099942544~3347511713',
    banner: 'ca-app-pub-3940256099942544/6300978111',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
  },

  // Replace with production AdMob IDs after Play Store listing is approved
  androidProdIds: {
    appId: 'ca-app-pub-0000000000000000~0000000000',
    banner: 'ca-app-pub-0000000000000000/0000000000',
    interstitial: 'ca-app-pub-0000000000000000/0000000000',
    rewarded: 'ca-app-pub-0000000000000000/0000000000',
  },

  // Web AdSense (configured via Vite .env)
  adsense: {
    client: import.meta.env.VITE_ADSENSE_CLIENT?.trim() || '',
    slots: {
      home: import.meta.env.VITE_ADSENSE_SLOT_HOME?.trim() || '',
      import: import.meta.env.VITE_ADSENSE_SLOT_IMPORT?.trim() || '',
      archive: import.meta.env.VITE_ADSENSE_SLOT_ARCHIVE?.trim() || '',
      review: import.meta.env.VITE_ADSENSE_SLOT_REVIEW?.trim() || '',
    },
  },

  // Minimum interval between interstitials: 3 minutes (180,000 ms)
  interstitialCooldownMs: 3 * 60 * 1000,
};
