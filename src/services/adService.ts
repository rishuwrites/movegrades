import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  BannerAdPosition,
  BannerAdSize,
} from '@capacitor-community/admob';
import { ADS_CONFIG } from '../config/ads';

class AdService {
  private initialized = false;
  private bannerVisible = false;
  private lastInterstitialAt = (() => {
    try {
      return Number(localStorage.getItem('mg_last_interstitial_v1') || '0');
    } catch {
      return 0;
    }
  })();

  private get ids() {
    return ADS_CONFIG.useTestAds ? ADS_CONFIG.androidTestIds : ADS_CONFIG.androidProdIds;
  }

  public async initialize(): Promise<void> {
    if (this.initialized || !Capacitor.isNativePlatform()) return;
    try {
      await AdMob.initialize({
        initializeForTesting: ADS_CONFIG.useTestAds,
      });
      this.initialized = true;
    } catch {
      // Safe fallback if AdMob fails offline
    }
  }

  public async showBottomBanner(adFreePro: boolean, consentStatus: string): Promise<void> {
    if (adFreePro || consentStatus === 'unset' || !Capacitor.isNativePlatform()) return;
    await this.initialize();
    if (this.bannerVisible) return;
    try {
      await AdMob.showBanner({
        adId: this.ids.banner,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 64,
        isTesting: ADS_CONFIG.useTestAds,
        npa: consentStatus !== 'accepted',
      });
      this.bannerVisible = true;
    } catch {
      // Ignore offline ad load errors
    }
  }

  public async hideBottomBanner(): Promise<void> {
    if (!this.bannerVisible || !Capacitor.isNativePlatform()) return;
    try {
      await AdMob.hideBanner();
      this.bannerVisible = false;
    } catch {
      // Ignore
    }
  }

  /**
   * Interstitials are strictly capped at max 1 per 3 minutes and ONLY allowed
   * after finishing a full Game Review summary or puzzle set.
   */
  public async maybeShowInterstitial(
    adFreePro: boolean,
    consentStatus: string,
    context: 'review-complete' | 'puzzle-complete',
  ): Promise<boolean> {
    if (adFreePro || consentStatus === 'unset') return false;
    const now = Date.now();
    if (now - this.lastInterstitialAt < ADS_CONFIG.interstitialCooldownMs) {
      return false;
    }
    if (!context) return false;

    if (!Capacitor.isNativePlatform()) {
      this.lastInterstitialAt = now;
      return false;
    }

    await this.initialize();
    try {
      await AdMob.prepareInterstitial({
        adId: this.ids.interstitial,
        isTesting: ADS_CONFIG.useTestAds,
        npa: consentStatus !== 'accepted',
      });
      await AdMob.showInterstitial();
      this.lastInterstitialAt = now;
      try {
        localStorage.setItem('mg_last_interstitial_v1', String(now));
      } catch {
        // Ignore
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Rewarded Ad hook for unlocking Pro Depth-18 or a Coach Hint.
   * On Web/dev without native AdMob, resolves cleanly via preview confirmation.
   */
  public async showRewardedAd(consentStatus: string): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) {
      // Web/Dev simulated rewarded completion hook
      await new Promise((r) => setTimeout(r, 900));
      return true;
    }
    await this.initialize();
    try {
      await AdMob.prepareRewardVideoAd({
        adId: this.ids.rewarded,
        isTesting: ADS_CONFIG.useTestAds,
        npa: consentStatus !== 'accepted',
      });
      const reward = await AdMob.showRewardVideoAd();
      return Boolean(reward && reward.amount > 0);
    } catch {
      return false;
    }
  }
}

export const adService = new AdService();
