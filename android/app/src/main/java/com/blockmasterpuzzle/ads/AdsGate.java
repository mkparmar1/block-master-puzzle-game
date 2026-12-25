package com.blockmasterpuzzle.ads;

import android.content.Context;
import android.content.SharedPreferences;

import androidx.annotation.NonNull;
import androidx.annotation.VisibleForTesting;

import com.blockmasterpuzzle.BuildConfig;
import com.blockmasterpuzzle.config.RemoteSwitches;
import com.blockmasterpuzzle.consent.ConsentManager;

import org.json.JSONException;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.TimeUnit;

/**
 * Central ad eligibility gate checking UMP consent, Remote Config switches,
 * install grace period, interstitial cooldown/daily caps, native cadence,
 * and optional 24-hour rewarded ad-free pass.
 */
public class AdsGate {
    private static final String PREFS_NAME = "block_master_ads_gate";
    private static final String KEY_FIRST_INSTALL_MS = "first_install_ms";
    private static final String KEY_LAST_INTERSTITIAL_MS = "last_interstitial_ms";
    private static final String KEY_LAST_ARROW_INTERSTITIAL_MS = "last_arrow_interstitial_ms";
    private static final String KEY_INTERSTITIAL_DAY = "interstitial_day";
    private static final String KEY_INTERSTITIAL_DAY_COUNT = "interstitial_day_count";
    private static final String KEY_AD_FREE_UNTIL_MS = "ad_free_until_ms";
    private static final String KEY_GAME_OVER_COUNT = "game_over_count";
    private static final String KEY_FORCE_TEST_ADS = "debug_force_test_ads";

    private static volatile AdsGate instance;

    private final Context appContext;
    private final SharedPreferences prefs;

    private AdsGate(Context context) {
        this.appContext = context.getApplicationContext();
        this.prefs = this.appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        if (!prefs.contains(KEY_FIRST_INSTALL_MS)) {
            prefs.edit().putLong(KEY_FIRST_INSTALL_MS, System.currentTimeMillis()).apply();
        }
    }

    public static AdsGate getInstance(@NonNull Context context) {
        if (instance == null) {
            synchronized (AdsGate.class) {
                if (instance == null) {
                    instance = new AdsGate(context);
                }
            }
        }
        return instance;
    }

    public boolean isForceTestAdsEnabled() {
        return BuildConfig.DEBUG && prefs.getBoolean(KEY_FORCE_TEST_ADS, false);
    }

    public void setForceTestAdsEnabled(boolean enabled) {
        if (!BuildConfig.DEBUG) {
            return;
        }
        prefs.edit().putBoolean(KEY_FORCE_TEST_ADS, enabled).apply();
    }

    public boolean canRequestAds() {
        return ConsentManager.getInstance(appContext).canRequestAds();
    }

    public boolean isAdFreeActive() {
        return System.currentTimeMillis() < prefs.getLong(KEY_AD_FREE_UNTIL_MS, 0L);
    }

    public long getAdFreeUntilMs() {
        return prefs.getLong(KEY_AD_FREE_UNTIL_MS, 0L);
    }

    public long grantAdFreeFor24Hours() {
        long until = System.currentTimeMillis() + TimeUnit.HOURS.toMillis(24);
        prefs.edit().putLong(KEY_AD_FREE_UNTIL_MS, until).apply();
        return until;
    }

    public int incrementAndGetGameOverCount() {
        int next = prefs.getInt(KEY_GAME_OVER_COUNT, 0) + 1;
        prefs.edit().putInt(KEY_GAME_OVER_COUNT, next).apply();
        return next;
    }

    public int getGameOverCount() {
        return prefs.getInt(KEY_GAME_OVER_COUNT, 0);
    }

    public void recordInterstitialShown() {
        long now = System.currentTimeMillis();
        String today = formatDay(now);
        String savedDay = prefs.getString(KEY_INTERSTITIAL_DAY, "");
        int count = today.equals(savedDay) ? prefs.getInt(KEY_INTERSTITIAL_DAY_COUNT, 0) : 0;
        prefs.edit()
                .putLong(KEY_LAST_INTERSTITIAL_MS, now)
                .putString(KEY_INTERSTITIAL_DAY, today)
                .putInt(KEY_INTERSTITIAL_DAY_COUNT, count + 1)
                .apply();
    }

    public boolean canShowBanner(@NonNull String screen) {
        if (!isScreenAllowedForBanner(screen)) {
            return false;
        }
        RemoteSwitches switches = RemoteSwitches.getInstance(appContext);
        // The bottom banner shows from the first day: the new-install grace period only holds
        // back the intrusive formats (interstitial, app open) and the Game Over native ad.
        return canShowPassiveAd(
                canRequestAds(),
                switches.isBannerEnabled(),
                !AdConfig.getBannerUnitId().isEmpty(),
                isForceTestAdsEnabled(),
                false,
                isAdFreeActive()
        );
    }

    public boolean canShowNative() {
        RemoteSwitches switches = RemoteSwitches.getInstance(appContext);
        if (!canShowPassiveAd(
                canRequestAds(),
                switches.isNativeEnabled(),
                !AdConfig.getNativeUnitId().isEmpty(),
                isForceTestAdsEnabled(),
                isWithinGracePeriod(switches.getAdsGracePeriodDays()),
                isAdFreeActive()
        )) {
            return false;
        }
        if (isForceTestAdsEnabled()) {
            return true;
        }
        return shouldShowNativeForCount(getGameOverCount(), switches.getNativeEveryN());
    }

    public boolean canShowInterstitial() {
        RemoteSwitches switches = RemoteSwitches.getInstance(appContext);
        if (!canShowPassiveAd(
                canRequestAds(),
                switches.isInterstitialEnabled(),
                !AdConfig.getInterstitialUnitId().isEmpty(),
                isForceTestAdsEnabled(),
                isWithinGracePeriod(switches.getAdsGracePeriodDays()),
                isAdFreeActive()
        )) {
            return false;
        }
        if (isForceTestAdsEnabled()) {
            return true;
        }
        long now = System.currentTimeMillis();
        String today = formatDay(now);
        String savedDay = prefs.getString(KEY_INTERSTITIAL_DAY, "");
        int todayCount = today.equals(savedDay) ? prefs.getInt(KEY_INTERSTITIAL_DAY_COUNT, 0) : 0;
        long lastShownMs = prefs.getLong(KEY_LAST_INTERSTITIAL_MS, 0L);
        return canShowInterstitialCaps(
                now,
                lastShownMs,
                todayCount,
                switches.getInterstitialMinIntervalSec(),
                switches.getInterstitialMaxPerDay()
        );
    }

    /**
     * Temple Arrows interstitial (before Restart / Try Again, between levels): the same consent,
     * Remote Config, grace-period and ad-free rules as every interstitial, but its own time gap
     * (arrow_interstitial_min_interval_sec) instead of the block game's interval and daily cap.
     */
    public boolean canShowArrowInterstitial() {
        RemoteSwitches switches = RemoteSwitches.getInstance(appContext);
        if (!canShowPassiveAd(
                canRequestAds(),
                switches.isInterstitialEnabled(),
                !AdConfig.getInterstitialUnitId().isEmpty(),
                isForceTestAdsEnabled(),
                isWithinGracePeriod(switches.getAdsGracePeriodDays()),
                isAdFreeActive()
        )) {
            return false;
        }
        if (isForceTestAdsEnabled()) {
            return true;
        }
        return canShowArrowInterstitialGap(
                System.currentTimeMillis(),
                prefs.getLong(KEY_LAST_ARROW_INTERSTITIAL_MS, 0L),
                switches.getArrowInterstitialMinIntervalSec()
        );
    }

    public void recordArrowInterstitialShown() {
        prefs.edit().putLong(KEY_LAST_ARROW_INTERSTITIAL_MS, System.currentTimeMillis()).apply();
    }

    @VisibleForTesting
    static boolean canShowArrowInterstitialGap(long nowMs, long lastShownMs, long minIntervalSec) {
        return lastShownMs <= 0L || nowMs - lastShownMs >= TimeUnit.SECONDS.toMillis(Math.max(0L, minIntervalSec));
    }

    public boolean canShowRewarded() {
        RemoteSwitches switches = RemoteSwitches.getInstance(appContext);
        return canShowRewardedPolicy(
                canRequestAds(),
                switches.isRewardedEnabled(),
                !AdConfig.getRewardedUnitId().isEmpty(),
                isForceTestAdsEnabled()
        );
    }

    public boolean canShowAppOpen() {
        RemoteSwitches switches = RemoteSwitches.getInstance(appContext);
        return canShowPassiveAd(
                canRequestAds(),
                switches.isAppOpenEnabled(),
                !AdConfig.getAppOpenUnitId().isEmpty(),
                false, // Keep App Open strictly controlled by Remote Config unless enabled
                isWithinGracePeriod(switches.getAdsGracePeriodDays()),
                isAdFreeActive()
        );
    }

    private boolean isWithinGracePeriod(int graceDays) {
        long installMs = prefs.getLong(KEY_FIRST_INSTALL_MS, System.currentTimeMillis());
        return isWithinGracePeriod(System.currentTimeMillis(), installMs, graceDays);
    }

    public JSONObject toJsonObject() {
        JSONObject obj = new JSONObject();
        try {
            obj.put("canRequestAds", canRequestAds());
            obj.put("forceTestAds", isForceTestAdsEnabled());
            obj.put("adFreeActive", isAdFreeActive());
            obj.put("adFreeUntilMs", getAdFreeUntilMs());
            obj.put("canShowBannerHome", canShowBanner("home"));
            obj.put("canShowNative", canShowNative());
            obj.put("canShowInterstitial", canShowInterstitial());
            obj.put("canShowRewarded", canShowRewarded());
            obj.put("canShowAppOpen", canShowAppOpen());
        } catch (JSONException ignored) {
        }
        return obj;
    }

    @VisibleForTesting
    static boolean isScreenAllowedForBanner(@NonNull String screen) {
        // Every app screen shows the bottom banner, except the tutorial (no ads during onboarding).
        // An empty screen name means splash or Game Over, which has its own native ad.
        switch (screen) {
            case "home":
            case "level-selection":
            case "modes":
            case "game":
            case "settings":
            case "leaderboard":
            case "daily":
            case "quests":
            case "journey":
            case "arrow":
                return true;
            default:
                return false;
        }
    }

    @VisibleForTesting
    static boolean isWithinGracePeriod(long nowMs, long firstInstallMs, int graceDays) {
        if (graceDays <= 0) {
            return false;
        }
        return (nowMs - firstInstallMs) < TimeUnit.DAYS.toMillis(graceDays);
    }

    @VisibleForTesting
    static boolean canShowPassiveAd(
            boolean canRequestAds,
            boolean remoteFormatEnabled,
            boolean hasAdUnitId,
            boolean forceTestAds,
            boolean withinGracePeriod,
            boolean adFreeActive
    ) {
        if (!canRequestAds || !hasAdUnitId || adFreeActive) {
            return false;
        }
        if (forceTestAds) {
            return true;
        }
        return remoteFormatEnabled && !withinGracePeriod;
    }

    @VisibleForTesting
    static boolean canShowRewardedPolicy(
            boolean canRequestAds,
            boolean remoteRewardedEnabled,
            boolean hasAdUnitId,
            boolean forceTestAds
    ) {
        if (!canRequestAds || !hasAdUnitId) {
            return false;
        }
        return forceTestAds || remoteRewardedEnabled;
    }

    @VisibleForTesting
    static boolean canShowInterstitialCaps(
            long nowMs,
            long lastShownMs,
            int todayCount,
            long minIntervalSec,
            int maxPerDay
    ) {
        if (maxPerDay <= 0 || todayCount >= maxPerDay) {
            return false;
        }
        if (lastShownMs > 0L && (nowMs - lastShownMs) < TimeUnit.SECONDS.toMillis(minIntervalSec)) {
            return false;
        }
        return true;
    }

    @VisibleForTesting
    static boolean shouldShowNativeForCount(int gameOverCount, int everyN) {
        if (gameOverCount <= 0) {
            return false;
        }
        if (everyN <= 1) {
            return true;
        }
        return (gameOverCount % everyN) == 0;
    }

    private static String formatDay(long timeMs) {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(timeMs));
    }
}
