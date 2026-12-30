import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { usePlayerStore } from '../store/usePlayerStore';

export interface ConsentStatusSnapshot {
  canRequestAds: boolean;
  privacyOptionsRequired: boolean;
  adStorageGranted: boolean;
  adUserDataGranted: boolean;
  adPersonalizationGranted: boolean;
  analyticsStorageGranted: boolean;
}

export type ProductEventName =
  | 'level_completed'
  | 'game_over'
  | 'high_score'
  | 'review_prompt_shown'
  | 'notification_shown'
  | 'notification_open'
  | 'house_ad_shown'
  | 'house_ad_click'
  | 'surge_reached'
  | 'bomb_defused'
  | 'bomb_exploded'
  | 'arrow_level_start'
  | 'arrow_level_complete'
  | 'arrow_level_fail'
  | 'arrow_hint_used';

export const DEFAULT_CONSENT_STATUS: ConsentStatusSnapshot = {
  canRequestAds: true,
  privacyOptionsRequired: false,
  adStorageGranted: false,
  adUserDataGranted: false,
  adPersonalizationGranted: false,
  analyticsStorageGranted: false,
};

export type RewardType = 'continue_game' | 'extra_hint' | 'arrow_hint' | 'arrow_life';

export interface AdsStateSnapshot {
  canRequestAds: boolean;
  forceTestAds: boolean;
  adFreeActive: boolean;
  adFreeUntilMs: number;
  canShowBannerHome: boolean;
  canShowNative: boolean;
  canShowInterstitial: boolean;
  canShowRewarded: boolean;
  canShowAppOpen: boolean;
  bannerHeightDp: number;
}

export const DEFAULT_ADS_STATE: AdsStateSnapshot = {
  canRequestAds: false,
  forceTestAds: false,
  adFreeActive: false,
  adFreeUntilMs: 0,
  canShowBannerHome: false,
  canShowNative: false,
  canShowInterstitial: false,
  canShowRewarded: false,
  canShowAppOpen: false,
  bannerHeightDp: 0,
};

export interface NotificationSettingsSnapshot {
  enabled: boolean;
  hour: number;
  minute: number;
  permissionGranted: boolean;
  remoteEnabled: boolean;
}

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettingsSnapshot = {
  enabled: false,
  hour: 19,
  minute: 0,
  permissionGranted: true,
  remoteEnabled: false,
};

export interface HouseAdItem {
  package: string;
  title: string;
  text: string;
  icon_url: string;
  cta: string;
  weight: number;
}

export interface HouseAdsStateSnapshot {
  houseAdsEnabled: boolean;
  fallbackOnly: boolean;
  forceHouseAds: boolean;
  apps: HouseAdItem[];
}

export type UpdateMode = 'none' | 'recommended' | 'required';

export interface UpdateStateSnapshot {
  mode: UpdateMode;
  currentVersionCode: number;
  minVersionCode: number;
  recommendedVersionCode: number;
  downloaded: boolean;
}

export const DEFAULT_UPDATE_STATE: UpdateStateSnapshot = {
  mode: 'none',
  currentVersionCode: 7,
  minVersionCode: 0,
  recommendedVersionCode: 0,
  downloaded: false,
};

export interface AppInfo {
  versionName: string;
  versionCode: number;
  packageName: string;
  isDebug: boolean;
  firebaseInitialized: boolean;
}

export interface RemoteSwitchesState {
  ads_enabled: boolean;
  ads_banner_enabled: boolean;
  ads_native_enabled: boolean;
  ads_interstitial_enabled: boolean;
  ads_rewarded_enabled: boolean;
  ads_app_open_enabled: boolean;
  ads_interstitial_min_interval_sec: number;
  ads_interstitial_max_per_day: number;
  ads_native_every_n: number;
  ads_grace_period_days: number;

  review_enabled: boolean;
  review_min_days: number;
  review_min_launches: number;
  review_min_actions: number;
  review_cooldown_days: number;

  notif_daily_enabled: boolean;
  notif_daily_hour: number;
  notif_daily_skip_if_opened_today: boolean;
  notif_stop_after_ignored: number;
  notif_max_per_day: number;
  notif_daily_messages: string;

  house_ads_enabled: boolean;
  house_ads_fallback_only: boolean;
  house_ads_apps: string;

  update_min_version_code: number;
  update_recommended_version_code: number;

  analytics_enabled: boolean;

  surges_enabled: boolean;
  surges_step: number;
  surges_bomb_moves: number;
  tide_enabled: boolean;
  tide_every_moves: number;

  arrow_mode_enabled: boolean;
  arrow_interstitial_every: number;
  arrow_interstitial_min_interval_sec: number;
}

export const DEFAULT_REMOTE_SWITCHES: RemoteSwitchesState = {
  ads_enabled: false,
  ads_banner_enabled: false,
  ads_native_enabled: false,
  ads_interstitial_enabled: false,
  ads_rewarded_enabled: false,
  ads_app_open_enabled: false,
  ads_interstitial_min_interval_sec: 300,
  ads_interstitial_max_per_day: 2,
  ads_native_every_n: 10,
  ads_grace_period_days: 2,

  review_enabled: false,
  review_min_days: 3,
  review_min_launches: 5,
  review_min_actions: 2,
  review_cooldown_days: 60,

  notif_daily_enabled: false,
  notif_daily_hour: 19,
  notif_daily_skip_if_opened_today: true,
  notif_stop_after_ignored: 5,
  notif_max_per_day: 1,
  notif_daily_messages: JSON.stringify([
    {
      title: 'Your daily puzzle is ready',
      text: 'A fresh 8x8 daily challenge awaits. Keep your streak going!',
      deeplink: 'daily',
    },
  ]),

  house_ads_enabled: false,
  house_ads_fallback_only: true,
  house_ads_apps: JSON.stringify([
    {
      package: 'com.dotwidgets.pro',
      title: 'Dot Widgets',
      text: 'Dot-matrix widgets for your home screen',
      icon_url: '',
      cta: 'Install',
      weight: 1,
    },
  ]),

  update_min_version_code: 0,
  update_recommended_version_code: 0,

  analytics_enabled: true,

  surges_enabled: true,
  surges_step: 1000,
  surges_bomb_moves: 8,
  tide_enabled: true,
  tide_every_moves: 10,

  arrow_mode_enabled: true,
  arrow_interstitial_every: 10,
  arrow_interstitial_min_interval_sec: 60,
};

interface AppServicesPlugin {
  getAppInfo(): Promise<AppInfo>;
  getRemoteSwitches(): Promise<RemoteSwitchesState>;
  getConsentStatus(): Promise<ConsentStatusSnapshot>;
  requestConsentInfo(): Promise<ConsentStatusSnapshot>;
  showPrivacyOptionsForm(): Promise<ConsentStatusSnapshot>;
  getAdsState(): Promise<AdsStateSnapshot>;
  setForceTestAds(options: { enabled: boolean }): Promise<AdsStateSnapshot>;
  setBannerPlacement(options: { screen: string }): Promise<{ heightDp: number }>;
  showGameOverInterstitial(): Promise<{ shown: boolean }>;
  showArrowInterstitial(): Promise<{ shown: boolean }>;
  preloadInterstitial(): Promise<void>;
  showRewardedAd(options: { rewardType: RewardType }): Promise<{ rewarded: boolean; adFreeUntilMs: number }>;
  showNativeAdSlot(options: { left: number; top: number; width: number; height: number }): Promise<{ loaded: boolean }>;
  hideNativeAdSlot(): Promise<void>;
  onLevelCompleted(options: { isNewHighScore: boolean }): Promise<{ reviewShown: boolean }>;
  forceDebugReview(): Promise<{ reviewShown: boolean }>;
  openRateApp(): Promise<void>;
  sendFeedback(): Promise<void>;
  getNotificationSettings(): Promise<NotificationSettingsSnapshot>;
  setDailyReminderSettings(options: {
    enabled: boolean;
    hour: number;
    minute: number;
  }): Promise<NotificationSettingsSnapshot>;
  requestNotificationPermissionAfterAction(): Promise<{ granted: boolean }>;
  markDailyChallengeCompleted(): Promise<void>;
  consumePendingDeeplink(): Promise<{ deeplink: string | null }>;
  forceDebugNotification(): Promise<{ sent: boolean }>;
  getHouseAdsState(): Promise<HouseAdsStateSnapshot>;
  pickHouseAd(options: { admobLoaded: boolean; placement: string }): Promise<{ ad: HouseAdItem | null }>;
  recordHouseAdShown(options: { targetPackage: string; placement: string }): Promise<void>;
  openHouseAd(options: { targetPackage: string; placement: string }): Promise<void>;
  setForceHouseAds(options: { enabled: boolean }): Promise<HouseAdsStateSnapshot>;
  getUpdateState(): Promise<UpdateStateSnapshot>;
  startFlexibleUpdate(): Promise<void>;
  completeFlexibleUpdate(): Promise<void>;
  setDebugUpdateMode(options: { mode: string }): Promise<UpdateStateSnapshot>;
  logScreenView(options: { screenName: string }): Promise<void>;
  logEvent(options: { name: ProductEventName; params?: Record<string, string | number> }): Promise<void>;
  forceTestCrash(): Promise<void>;
  addListener(
    eventName: 'remoteSwitchesUpdated',
    listenerFunc: (switches: RemoteSwitchesState) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'consentStatusUpdated',
    listenerFunc: (status: ConsentStatusSnapshot) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'adsStateUpdated',
    listenerFunc: (state: AdsStateSnapshot) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'bannerHeightChanged',
    listenerFunc: (data: { heightDp: number }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'deepLinkReceived',
    listenerFunc: (data: { deeplink: string }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'updateStateUpdated',
    listenerFunc: (state: UpdateStateSnapshot) => void,
  ): Promise<PluginListenerHandle>;
}

const NativeAppServices = registerPlugin<AppServicesPlugin>('AppServices');

const isNativeAndroid = (): boolean =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

export async function getAppInfo(): Promise<AppInfo> {
  if (!isNativeAndroid()) {
    return {
      versionName: 'web',
      versionCode: 0,
      packageName: 'com.blockmasterpuzzle',
      isDebug: Boolean((import.meta as { env?: { DEV?: boolean } }).env?.DEV),
      firebaseInitialized: false,
    };
  }
  try {
    return await NativeAppServices.getAppInfo();
  } catch {
    return {
      versionName: '1.2.0',
      versionCode: 7,
      packageName: 'com.blockmasterpuzzle',
      isDebug: false,
      firebaseInitialized: false,
    };
  }
}

export async function getRemoteSwitches(): Promise<RemoteSwitchesState> {
  if (!isNativeAndroid()) {
    return { ...DEFAULT_REMOTE_SWITCHES };
  }
  try {
    return await NativeAppServices.getRemoteSwitches();
  } catch {
    return { ...DEFAULT_REMOTE_SWITCHES };
  }
}

export async function onRemoteSwitchesUpdated(
  cb: (switches: RemoteSwitchesState) => void,
): Promise<() => void> {
  if (!isNativeAndroid()) {
    return () => {};
  }
  try {
    const handle = await NativeAppServices.addListener('remoteSwitchesUpdated', cb);
    return () => {
      void handle.remove();
    };
  } catch {
    return () => {};
  }
}

export async function forceTestCrash(): Promise<void> {
  if (!isNativeAndroid()) return;
  await NativeAppServices.forceTestCrash();
}

export async function getConsentStatus(): Promise<ConsentStatusSnapshot> {
  if (!isNativeAndroid()) {
    return { ...DEFAULT_CONSENT_STATUS };
  }
  try {
    return await NativeAppServices.getConsentStatus();
  } catch {
    return { ...DEFAULT_CONSENT_STATUS };
  }
}

export async function requestConsentInfo(): Promise<ConsentStatusSnapshot> {
  if (!isNativeAndroid()) {
    return { ...DEFAULT_CONSENT_STATUS };
  }
  try {
    return await NativeAppServices.requestConsentInfo();
  } catch {
    return { ...DEFAULT_CONSENT_STATUS };
  }
}

export async function showPrivacyOptionsForm(): Promise<ConsentStatusSnapshot> {
  if (!isNativeAndroid()) {
    return { ...DEFAULT_CONSENT_STATUS };
  }
  try {
    return await NativeAppServices.showPrivacyOptionsForm();
  } catch {
    return { ...DEFAULT_CONSENT_STATUS };
  }
}

export async function onConsentStatusUpdated(
  cb: (status: ConsentStatusSnapshot) => void,
): Promise<() => void> {
  if (!isNativeAndroid()) {
    return () => {};
  }
  try {
    const handle = await NativeAppServices.addListener('consentStatusUpdated', cb);
    return () => {
      void handle.remove();
    };
  } catch {
    return () => {};
  }
}

export async function logScreenView(screenName: string): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await NativeAppServices.logScreenView({ screenName });
  } catch {
    // No-op fallback
  }
}

export async function logProductEvent(
  name: ProductEventName,
  params?: Record<string, string | number>,
): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await NativeAppServices.logEvent({ name, params });
  } catch {
    // No-op fallback
  }
}

export async function getAdsState(): Promise<AdsStateSnapshot> {
  if (!isNativeAndroid()) {
    return { ...DEFAULT_ADS_STATE };
  }
  try {
    return await NativeAppServices.getAdsState();
  } catch {
    return { ...DEFAULT_ADS_STATE };
  }
}

export async function setForceTestAds(enabled: boolean): Promise<AdsStateSnapshot> {
  if (!isNativeAndroid()) {
    return { ...DEFAULT_ADS_STATE };
  }
  try {
    return await NativeAppServices.setForceTestAds({ enabled });
  } catch {
    return { ...DEFAULT_ADS_STATE };
  }
}

export async function setBannerPlacement(screen: string): Promise<number> {
  if (!isNativeAndroid()) return 0;
  try {
    const res = await NativeAppServices.setBannerPlacement({ screen });
    return res.heightDp ?? 0;
  } catch {
    return 0;
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(fallback), ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      () => {
        window.clearTimeout(timer);
        resolve(fallback);
      },
    );
  });
}

export async function showGameOverInterstitial(): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  try {
    const res = await withTimeout(NativeAppServices.showGameOverInterstitial(), 2500, { shown: false });
    return Boolean(res.shown);
  } catch {
    return false;
  }
}

/** Temple Arrows interstitial (own time gap from Remote Config); false if none was shown */
export async function showArrowInterstitial(): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  try {
    const res = await withTimeout(NativeAppServices.showArrowInterstitial(), 2500, { shown: false });
    return Boolean(res.shown);
  } catch {
    return false;
  }
}

/** Start loading an interstitial now, so the next one is ready when needed */
export async function preloadInterstitial(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await NativeAppServices.preloadInterstitial();
  } catch {
    // No-op fallback
  }
}

export async function showRewardedAd(
  rewardType: RewardType,
): Promise<{ rewarded: boolean; adFreeUntilMs: number }> {
  if (!isNativeAndroid()) {
    return { rewarded: false, adFreeUntilMs: 0 };
  }
  try {
    const res = await withTimeout(
      NativeAppServices.showRewardedAd({ rewardType }),
      2500,
      { rewarded: false, adFreeUntilMs: 0 },
    );
    if (res.rewarded) {
      usePlayerStore.getState().recordRewardedAdWatched();
    }
    return res;
  } catch {
    return { rewarded: false, adFreeUntilMs: 0 };
  }
}

export async function showNativeAdSlot(rect: {
  left: number;
  top: number;
  width: number;
  height: number;
}): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  try {
    const res = await NativeAppServices.showNativeAdSlot(rect);
    return Boolean(res.loaded);
  } catch {
    return false;
  }
}

export async function hideNativeAdSlot(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await NativeAppServices.hideNativeAdSlot();
  } catch {
    // No-op fallback
  }
}

export async function onAdsStateUpdated(
  cb: (state: AdsStateSnapshot) => void,
): Promise<() => void> {
  if (!isNativeAndroid()) {
    return () => {};
  }
  try {
    const handle = await NativeAppServices.addListener('adsStateUpdated', cb);
    return () => {
      void handle.remove();
    };
  } catch {
    return () => {};
  }
}

export async function onBannerHeightChanged(
  cb: (heightDp: number) => void,
): Promise<() => void> {
  if (!isNativeAndroid()) {
    return () => {};
  }
  try {
    const handle = await NativeAppServices.addListener('bannerHeightChanged', (d) =>
      cb(d.heightDp ?? 0),
    );
    return () => {
      void handle.remove();
    };
  } catch {
    return () => {};
  }
}

export async function notifyLevelCompleted(isNewHighScore: boolean): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  try {
    const res = await NativeAppServices.onLevelCompleted({ isNewHighScore });
    return Boolean(res.reviewShown);
  } catch {
    return false;
  }
}

export async function forceDebugReview(): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  try {
    const res = await NativeAppServices.forceDebugReview();
    return Boolean(res.reviewShown);
  } catch {
    return false;
  }
}

export async function openRateApp(): Promise<void> {
  if (!isNativeAndroid()) {
    window.open('https://play.google.com/store/apps/details?id=com.blockmasterpuzzle', '_blank', 'noopener');
    return;
  }
  try {
    await NativeAppServices.openRateApp();
  } catch {
    // No-op fallback
  }
}

/**
 * Opens Google Play for rating and only triggers `onResult(true)` if the user
 * actually leaves the app and stays away for at least `minAwayMs` (default 8s),
 * preventing instant tap-and-back farming.
 * (Google Play does not expose a technical API to verify review submission.)
 */
export async function openRateAppWithVerification(
  onResult: (completed: boolean) => void,
  minAwayMs = 8000
): Promise<void> {
  const startedAt = Date.now();
  let leftApp = false;
  let settled = false;
  let appListener: PluginListenerHandle | undefined;
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const cleanup = () => {
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('focus', onFocus);
    void appListener?.remove();
    if (timeoutId) clearTimeout(timeoutId);
  };

  const finish = () => {
    if (settled) return;
    settled = true;
    cleanup();
    const awayMs = Date.now() - startedAt;
    onResult(leftApp && awayMs >= minAwayMs);
  };

  const onVisibility = () => {
    if (document.hidden) {
      leftApp = true;
    } else if (leftApp) {
      finish();
    }
  };

  const onFocus = () => {
    if (leftApp && Date.now() - startedAt >= 1000) {
      finish();
    }
  };

  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('focus', onFocus);

  if (isNativeAndroid()) {
    try {
      appListener = await CapApp.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) {
          leftApp = true;
        } else if (leftApp) {
          finish();
        }
      });
    } catch {
      // Fall back to visibilitychange/focus listeners
    }
  }

  // Fallback cleanup if user never returns within 3 minutes
  timeoutId = setTimeout(cleanup, 180_000);
  await openRateApp();
}

export const PRIVACY_POLICY_URL = 'https://block-master-puzzle-app.web.app/privacy-policy';

export async function openPrivacyPolicy(): Promise<void> {
  window.open(PRIVACY_POLICY_URL, '_blank', 'noopener');
}

export async function sendFeedback(): Promise<void> {
  if (!isNativeAndroid()) {
    window.location.href = 'mailto:mkparmar.131@gmail.com?subject=Block%20Master%20Puzzle%20Feedback';
    return;
  }
  try {
    await NativeAppServices.sendFeedback();
  } catch {
    // No-op fallback
  }
}

export async function getNotificationSettings(): Promise<NotificationSettingsSnapshot> {
  if (!isNativeAndroid()) {
    return { ...DEFAULT_NOTIFICATION_SETTINGS };
  }
  try {
    return await NativeAppServices.getNotificationSettings();
  } catch {
    return { ...DEFAULT_NOTIFICATION_SETTINGS };
  }
}

export async function setDailyReminderSettings(
  enabled: boolean,
  hour: number,
  minute: number,
): Promise<NotificationSettingsSnapshot> {
  if (!isNativeAndroid()) {
    return { ...DEFAULT_NOTIFICATION_SETTINGS, enabled, hour, minute };
  }
  try {
    return await NativeAppServices.setDailyReminderSettings({ enabled, hour, minute });
  } catch {
    return { ...DEFAULT_NOTIFICATION_SETTINGS };
  }
}

export async function requestNotificationPermissionAfterAction(): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  try {
    const res = await NativeAppServices.requestNotificationPermissionAfterAction();
    return Boolean(res.granted);
  } catch {
    return false;
  }
}

export async function markDailyChallengeCompleted(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await NativeAppServices.markDailyChallengeCompleted();
  } catch {
    // No-op fallback
  }
}

export async function consumePendingDeeplink(): Promise<string | null> {
  if (!isNativeAndroid()) return null;
  try {
    const res = await NativeAppServices.consumePendingDeeplink();
    return res.deeplink ?? null;
  } catch {
    return null;
  }
}

export async function onDeepLinkReceived(
  cb: (deeplink: string) => void,
): Promise<() => void> {
  if (!isNativeAndroid()) {
    return () => {};
  }
  try {
    const handle = await NativeAppServices.addListener('deepLinkReceived', (d) => {
      if (d?.deeplink) cb(d.deeplink);
    });
    return () => {
      void handle.remove();
    };
  } catch {
    return () => {};
  }
}

export async function forceDebugNotification(): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  try {
    const res = await NativeAppServices.forceDebugNotification();
    return Boolean(res.sent);
  } catch {
    return false;
  }
}

export async function getHouseAdsState(): Promise<HouseAdsStateSnapshot> {
  const defaultApps: HouseAdItem[] = JSON.parse(DEFAULT_REMOTE_SWITCHES.house_ads_apps);
  if (!isNativeAndroid()) {
    return {
      houseAdsEnabled: false,
      fallbackOnly: true,
      forceHouseAds: false,
      apps: defaultApps.filter((a) => a.package && a.package !== 'com.blockmasterpuzzle'),
    };
  }
  try {
    return await NativeAppServices.getHouseAdsState();
  } catch {
    return {
      houseAdsEnabled: false,
      fallbackOnly: true,
      forceHouseAds: false,
      apps: defaultApps,
    };
  }
}

export async function pickHouseAd(
  admobLoaded: boolean,
  placement: string,
): Promise<HouseAdItem | null> {
  if (!isNativeAndroid()) return null;
  try {
    const res = await NativeAppServices.pickHouseAd({ admobLoaded, placement });
    return res.ad ?? null;
  } catch {
    return null;
  }
}

export async function recordHouseAdShown(targetPackage: string, placement: string): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await NativeAppServices.recordHouseAdShown({ targetPackage, placement });
  } catch {
    // No-op fallback
  }
}

export async function openHouseAd(targetPackage: string, placement: string): Promise<void> {
  const pkg = targetPackage?.trim() || 'com.dotwidgets.pro';
  const fallbackUrl =
    pkg === 'com.dotwidgets.pro'
      ? 'https://play.google.com/store/apps/details?id=com.dotwidgets.pro&hl=en_IN'
      : `https://play.google.com/store/apps/details?id=${encodeURIComponent(pkg)}`;
  if (!isNativeAndroid()) {
    window.open(fallbackUrl, '_blank', 'noopener');
    return;
  }
  try {
    await NativeAppServices.openHouseAd({ targetPackage: pkg, placement });
  } catch {
    window.open(fallbackUrl, '_blank', 'noopener');
  }
}

export async function setForceHouseAds(enabled: boolean): Promise<HouseAdsStateSnapshot> {
  if (!isNativeAndroid()) {
    return await getHouseAdsState();
  }
  try {
    return await NativeAppServices.setForceHouseAds({ enabled });
  } catch {
    return await getHouseAdsState();
  }
}

export async function getUpdateState(): Promise<UpdateStateSnapshot> {
  if (!isNativeAndroid()) {
    return { ...DEFAULT_UPDATE_STATE };
  }
  try {
    return await NativeAppServices.getUpdateState();
  } catch {
    return { ...DEFAULT_UPDATE_STATE };
  }
}

export async function startFlexibleUpdate(): Promise<void> {
  if (!isNativeAndroid()) {
    window.open('https://play.google.com/store/apps/details?id=com.blockmasterpuzzle', '_blank', 'noopener');
    return;
  }
  try {
    await NativeAppServices.startFlexibleUpdate();
  } catch {
    // No-op fallback
  }
}

export async function completeFlexibleUpdate(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await NativeAppServices.completeFlexibleUpdate();
  } catch {
    // No-op fallback
  }
}

export async function setDebugUpdateMode(mode: '' | 'recommended' | 'required'): Promise<UpdateStateSnapshot> {
  if (!isNativeAndroid()) {
    return { ...DEFAULT_UPDATE_STATE, mode: mode || 'none' };
  }
  try {
    return await NativeAppServices.setDebugUpdateMode({ mode });
  } catch {
    return { ...DEFAULT_UPDATE_STATE };
  }
}

export async function onUpdateStateUpdated(
  cb: (state: UpdateStateSnapshot) => void,
): Promise<() => void> {
  if (!isNativeAndroid()) {
    return () => {};
  }
  try {
    const handle = await NativeAppServices.addListener('updateStateUpdated', cb);
    return () => {
      void handle.remove();
    };
  } catch {
    return () => {};
  }
}
