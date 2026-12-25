package com.blockmasterpuzzle.config;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.annotation.VisibleForTesting;

import com.blockmasterpuzzle.BuildConfig;
import com.blockmasterpuzzle.R;
import com.google.firebase.FirebaseApp;
import com.google.firebase.remoteconfig.ConfigUpdate;
import com.google.firebase.remoteconfig.ConfigUpdateListener;
import com.google.firebase.remoteconfig.FirebaseRemoteConfig;
import com.google.firebase.remoteconfig.FirebaseRemoteConfigException;
import com.google.firebase.remoteconfig.FirebaseRemoteConfigSettings;

import org.json.JSONException;
import org.json.JSONObject;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CopyOnWriteArraySet;

/**
 * Single source of truth for all Firebase Remote Config feature switches and thresholds.
 * Falls back transparently to in-app defaults if Firebase is unavailable or unconfigured.
 */
public class RemoteSwitches {
    private static final String TAG = "RemoteSwitches";

    // Ads keys
    public static final String KEY_ADS_ENABLED = "ads_enabled";
    public static final String KEY_ADS_BANNER_ENABLED = "ads_banner_enabled";
    public static final String KEY_ADS_NATIVE_ENABLED = "ads_native_enabled";
    public static final String KEY_ADS_INTERSTITIAL_ENABLED = "ads_interstitial_enabled";
    public static final String KEY_ADS_REWARDED_ENABLED = "ads_rewarded_enabled";
    public static final String KEY_ADS_APP_OPEN_ENABLED = "ads_app_open_enabled";
    public static final String KEY_ADS_INTERSTITIAL_MIN_INTERVAL_SEC = "ads_interstitial_min_interval_sec";
    public static final String KEY_ADS_INTERSTITIAL_MAX_PER_DAY = "ads_interstitial_max_per_day";
    public static final String KEY_ADS_NATIVE_EVERY_N = "ads_native_every_n";
    public static final String KEY_ADS_GRACE_PERIOD_DAYS = "ads_grace_period_days";

    // Rating keys
    public static final String KEY_REVIEW_ENABLED = "review_enabled";
    public static final String KEY_REVIEW_MIN_DAYS = "review_min_days";
    public static final String KEY_REVIEW_MIN_LAUNCHES = "review_min_launches";
    public static final String KEY_REVIEW_MIN_ACTIONS = "review_min_actions";
    public static final String KEY_REVIEW_COOLDOWN_DAYS = "review_cooldown_days";

    // Notifications keys
    public static final String KEY_NOTIF_DAILY_ENABLED = "notif_daily_enabled";
    public static final String KEY_NOTIF_DAILY_HOUR = "notif_daily_hour";
    public static final String KEY_NOTIF_DAILY_SKIP_IF_OPENED_TODAY = "notif_daily_skip_if_opened_today";
    public static final String KEY_NOTIF_STOP_AFTER_IGNORED = "notif_stop_after_ignored";
    public static final String KEY_NOTIF_MAX_PER_DAY = "notif_max_per_day";
    public static final String KEY_NOTIF_DAILY_MESSAGES = "notif_daily_messages";

    // House ads keys
    public static final String KEY_HOUSE_ADS_ENABLED = "house_ads_enabled";
    public static final String KEY_HOUSE_ADS_FALLBACK_ONLY = "house_ads_fallback_only";
    public static final String KEY_HOUSE_ADS_APPS = "house_ads_apps";

    // Updates keys
    public static final String KEY_UPDATE_MIN_VERSION_CODE = "update_min_version_code";
    public static final String KEY_UPDATE_RECOMMENDED_VERSION_CODE = "update_recommended_version_code";

    // Analytics keys
    public static final String KEY_ANALYTICS_ENABLED = "analytics_enabled";

    // Temple Surges (a surprise every N points in Classic)
    public static final String KEY_SURGES_ENABLED = "surges_enabled";
    public static final String KEY_SURGES_STEP = "surges_step";
    public static final String KEY_SURGES_BOMB_MOVES = "surges_bomb_moves";

    // Rising Tide mode (a new row pushes in every N moves, faster over the run)
    public static final String KEY_TIDE_ENABLED = "tide_enabled";
    public static final String KEY_TIDE_EVERY_MOVES = "tide_every_moves";

    // Temple Arrows mode (off hides the entry cards; a level in progress can still finish)
    public static final String KEY_ARROW_MODE_ENABLED = "arrow_mode_enabled";
    public static final String KEY_ARROW_INTERSTITIAL_EVERY = "arrow_interstitial_every";
    public static final String KEY_ARROW_INTERSTITIAL_MIN_INTERVAL_SEC = "arrow_interstitial_min_interval_sec";

    public static final String DEFAULT_NOTIF_DAILY_MESSAGES_JSON =
            "[{\"title\":\"Your daily puzzle is ready\",\"text\":\"A fresh 8x8 daily challenge awaits. Keep your streak going!\",\"deeplink\":\"daily\"}," +
            "{\"title\":\"Daily Challenge Awaits\",\"text\":\"Your daily puzzle is ready — clear lines to earn bonus time!\",\"deeplink\":\"daily\"}," +
            "{\"title\":\"Keep Your Streak Alive\",\"text\":\"Today's daily puzzle is ready to play in Block Master.\",\"deeplink\":\"daily\"}]";

    public static final String DEFAULT_HOUSE_ADS_APPS_JSON =
            "[{\"package\":\"com.dotwidgets.pro\",\"title\":\"Dot Widgets\",\"text\":\"Dot-matrix widgets for your home screen\",\"icon_url\":\"\",\"cta\":\"Install\",\"weight\":1}]";

    public interface ConfigSource {
        boolean getBoolean(String key, boolean fallback);
        long getLong(String key, long fallback);
        String getString(String key, String fallback);
    }

    public static final class DefaultsConfigSource implements ConfigSource {
        private static final Map<String, Object> DEFAULTS;
        static {
            Map<String, Object> map = new LinkedHashMap<>();
            // Ads
            map.put(KEY_ADS_ENABLED, false);
            map.put(KEY_ADS_BANNER_ENABLED, false);
            map.put(KEY_ADS_NATIVE_ENABLED, false);
            map.put(KEY_ADS_INTERSTITIAL_ENABLED, false);
            map.put(KEY_ADS_REWARDED_ENABLED, false);
            map.put(KEY_ADS_APP_OPEN_ENABLED, false);
            map.put(KEY_ADS_INTERSTITIAL_MIN_INTERVAL_SEC, 300L);
            map.put(KEY_ADS_INTERSTITIAL_MAX_PER_DAY, 2L);
            map.put(KEY_ADS_NATIVE_EVERY_N, 10L);
            map.put(KEY_ADS_GRACE_PERIOD_DAYS, 2L);
            // Rating
            map.put(KEY_REVIEW_ENABLED, false);
            map.put(KEY_REVIEW_MIN_DAYS, 3L);
            map.put(KEY_REVIEW_MIN_LAUNCHES, 5L);
            map.put(KEY_REVIEW_MIN_ACTIONS, 2L);
            map.put(KEY_REVIEW_COOLDOWN_DAYS, 60L);
            // Notifications
            map.put(KEY_NOTIF_DAILY_ENABLED, false);
            map.put(KEY_NOTIF_DAILY_HOUR, 19L);
            map.put(KEY_NOTIF_DAILY_SKIP_IF_OPENED_TODAY, true);
            map.put(KEY_NOTIF_STOP_AFTER_IGNORED, 5L);
            map.put(KEY_NOTIF_MAX_PER_DAY, 1L);
            map.put(KEY_NOTIF_DAILY_MESSAGES, DEFAULT_NOTIF_DAILY_MESSAGES_JSON);
            // House ads
            map.put(KEY_HOUSE_ADS_ENABLED, false);
            map.put(KEY_HOUSE_ADS_FALLBACK_ONLY, true);
            map.put(KEY_HOUSE_ADS_APPS, DEFAULT_HOUSE_ADS_APPS_JSON);
            // Updates
            map.put(KEY_UPDATE_MIN_VERSION_CODE, 0L);
            map.put(KEY_UPDATE_RECOMMENDED_VERSION_CODE, 0L);
            // Analytics
            map.put(KEY_ANALYTICS_ENABLED, true);

            map.put(KEY_SURGES_ENABLED, true);
            map.put(KEY_SURGES_STEP, 1000L);
            map.put(KEY_SURGES_BOMB_MOVES, 8L);

            map.put(KEY_TIDE_ENABLED, true);
            map.put(KEY_TIDE_EVERY_MOVES, 10L);

            map.put(KEY_ARROW_MODE_ENABLED, true);
            map.put(KEY_ARROW_INTERSTITIAL_EVERY, 10L);
            map.put(KEY_ARROW_INTERSTITIAL_MIN_INTERVAL_SEC, 60L);
            DEFAULTS = Collections.unmodifiableMap(map);
        }

        @Override
        public boolean getBoolean(String key, boolean fallback) {
            Object value = DEFAULTS.get(key);
            return value instanceof Boolean ? (Boolean) value : fallback;
        }

        @Override
        public long getLong(String key, long fallback) {
            Object value = DEFAULTS.get(key);
            return value instanceof Number ? ((Number) value).longValue() : fallback;
        }

        @Override
        public String getString(String key, String fallback) {
            Object value = DEFAULTS.get(key);
            return value instanceof String ? (String) value : fallback;
        }
    }

    private static final class FirebaseConfigSource implements ConfigSource {
        private final FirebaseRemoteConfig remoteConfig;
        private final DefaultsConfigSource defaults = new DefaultsConfigSource();

        FirebaseConfigSource(FirebaseRemoteConfig remoteConfig) {
            this.remoteConfig = remoteConfig;
        }

        @Override
        public boolean getBoolean(String key, boolean fallback) {
            try {
                if (remoteConfig.getValue(key).getSource() == FirebaseRemoteConfig.VALUE_SOURCE_STATIC) {
                    return defaults.getBoolean(key, fallback);
                }
                return remoteConfig.getBoolean(key);
            } catch (Exception e) {
                return defaults.getBoolean(key, fallback);
            }
        }

        @Override
        public long getLong(String key, long fallback) {
            try {
                if (remoteConfig.getValue(key).getSource() == FirebaseRemoteConfig.VALUE_SOURCE_STATIC) {
                    return defaults.getLong(key, fallback);
                }
                return remoteConfig.getLong(key);
            } catch (Exception e) {
                return defaults.getLong(key, fallback);
            }
        }

        @Override
        public String getString(String key, String fallback) {
            try {
                if (remoteConfig.getValue(key).getSource() == FirebaseRemoteConfig.VALUE_SOURCE_STATIC) {
                    return defaults.getString(key, fallback);
                }
                String value = remoteConfig.getString(key);
                return value != null && !value.isEmpty() ? value : defaults.getString(key, fallback);
            } catch (Exception e) {
                return defaults.getString(key, fallback);
            }
        }
    }

    private static volatile RemoteSwitches instance;

    private final Context appContext;
    private final Handler mainHandler;
    private final Set<Runnable> listeners = new CopyOnWriteArraySet<>();
    private volatile ConfigSource source;
    private volatile boolean initialized = false;

    private RemoteSwitches(Context context) {
        this.appContext = context.getApplicationContext();
        this.mainHandler = new Handler(Looper.getMainLooper());
        this.source = new DefaultsConfigSource();
    }

    @VisibleForTesting
    public RemoteSwitches(ConfigSource source) {
        this.appContext = null;
        this.mainHandler = null;
        this.source = source != null ? source : new DefaultsConfigSource();
    }

    public static RemoteSwitches getInstance(@NonNull Context context) {
        if (instance == null) {
            synchronized (RemoteSwitches.class) {
                if (instance == null) {
                    instance = new RemoteSwitches(context);
                }
            }
        }
        return instance;
    }

    public synchronized void initAndFetch() {
        if (initialized || appContext == null) {
            return;
        }
        initialized = true;

        if (FirebaseApp.getApps(appContext).isEmpty()) {
            Log.i(TAG, "FirebaseApp not initialized (missing google-services.json?); using in-app defaults.");
            return;
        }

        try {
            FirebaseRemoteConfig rc = FirebaseRemoteConfig.getInstance();
            this.source = new FirebaseConfigSource(rc);

            long minFetchInterval = BuildConfig.DEBUG ? 60L : 3600L;
            FirebaseRemoteConfigSettings settings = new FirebaseRemoteConfigSettings.Builder()
                    .setMinimumFetchIntervalInSeconds(minFetchInterval)
                    .build();
            rc.setConfigSettingsAsync(settings);
            rc.setDefaultsAsync(R.xml.remote_config_defaults);

            rc.fetchAndActivate().addOnCompleteListener(task -> {
                if (task.isSuccessful()) {
                    Log.d(TAG, "Remote Config fetchAndActivate succeeded (updated=" + task.getResult() + ")");
                    notifyListeners();
                } else {
                    Log.w(TAG, "Remote Config fetchAndActivate failed; continuing with defaults/cached.", task.getException());
                }
            });

            rc.addOnConfigUpdateListener(new ConfigUpdateListener() {
                @Override
                public void onUpdate(@NonNull ConfigUpdate configUpdate) {
                    Log.d(TAG, "Real-time Remote Config update received: " + configUpdate.getUpdatedKeys());
                    rc.activate().addOnCompleteListener(task -> notifyListeners());
                }

                @Override
                public void onError(@NonNull FirebaseRemoteConfigException error) {
                    Log.w(TAG, "Real-time Remote Config update error", error);
                }
            });
        } catch (Exception e) {
            Log.w(TAG, "Failed to initialize Firebase Remote Config; using in-app defaults.", e);
            this.source = new DefaultsConfigSource();
        }
    }

    public void addListener(@NonNull Runnable listener) {
        listeners.add(listener);
    }

    public void removeListener(@NonNull Runnable listener) {
        listeners.remove(listener);
    }

    private void notifyListeners() {
        Runnable dispatch = () -> {
            for (Runnable listener : listeners) {
                listener.run();
            }
        };
        if (mainHandler != null) {
            mainHandler.post(dispatch);
        } else {
            dispatch.run();
        }
    }

    // ── Ads ──────────────────────────────────────────────────────────────────────

    public boolean isAdsEnabled() {
        return source.getBoolean(KEY_ADS_ENABLED, false);
    }

    public boolean isBannerEnabled() {
        return isAdsEnabled() && source.getBoolean(KEY_ADS_BANNER_ENABLED, false);
    }

    public boolean isNativeEnabled() {
        return isAdsEnabled() && source.getBoolean(KEY_ADS_NATIVE_ENABLED, false);
    }

    public boolean isInterstitialEnabled() {
        return isAdsEnabled() && source.getBoolean(KEY_ADS_INTERSTITIAL_ENABLED, false);
    }

    public boolean isRewardedEnabled() {
        return isAdsEnabled() && source.getBoolean(KEY_ADS_REWARDED_ENABLED, false);
    }

    public boolean isAppOpenEnabled() {
        return isAdsEnabled() && source.getBoolean(KEY_ADS_APP_OPEN_ENABLED, false);
    }

    public long getInterstitialMinIntervalSec() {
        return Math.max(0L, source.getLong(KEY_ADS_INTERSTITIAL_MIN_INTERVAL_SEC, 300L));
    }

    public int getInterstitialMaxPerDay() {
        return (int) Math.max(0L, source.getLong(KEY_ADS_INTERSTITIAL_MAX_PER_DAY, 2L));
    }

    public int getNativeEveryN() {
        return (int) Math.max(1L, source.getLong(KEY_ADS_NATIVE_EVERY_N, 10L));
    }

    public int getAdsGracePeriodDays() {
        return (int) Math.max(0L, source.getLong(KEY_ADS_GRACE_PERIOD_DAYS, 2L));
    }

    // ── Rating ───────────────────────────────────────────────────────────────────

    public boolean isReviewEnabled() {
        return source.getBoolean(KEY_REVIEW_ENABLED, false);
    }

    public int getReviewMinDays() {
        return (int) Math.max(0L, source.getLong(KEY_REVIEW_MIN_DAYS, 3L));
    }

    public int getReviewMinLaunches() {
        return (int) Math.max(0L, source.getLong(KEY_REVIEW_MIN_LAUNCHES, 5L));
    }

    public int getReviewMinActions() {
        return (int) Math.max(0L, source.getLong(KEY_REVIEW_MIN_ACTIONS, 2L));
    }

    public int getReviewCooldownDays() {
        return (int) Math.max(0L, source.getLong(KEY_REVIEW_COOLDOWN_DAYS, 60L));
    }

    // ── Notifications ────────────────────────────────────────────────────────────

    public boolean isDailyNotifEnabled() {
        return source.getBoolean(KEY_NOTIF_DAILY_ENABLED, false);
    }

    public int getDailyNotifHour() {
        long hour = source.getLong(KEY_NOTIF_DAILY_HOUR, 19L);
        return (int) Math.max(0L, Math.min(23L, hour));
    }

    public boolean shouldSkipNotifIfOpenedToday() {
        return source.getBoolean(KEY_NOTIF_DAILY_SKIP_IF_OPENED_TODAY, true);
    }

    public int getNotifStopAfterIgnored() {
        return (int) Math.max(1L, source.getLong(KEY_NOTIF_STOP_AFTER_IGNORED, 5L));
    }

    public int getNotifMaxPerDay() {
        return (int) Math.max(0L, source.getLong(KEY_NOTIF_MAX_PER_DAY, 1L));
    }

    public String getDailyNotifMessagesJson() {
        return source.getString(KEY_NOTIF_DAILY_MESSAGES, DEFAULT_NOTIF_DAILY_MESSAGES_JSON);
    }

    // ── House ads ────────────────────────────────────────────────────────────────

    public boolean isHouseAdsEnabled() {
        return source.getBoolean(KEY_HOUSE_ADS_ENABLED, false);
    }

    public boolean isHouseAdsFallbackOnly() {
        return source.getBoolean(KEY_HOUSE_ADS_FALLBACK_ONLY, true);
    }

    public String getHouseAdsAppsJson() {
        return source.getString(KEY_HOUSE_ADS_APPS, DEFAULT_HOUSE_ADS_APPS_JSON);
    }

    // ── Updates ──────────────────────────────────────────────────────────────────

    public long getUpdateMinVersionCode() {
        return Math.max(0L, source.getLong(KEY_UPDATE_MIN_VERSION_CODE, 0L));
    }

    public long getUpdateRecommendedVersionCode() {
        return Math.max(0L, source.getLong(KEY_UPDATE_RECOMMENDED_VERSION_CODE, 0L));
    }

    // ── Analytics ────────────────────────────────────────────────────────────────

    public boolean isAnalyticsEnabled() {
        return source.getBoolean(KEY_ANALYTICS_ENABLED, true);
    }

    public boolean isSurgesEnabled() {
        return source.getBoolean(KEY_SURGES_ENABLED, true);
    }

    public long getSurgesStep() {
        return source.getLong(KEY_SURGES_STEP, 1000L);
    }

    public long getSurgesBombMoves() {
        return source.getLong(KEY_SURGES_BOMB_MOVES, 8L);
    }

    public boolean isTideEnabled() {
        return source.getBoolean(KEY_TIDE_ENABLED, true);
    }

    public long getTideEveryMoves() {
        return source.getLong(KEY_TIDE_EVERY_MOVES, 10L);
    }

    public boolean isArrowModeEnabled() {
        return source.getBoolean(KEY_ARROW_MODE_ENABLED, true);
    }

    /** Temple Arrows levels between interstitials, never below 1 */
    public long getArrowInterstitialEvery() {
        return Math.max(1L, source.getLong(KEY_ARROW_INTERSTITIAL_EVERY, 10L));
    }

    /** Seconds between Temple Arrows interstitials (Restart, Try Again, Next Level), never below 0 */
    public long getArrowInterstitialMinIntervalSec() {
        return Math.max(0L, source.getLong(KEY_ARROW_INTERSTITIAL_MIN_INTERVAL_SEC, 60L));
    }

    public JSONObject toJsonObject() {
        JSONObject obj = new JSONObject();
        try {
            obj.put(KEY_ADS_ENABLED, isAdsEnabled());
            obj.put(KEY_ADS_BANNER_ENABLED, isBannerEnabled());
            obj.put(KEY_ADS_NATIVE_ENABLED, isNativeEnabled());
            obj.put(KEY_ADS_INTERSTITIAL_ENABLED, isInterstitialEnabled());
            obj.put(KEY_ADS_REWARDED_ENABLED, isRewardedEnabled());
            obj.put(KEY_ADS_APP_OPEN_ENABLED, isAppOpenEnabled());
            obj.put(KEY_ADS_INTERSTITIAL_MIN_INTERVAL_SEC, getInterstitialMinIntervalSec());
            obj.put(KEY_ADS_INTERSTITIAL_MAX_PER_DAY, getInterstitialMaxPerDay());
            obj.put(KEY_ADS_NATIVE_EVERY_N, getNativeEveryN());
            obj.put(KEY_ADS_GRACE_PERIOD_DAYS, getAdsGracePeriodDays());

            obj.put(KEY_REVIEW_ENABLED, isReviewEnabled());
            obj.put(KEY_REVIEW_MIN_DAYS, getReviewMinDays());
            obj.put(KEY_REVIEW_MIN_LAUNCHES, getReviewMinLaunches());
            obj.put(KEY_REVIEW_MIN_ACTIONS, getReviewMinActions());
            obj.put(KEY_REVIEW_COOLDOWN_DAYS, getReviewCooldownDays());

            obj.put(KEY_NOTIF_DAILY_ENABLED, isDailyNotifEnabled());
            obj.put(KEY_NOTIF_DAILY_HOUR, getDailyNotifHour());
            obj.put(KEY_NOTIF_DAILY_SKIP_IF_OPENED_TODAY, shouldSkipNotifIfOpenedToday());
            obj.put(KEY_NOTIF_STOP_AFTER_IGNORED, getNotifStopAfterIgnored());
            obj.put(KEY_NOTIF_MAX_PER_DAY, getNotifMaxPerDay());
            obj.put(KEY_NOTIF_DAILY_MESSAGES, getDailyNotifMessagesJson());

            obj.put(KEY_HOUSE_ADS_ENABLED, isHouseAdsEnabled());
            obj.put(KEY_HOUSE_ADS_FALLBACK_ONLY, isHouseAdsFallbackOnly());
            obj.put(KEY_HOUSE_ADS_APPS, getHouseAdsAppsJson());

            obj.put(KEY_UPDATE_MIN_VERSION_CODE, getUpdateMinVersionCode());
            obj.put(KEY_UPDATE_RECOMMENDED_VERSION_CODE, getUpdateRecommendedVersionCode());

            obj.put(KEY_ANALYTICS_ENABLED, isAnalyticsEnabled());

            obj.put(KEY_SURGES_ENABLED, isSurgesEnabled());
            obj.put(KEY_SURGES_STEP, getSurgesStep());
            obj.put(KEY_SURGES_BOMB_MOVES, getSurgesBombMoves());

            obj.put(KEY_TIDE_ENABLED, isTideEnabled());
            obj.put(KEY_TIDE_EVERY_MOVES, getTideEveryMoves());

            obj.put(KEY_ARROW_MODE_ENABLED, isArrowModeEnabled());
            obj.put(KEY_ARROW_INTERSTITIAL_EVERY, getArrowInterstitialEvery());
            obj.put(KEY_ARROW_INTERSTITIAL_MIN_INTERVAL_SEC, getArrowInterstitialMinIntervalSec());
        } catch (JSONException e) {
            Log.w(TAG, "Error serializing RemoteSwitches", e);
        }
        return obj;
    }
}
