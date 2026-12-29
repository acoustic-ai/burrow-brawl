// Burrow Brawl — Central Production Configuration (Web + Capacitor Android/iOS)
// Update ONLY these values when you deploy your live server and create your AdMob units.

export const APP_CONFIG = {
  // On Web (browser), '' auto-connects to the same host serving the page.
  // On Native Android/iOS (Capacitor), nativeServerWsUrl is used for online 1v1 Quick Match & Friend Rooms.
  // Solo Practice vs AI runs 100% locally on-device even when completely offline!
  serverWsUrl: '',
  nativeServerWsUrl: 'wss://burrow-brawl.fly.dev',

  // Non-Consumable In-App Purchase SKU (must match Google Play Console & App Store Connect)
  proSku: 'burrow_brawl_pro_pack',
  fallbackPriceLabel: '$3.99',

  // Google AdMob Interstitial Ad Unit IDs
  // Defaults to Google's OFFICIAL test interstitial IDs so builds are 100% safe during Closed Testing.
  // Before Production launch, replace with your real AdMob Interstitial Ad Unit IDs and set admobTestMode: false.
  admobTestMode: true,
  admobAndroidInterstitialId: 'ca-app-pub-3940256099942544/1033173712',
  admobIosInterstitialId: 'ca-app-pub-3940256099942544/4411468910',

  // Show 1 between-match interstitial every N completed matches (never mid-match, never after match #1, never for PRO!)
  matchesPerInterstitial: 2
};
