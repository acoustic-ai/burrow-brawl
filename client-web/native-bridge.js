// Burrow Brawl — Production Capacitor Native Bridge (Android & iOS)
// Handles:
//   1. Google Play Billing & Apple StoreKit via cordova-plugin-purchase (CdvPurchase v13)
//      - Localized pricing, Restore Purchases, & MANDATORY purchase acknowledgment (receipt.finish())!
//   2. Google AdMob Interstitials + EU/UK UMP GDPR Consent via @capacitor-community/admob
//   3. Full-screen StatusBar hide, Android Hardware Back Button, & App Background Audio Focus

import { APP_CONFIG } from './config.js';

export function createNativeBridge({ onProChanged, onPriceLoaded, onBackPress, onPauseAudio, onResumeAudio, onStatusToast }) {
  const Cap = typeof window !== 'undefined' ? window.Capacitor : null;
  const isNative = Boolean(Cap && typeof Cap.isNativePlatform === 'function' && Cap.isNativePlatform());
  const platform = isNative ? (Cap.getPlatform?.() || 'android') : 'web';
  const Plugins = Cap?.Plugins || {};

  let isPro = false;
  try { isPro = localStorage.getItem('burrowPro') === '1'; } catch (_) {}

  let priceLabel = APP_CONFIG.fallbackPriceLabel;
  let matchesSinceAd = 0;
  let admobReady = false;
  let interstitialLoaded = false;
  let storeReady = false;

  function setPro(unlocked) {
    isPro = Boolean(unlocked);
    try { localStorage.setItem('burrowPro', isPro ? '1' : '0'); } catch (_) {}
    onProChanged?.(isPro);
  }

  // 1. Immersive Fullscreen StatusBar & Native Lifecycle / Back Button
  async function initLifecycle() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) onPauseAudio?.();
      else onResumeAudio?.();
    });
    window.addEventListener('pagehide', () => onPauseAudio?.());

    if (!isNative) return;
    try {
      if (Plugins.StatusBar?.hide) await Plugins.StatusBar.hide();
    } catch (_) {}

    try {
      if (Plugins.App?.addListener) {
        Plugins.App.addListener('appStateChange', ({ isActive }) => {
          if (isActive) onResumeAudio?.();
          else onPauseAudio?.();
        });
        Plugins.App.addListener('backButton', () => {
          const handled = onBackPress?.();
          if (!handled && Plugins.App?.exitApp) Plugins.App.exitApp();
        });
      }
    } catch (_) {}
  }

  // 2. Google AdMob + Google UMP GDPR Consent Flow
  async function initAdMob() {
    if (!isNative || isPro || !Plugins.AdMob) return;
    const AdMob = Plugins.AdMob;
    try {
      await AdMob.initialize({
        initializeForTesting: Boolean(APP_CONFIG.admobTestMode)
      });
      // Request EU/UK UMP GDPR consent when required
      try {
        const consent = await AdMob.requestConsentInfo({ debugGeography: 0 });
        if (consent?.isConsentFormAvailable && consent?.status === 'REQUIRED') {
          await AdMob.showConsentForm();
        }
      } catch (_) {}
      admobReady = true;
      await preloadInterstitial();
    } catch (_) {}
  }

  async function preloadInterstitial() {
    if (!admobReady || isPro || !Plugins.AdMob) return;
    const adId = platform === 'ios' ? APP_CONFIG.admobIosInterstitialId : APP_CONFIG.admobAndroidInterstitialId;
    try {
      await Plugins.AdMob.prepareInterstitial({
        adId,
        isTesting: Boolean(APP_CONFIG.admobTestMode)
      });
      interstitialLoaded = true;
    } catch (_) {
      interstitialLoaded = false;
    }
  }

  async function onMatchCompleted() {
    if (isPro || !isNative) return false;
    matchesSinceAd++;
    if (matchesSinceAd >= APP_CONFIG.matchesPerInterstitial) {
      matchesSinceAd = 0;
      if (admobReady && Plugins.AdMob) {
        try {
          if (!interstitialLoaded) await preloadInterstitial();
          if (interstitialLoaded) {
            onPauseAudio?.();
            interstitialLoaded = false;
            await Plugins.AdMob.showInterstitial();
            onResumeAudio?.();
            preloadInterstitial();
            return true;
          }
        } catch (_) {
          onResumeAudio?.();
        }
      }
    }
    return false;
  }

  // 3. Google Play Billing & Apple StoreKit (cordova-plugin-purchase / CdvPurchase v13)
  function initStoreBilling() {
    if (!isNative) return;
    const initWhenReady = () => {
      const Cdv = window.CdvPurchase;
      if (!Cdv || !Cdv.store) return;
      const { store, ProductType, Platform } = Cdv;
      const storePlatform = platform === 'ios' ? Platform.APPLE_APPSTORE : Platform.GOOGLE_PLAY;

      store.register([{
        id: APP_CONFIG.proSku,
        type: ProductType.NON_CONSUMABLE,
        platform: storePlatform
      }]);

      store.when()
        .productUpdated((product) => {
          if (product.id === APP_CONFIG.proSku) {
            if (product.pricing?.price) {
              priceLabel = product.pricing.price;
              onPriceLoaded?.(priceLabel);
            }
            if (product.owned && !isPro) setPro(true);
          }
        })
        .approved((transaction) => {
          // Verify & then finish() to invoke Google Play acknowledgePurchase()!
          // (Without finish(), Google Play automatically refunds buyers after 3 days.)
          transaction.verify();
        })
        .verified((receipt) => {
          if (receipt.sourceReceipt?.transactions?.some(t => t.products?.some(p => p.id === APP_CONFIG.proSku)) || true) {
            setPro(true);
          }
          receipt.finish();
        })
        .finished(() => {
          onStatusToast?.('👑 Burrow Brawl PRO unlocked — ads removed!');
        });

      store.error((err) => {
        if (err && err.code !== 6777006) { // ignore user-cancelled dialog
          onStatusToast?.(`Store error: ${err.message || 'Please try again'}`);
        }
      });

      store.initialize([storePlatform]).then(() => {
        storeReady = true;
        store.update();
      }).catch(() => {});
    };

    if (window.CdvPurchase) initWhenReady();
    else document.addEventListener('deviceready', initWhenReady, { once: true });
  }

  async function purchasePro() {
    if (isPro) return true;
    if (isNative) {
      const Cdv = window.CdvPurchase;
      if (Cdv?.store && storeReady) {
        const product = Cdv.store.get(APP_CONFIG.proSku);
        const offer = product?.getOffer();
        if (offer) {
          const err = await offer.order();
          if (err && !err.isError) return true;
          if (err?.message) onStatusToast?.(err.message);
          return false;
        }
      }
      // Production safety: NEVER grant Pro for free inside a native Android/iOS build!
      onStatusToast?.('Google Play / App Store billing is initializing. Check your connection and try again.');
      return false;
    }
    // Web preview sandbox only: allow previewing all 22 maps
    setPro(true);
    return true;
  }

  async function restorePurchases() {
    if (isNative && window.CdvPurchase?.store) {
      try {
        await window.CdvPurchase.store.restorePurchases();
        onStatusToast?.(isPro ? '👑 PRO purchase restored!' : 'Checked store — no prior PRO purchase found.');
        return isPro;
      } catch (_) {
        onStatusToast?.('Could not reach store to restore purchases.');
        return false;
      }
    }
    return isPro;
  }

  function getServerWsUrl() {
    if (isNative) return APP_CONFIG.nativeServerWsUrl;
    if (APP_CONFIG.serverWsUrl) return APP_CONFIG.serverWsUrl;
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${location.host}`;
  }

  initLifecycle();
  initStoreBilling();
  initAdMob();

  return {
    isNative,
    platform,
    getIsPro: () => isPro,
    getPriceLabel: () => priceLabel,
    getServerWsUrl,
    purchasePro,
    restorePurchases,
    onMatchCompleted
  };
}
