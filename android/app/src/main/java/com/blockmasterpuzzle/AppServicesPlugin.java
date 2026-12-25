package com.blockmasterpuzzle;

import android.Manifest;
import android.app.Activity;
import android.app.Application;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;

import com.blockmasterpuzzle.ads.AdsGate;
import com.blockmasterpuzzle.ads.BannerAdController;
import com.blockmasterpuzzle.ads.HouseAdsManager;
import com.blockmasterpuzzle.ads.InterstitialAdController;
import com.blockmasterpuzzle.ads.NativeAdController;
import com.blockmasterpuzzle.ads.RewardedAdController;
import com.blockmasterpuzzle.analytics.AnalyticsLogger;
import com.blockmasterpuzzle.config.RemoteSwitches;
import com.blockmasterpuzzle.consent.ConsentManager;
import com.blockmasterpuzzle.notifications.NotificationPrefs;
import com.blockmasterpuzzle.notifications.NotificationScheduler;
import com.blockmasterpuzzle.review.ReviewPromptManager;
import com.blockmasterpuzzle.updates.UpdateManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import org.json.JSONException;

/**
 * Capacitor bridge exposing native Firebase, UMP consent, analytics, AdMob ads, review, notifications, and debug utilities.
 */
@CapacitorPlugin(
        name = "AppServices",
        permissions = {
                @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "notifications")
        }
)
public class AppServicesPlugin extends Plugin {
    private static volatile AppServicesPlugin activeInstance;
    private final BannerAdController bannerController = new BannerAdController();
    private final NativeAdController nativeController = new NativeAdController();
    private String currentBannerScreen = "";

    private final Runnable switchesListener = () -> {
        emitRemoteSwitches();
        refreshAdsAndEmitState();
        emitUpdateState();
    };
    private final Runnable consentListener = () -> {
        emitConsentStatus();
        refreshAdsAndEmitState();
    };
    private final Runnable updateListener = this::emitUpdateState;

    @Override
    public void load() {
        super.load();
        activeInstance = this;
        RemoteSwitches.getInstance(getContext()).addListener(switchesListener);
        ConsentManager.getInstance(getContext()).addListener(consentListener);
        UpdateManager.getInstance(getContext()).addListener(updateListener);
    }

    @Override
    protected void handleOnPause() {
        bannerController.onPause();
        super.handleOnPause();
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        UpdateManager.getInstance(getContext()).checkDownloadedOnResume();
        Activity activity = getActivity();
        if (activity != null && !currentBannerScreen.isEmpty()) {
            activity.runOnUiThread(() ->
                    bannerController.onResume(activity, this::emitBannerHeight)
            );
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (activeInstance == this) {
            activeInstance = null;
        }
        RemoteSwitches.getInstance(getContext()).removeListener(switchesListener);
        ConsentManager.getInstance(getContext()).removeListener(consentListener);
        UpdateManager.getInstance(getContext()).removeListener(updateListener);
        bannerController.destroy();
        nativeController.destroy();
        super.handleOnDestroy();
    }

    public static void notifyDeepLinkIfActive(String deeplink) {
        AppServicesPlugin instance = activeInstance;
        if (instance != null && deeplink != null && !deeplink.isEmpty()) {
            JSObject payload = new JSObject();
            payload.put("deeplink", deeplink);
            instance.notifyListeners("deepLinkReceived", payload);
        }
    }

    private void refreshAdsAndEmitState() {
        Activity activity = getActivity();
        if (activity == null) {
            emitAdsState();
            return;
        }
        activity.runOnUiThread(() -> {
            InterstitialAdController.getInstance().preload(activity);
            RewardedAdController.getInstance().preload(activity);
            if (!currentBannerScreen.isEmpty()) {
                bannerController.setScreenPlacement(activity, currentBannerScreen, this::emitBannerHeight);
            }
            emitAdsState();
        });
    }

    private void emitRemoteSwitches() {
        try {
            JSObject payload = JSObject.fromJSONObject(
                    RemoteSwitches.getInstance(getContext()).toJsonObject()
            );
            notifyListeners("remoteSwitchesUpdated", payload);
        } catch (JSONException ignored) {
        }
    }

    private void emitConsentStatus() {
        try {
            JSObject payload = JSObject.fromJSONObject(
                    ConsentManager.getInstance(getContext()).getSnapshot().toJsonObject()
            );
            notifyListeners("consentStatusUpdated", payload);
        } catch (JSONException ignored) {
        }
    }

    private void emitAdsState() {
        try {
            JSObject payload = JSObject.fromJSONObject(
                    AdsGate.getInstance(getContext()).toJsonObject()
            );
            payload.put("bannerHeightDp", bannerController.getCurrentHeightDp());
            notifyListeners("adsStateUpdated", payload);
        } catch (JSONException ignored) {
        }
    }

    private void emitBannerHeight(int heightDp) {
        JSObject payload = new JSObject();
        payload.put("heightDp", heightDp);
        notifyListeners("bannerHeightChanged", payload);
        emitAdsState();
    }

    private void emitUpdateState() {
        try {
            JSObject payload = JSObject.fromJSONObject(
                    UpdateManager.getInstance(getContext()).toJsonObject()
            );
            notifyListeners("updateStateUpdated", payload);
        } catch (JSONException ignored) {
        }
    }

    @PluginMethod
    public void getAppInfo(PluginCall call) {
        JSObject result = new JSObject();
        String versionName = BuildConfig.VERSION_NAME;
        long versionCode = BuildConfig.VERSION_CODE;

        try {
            PackageManager pm = getContext().getPackageManager();
            PackageInfo info = pm.getPackageInfo(getContext().getPackageName(), 0);
            if (info.versionName != null) {
                versionName = info.versionName;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                versionCode = info.getLongVersionCode();
            } else {
                @SuppressWarnings("deprecation")
                long legacyCode = info.versionCode;
                versionCode = legacyCode;
            }
        } catch (Exception ignored) {
        }

        boolean firebaseInit = false;
        Application app = getActivity() != null ? getActivity().getApplication() : null;
        if (app instanceof BlockMasterApplication) {
            firebaseInit = ((BlockMasterApplication) app).isFirebaseInitialized();
        }

        result.put("versionName", versionName);
        result.put("versionCode", versionCode);
        result.put("packageName", getContext().getPackageName());
        result.put("isDebug", BuildConfig.DEBUG);
        result.put("firebaseInitialized", firebaseInit);
        call.resolve(result);
    }

    @PluginMethod
    public void getRemoteSwitches(PluginCall call) {
        try {
            JSObject payload = JSObject.fromJSONObject(
                    RemoteSwitches.getInstance(getContext()).toJsonObject()
            );
            call.resolve(payload);
        } catch (JSONException e) {
            call.reject("Failed to serialize remote switches", e);
        }
    }

    @PluginMethod
    public void getConsentStatus(PluginCall call) {
        try {
            JSObject payload = JSObject.fromJSONObject(
                    ConsentManager.getInstance(getContext()).getSnapshot().toJsonObject()
            );
            call.resolve(payload);
        } catch (JSONException e) {
            call.reject("Failed to serialize consent status", e);
        }
    }

    @PluginMethod
    public void requestConsentInfo(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            getConsentStatus(call);
            return;
        }
        activity.runOnUiThread(() ->
                ConsentManager.getInstance(getContext()).requestConsentInfo(activity, snapshot -> {
                    try {
                        call.resolve(JSObject.fromJSONObject(snapshot.toJsonObject()));
                    } catch (JSONException e) {
                        call.reject("Failed to serialize consent status", e);
                    }
                })
        );
    }

    @PluginMethod
    public void showPrivacyOptionsForm(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }
        activity.runOnUiThread(() ->
                ConsentManager.getInstance(getContext()).showPrivacyOptionsForm(activity, snapshot -> {
                    try {
                        call.resolve(JSObject.fromJSONObject(snapshot.toJsonObject()));
                    } catch (JSONException e) {
                        call.reject("Failed to serialize consent status", e);
                    }
                })
        );
    }

    @PluginMethod
    public void getAdsState(PluginCall call) {
        try {
            JSObject payload = JSObject.fromJSONObject(
                    AdsGate.getInstance(getContext()).toJsonObject()
            );
            payload.put("bannerHeightDp", bannerController.getCurrentHeightDp());
            call.resolve(payload);
        } catch (JSONException e) {
            call.reject("Failed to serialize ads state", e);
        }
    }

    @PluginMethod
    public void setForceTestAds(PluginCall call) {
        if (!BuildConfig.DEBUG) {
            call.reject("Force test ads is only available in debug builds.");
            return;
        }
        boolean enabled = call.getBoolean("enabled", false);
        AdsGate.getInstance(getContext()).setForceTestAdsEnabled(enabled);
        refreshAdsAndEmitState();
        getAdsState(call);
    }

    @PluginMethod
    public void setBannerPlacement(PluginCall call) {
        String screen = call.getString("screen", "");
        currentBannerScreen = screen != null ? screen : "";
        Activity activity = getActivity();
        if (activity == null) {
            JSObject res = new JSObject();
            res.put("heightDp", 0);
            call.resolve(res);
            return;
        }
        activity.runOnUiThread(() -> {
            bannerController.setScreenPlacement(activity, currentBannerScreen, this::emitBannerHeight);
            JSObject res = new JSObject();
            res.put("heightDp", bannerController.getCurrentHeightDp());
            call.resolve(res);
        });
    }

    @PluginMethod
    public void showGameOverInterstitial(PluginCall call) {
        AdsGate.getInstance(getContext()).incrementAndGetGameOverCount();
        Activity activity = getActivity();
        if (activity == null) {
            JSObject res = new JSObject();
            res.put("shown", false);
            call.resolve(res);
            return;
        }
        activity.runOnUiThread(() ->
                InterstitialAdController.getInstance().showAfterGameOver(activity, shown -> {
                    emitAdsState();
                    JSObject res = new JSObject();
                    res.put("shown", shown);
                    call.resolve(res);
                })
        );
    }

    @PluginMethod
    public void showArrowInterstitial(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            JSObject res = new JSObject();
            res.put("shown", false);
            call.resolve(res);
            return;
        }
        activity.runOnUiThread(() ->
                InterstitialAdController.getInstance().showForArrows(activity, shown -> {
                    emitAdsState();
                    JSObject res = new JSObject();
                    res.put("shown", shown);
                    call.resolve(res);
                })
        );
    }

    @PluginMethod
    public void preloadInterstitial(PluginCall call) {
        Activity activity = getActivity();
        if (activity != null) {
            activity.runOnUiThread(() -> InterstitialAdController.getInstance().preload(activity));
        }
        call.resolve();
    }

    @PluginMethod
    public void showRewardedAd(PluginCall call) {
        String rewardType = call.getString("rewardType", "continue_game");
        Activity activity = getActivity();
        if (activity == null) {
            JSObject res = new JSObject();
            res.put("rewarded", false);
            res.put("adFreeUntilMs", 0L);
            call.resolve(res);
            return;
        }
        activity.runOnUiThread(() ->
                RewardedAdController.getInstance().show(
                        activity,
                        rewardType != null ? rewardType : "continue_game",
                        (rewarded, adFreeUntilMs) -> {
                            emitAdsState();
                            JSObject res = new JSObject();
                            res.put("rewarded", rewarded);
                            res.put("adFreeUntilMs", adFreeUntilMs);
                            call.resolve(res);
                        }
                )
        );
    }

    @PluginMethod
    public void showNativeAdSlot(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            JSObject res = new JSObject();
            res.put("loaded", false);
            call.resolve(res);
            return;
        }
        int left = call.getInt("left", 0);
        int top = call.getInt("top", 0);
        int width = call.getInt("width", 320);
        int height = call.getInt("height", 0);
        activity.runOnUiThread(() ->
                nativeController.showAtSlot(activity, left, top, width, height, loaded -> {
                    JSObject res = new JSObject();
                    res.put("loaded", loaded);
                    call.resolve(res);
                })
        );
    }

    @PluginMethod
    public void hideNativeAdSlot(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        activity.runOnUiThread(() -> {
            nativeController.hide();
            call.resolve();
        });
    }

    @PluginMethod
    public void logScreenView(PluginCall call) {
        String screenName = call.getString("screenName");
        if (screenName != null && !screenName.trim().isEmpty()) {
            AnalyticsLogger.getInstance(getContext()).logScreenView(screenName.trim());
        }
        call.resolve();
    }

    @PluginMethod
    public void logEvent(PluginCall call) {
        String name = call.getString("name");
        JSObject params = call.getObject("params");
        if (name != null && !name.trim().isEmpty()) {
            AnalyticsLogger.getInstance(getContext()).logAllowlistedEvent(name.trim(), params);
        }
        call.resolve();
    }

    @PluginMethod
    public void forceTestCrash(PluginCall call) {
        if (!BuildConfig.DEBUG) {
            call.reject("Test crash is only available in debug builds.");
            return;
        }
        call.resolve();
        new Handler(Looper.getMainLooper()).post(() -> {
            throw new RuntimeException("Block Master Debug Test Crash");
        });
    }

    @PluginMethod
    public void onLevelCompleted(PluginCall call) {
        boolean isNewHighScore = call.getBoolean("isNewHighScore", false);
        Activity activity = getActivity();
        if (activity == null) {
            JSObject res = new JSObject();
            res.put("reviewShown", false);
            call.resolve(res);
            return;
        }
        activity.runOnUiThread(() ->
                ReviewPromptManager.getInstance(getContext()).onLevelCompleted(activity, isNewHighScore, launched -> {
                    JSObject res = new JSObject();
                    res.put("reviewShown", launched);
                    call.resolve(res);
                })
        );
    }

    @PluginMethod
    public void forceDebugReview(PluginCall call) {
        if (!BuildConfig.DEBUG) {
            call.reject("Debug review test is only available in debug builds.");
            return;
        }
        Activity activity = getActivity();
        if (activity == null) {
            JSObject res = new JSObject();
            res.put("reviewShown", false);
            call.resolve(res);
            return;
        }
        activity.runOnUiThread(() ->
                ReviewPromptManager.getInstance(getContext()).forceDebugReview(activity, launched -> {
                    JSObject res = new JSObject();
                    res.put("reviewShown", launched);
                    call.resolve(res);
                })
        );
    }

    @PluginMethod
    public void openRateApp(PluginCall call) {
        ReviewPromptManager.openPlayListing(getContext());
        call.resolve();
    }

    @PluginMethod
    public void sendFeedback(PluginCall call) {
        ReviewPromptManager.sendFeedbackEmail(getContext());
        call.resolve();
    }

    @PluginMethod
    public void getNotificationSettings(PluginCall call) {
        call.resolve(buildNotificationSettings());
    }

    @PluginMethod
    public void setDailyReminderSettings(PluginCall call) {
        boolean enabled = call.getBoolean("enabled", false);
        NotificationPrefs prefs = NotificationPrefs.getInstance(getContext());
        int hour = call.getInt("hour", prefs.getReminderHour());
        int minute = call.getInt("minute", prefs.getReminderMinute());

        prefs.setReminderTime(hour, minute);

        if (enabled && !NotificationScheduler.hasPermission(getContext())) {
            requestPermissionForAlias("notifications", call, "onReminderPermissionResult");
            return;
        }

        prefs.setUserDailyEnabled(enabled);
        NotificationScheduler.syncSchedule(getContext());
        call.resolve(buildNotificationSettings());
    }

    @PermissionCallback
    private void onReminderPermissionResult(PluginCall call) {
        NotificationPrefs prefs = NotificationPrefs.getInstance(getContext());
        boolean granted = NotificationScheduler.hasPermission(getContext());
        prefs.setUserDailyEnabled(granted);
        NotificationScheduler.syncSchedule(getContext());
        call.resolve(buildNotificationSettings());
    }

    @PluginMethod
    public void requestNotificationPermissionAfterAction(PluginCall call) {
        NotificationPrefs prefs = NotificationPrefs.getInstance(getContext());
        if (NotificationScheduler.hasPermission(getContext()) || prefs.wasPermissionAskedAfterAction()) {
            JSObject res = new JSObject();
            res.put("granted", NotificationScheduler.hasPermission(getContext()));
            call.resolve(res);
            return;
        }
        prefs.markPermissionAskedAfterAction();
        requestPermissionForAlias("notifications", call, "onAfterActionPermissionResult");
    }

    @PermissionCallback
    private void onAfterActionPermissionResult(PluginCall call) {
        boolean granted = NotificationScheduler.hasPermission(getContext());
        if (granted) {
            NotificationPrefs.getInstance(getContext()).setUserDailyEnabled(true);
            NotificationScheduler.syncSchedule(getContext());
        }
        JSObject res = new JSObject();
        res.put("granted", granted);
        call.resolve(res);
    }

    @PluginMethod
    public void markDailyChallengeCompleted(PluginCall call) {
        NotificationPrefs.getInstance(getContext()).markDailyChallengeCompletedToday();
        call.resolve();
    }

    @PluginMethod
    public void consumePendingDeeplink(PluginCall call) {
        String link = NotificationPrefs.getInstance(getContext()).consumePendingDeeplink();
        JSObject res = new JSObject();
        res.put("deeplink", link);
        call.resolve(res);
    }

    @PluginMethod
    public void forceDebugNotification(PluginCall call) {
        if (!BuildConfig.DEBUG) {
            call.reject("Debug notification test is only available in debug builds.");
            return;
        }
        if (!NotificationScheduler.hasPermission(getContext())) {
            requestPermissionForAlias("notifications", call, "onDebugNotifPermissionResult");
            return;
        }
        boolean sent = NotificationScheduler.showDebugTestNotification(getContext());
        JSObject res = new JSObject();
        res.put("sent", sent);
        call.resolve(res);
    }

    @PermissionCallback
    private void onDebugNotifPermissionResult(PluginCall call) {
        boolean sent = NotificationScheduler.showDebugTestNotification(getContext());
        JSObject res = new JSObject();
        res.put("sent", sent);
        call.resolve(res);
    }

    private JSObject buildNotificationSettings() {
        NotificationPrefs prefs = NotificationPrefs.getInstance(getContext());
        JSObject res = new JSObject();
        res.put("enabled", prefs.isUserDailyEnabled());
        res.put("hour", prefs.getReminderHour());
        res.put("minute", prefs.getReminderMinute());
        res.put("permissionGranted", NotificationScheduler.hasPermission(getContext()));
        res.put("remoteEnabled", RemoteSwitches.getInstance(getContext()).isDailyNotifEnabled());
        return res;
    }

    @PluginMethod
    public void getHouseAdsState(PluginCall call) {
        try {
            JSObject payload = JSObject.fromJSONObject(
                    HouseAdsManager.getInstance(getContext()).toStateJsonObject()
            );
            call.resolve(payload);
        } catch (JSONException e) {
            call.reject("Failed to serialize house ads state", e);
        }
    }

    @PluginMethod
    public void pickHouseAd(PluginCall call) {
        boolean admobLoaded = call.getBoolean("admobLoaded", false);
        HouseAdsManager.HouseAdItem item = HouseAdsManager.getInstance(getContext())
                .pickForPlacement(admobLoaded);
        JSObject res = new JSObject();
        if (item != null) {
            try {
                res.put("ad", JSObject.fromJSONObject(item.toJsonObject()));
            } catch (JSONException e) {
                res.put("ad", JSObject.NULL);
            }
        } else {
            res.put("ad", JSObject.NULL);
        }
        call.resolve(res);
    }

    @PluginMethod
    public void recordHouseAdShown(PluginCall call) {
        String targetPackage = call.getString("targetPackage", "");
        String placement = call.getString("placement", "unknown");
        if (targetPackage != null && !targetPackage.trim().isEmpty()) {
            AnalyticsLogger.getInstance(getContext()).logHouseAdShown(
                    targetPackage.trim(),
                    placement != null ? placement : "unknown"
            );
        }
        call.resolve();
    }

    @PluginMethod
    public void openHouseAd(PluginCall call) {
        String targetPackage = call.getString("targetPackage", "");
        String placement = call.getString("placement", "unknown");
        if (targetPackage != null && !targetPackage.trim().isEmpty()) {
            HouseAdsManager.getInstance(getContext()).openTrackedPlayStore(
                    targetPackage.trim(),
                    placement != null ? placement : "unknown"
            );
        }
        call.resolve();
    }

    @PluginMethod
    public void setForceHouseAds(PluginCall call) {
        if (!BuildConfig.DEBUG) {
            call.reject("Force house ads is only available in debug builds.");
            return;
        }
        boolean enabled = call.getBoolean("enabled", false);
        HouseAdsManager.getInstance(getContext()).setForceHouseAdsEnabled(enabled);
        getHouseAdsState(call);
    }

    @PluginMethod
    public void getUpdateState(PluginCall call) {
        try {
            JSObject payload = JSObject.fromJSONObject(
                    UpdateManager.getInstance(getContext()).toJsonObject()
            );
            call.resolve(payload);
        } catch (JSONException e) {
            call.reject("Failed to serialize update state", e);
        }
    }

    @PluginMethod
    public void startFlexibleUpdate(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        activity.runOnUiThread(() ->
                UpdateManager.getInstance(getContext()).startFlexibleUpdate(activity, call::resolve)
        );
    }

    @PluginMethod
    public void completeFlexibleUpdate(PluginCall call) {
        UpdateManager.getInstance(getContext()).completeFlexibleUpdate();
        call.resolve();
    }

    @PluginMethod
    public void setDebugUpdateMode(PluginCall call) {
        if (!BuildConfig.DEBUG) {
            call.reject("Debug update mode is only available in debug builds.");
            return;
        }
        String mode = call.getString("mode", "");
        UpdateManager.getInstance(getContext()).setDebugModeOverride(mode);
        getUpdateState(call);
    }
}
