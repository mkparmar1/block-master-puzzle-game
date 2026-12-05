import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';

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
  | 'house_ad_click';

export const DEFAULT_CONSENT_STATUS: ConsentStatusSnapshot = {
  canRequestAds: true,
  privacyOptionsRequired: false,
  adStorageGranted: false,
  adUserDataGranted: false,
  adPersonalizationGranted: false,
  analyticsStorageGranted: false,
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
};

interface AppServicesPlugin {
  getAppInfo(): Promise<AppInfo>;
  getRemoteSwitches(): Promise<RemoteSwitchesState>;
  getConsentStatus(): Promise<ConsentStatusSnapshot>;
  requestConsentInfo(): Promise<ConsentStatusSnapshot>;
  showPrivacyOptionsForm(): Promise<ConsentStatusSnapshot>;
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
      versionName: '1.0.2',
      versionCode: 3,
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
