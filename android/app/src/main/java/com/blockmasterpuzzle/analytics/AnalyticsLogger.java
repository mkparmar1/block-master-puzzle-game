package com.blockmasterpuzzle.analytics;

import android.content.Context;
import android.os.Bundle;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.annotation.VisibleForTesting;

import com.blockmasterpuzzle.BuildConfig;
import com.blockmasterpuzzle.config.RemoteSwitches;
import com.blockmasterpuzzle.consent.ConsentModeMapper;
import com.google.firebase.FirebaseApp;
import com.google.firebase.analytics.FirebaseAnalytics;
import com.google.firebase.analytics.FirebaseAnalytics.ConsentStatus;
import com.google.firebase.analytics.FirebaseAnalytics.ConsentType;

import org.json.JSONObject;

import java.util.Arrays;
import java.util.Collections;
import java.util.EnumMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Map;
import java.util.Set;

/**
 * Product-only Firebase Analytics wrapper.
 * Disabled in debug builds, gated by analytics_enabled kill switch and UMP Consent Mode v2.
 */
public class AnalyticsLogger {
    private static final String TAG = "AnalyticsLogger";

    public static final String EVENT_SCREEN_VIEW = "screen_view";
    public static final String EVENT_LEVEL_COMPLETED = "level_completed";
    public static final String EVENT_GAME_OVER = "game_over";
    public static final String EVENT_HIGH_SCORE = "high_score";
    public static final String EVENT_REVIEW_PROMPT_SHOWN = "review_prompt_shown";
    public static final String EVENT_NOTIFICATION_SHOWN = "notification_shown";
    public static final String EVENT_NOTIFICATION_OPEN = "notification_open";
    public static final String EVENT_HOUSE_AD_SHOWN = "house_ad_shown";
    public static final String EVENT_HOUSE_AD_CLICK = "house_ad_click";
    public static final String EVENT_SURGE_REACHED = "surge_reached";
    public static final String EVENT_BOMB_DEFUSED = "bomb_defused";
    public static final String EVENT_BOMB_EXPLODED = "bomb_exploded";
    // Temple Arrows mode
    public static final String EVENT_ARROW_LEVEL_START = "arrow_level_start";
    public static final String EVENT_ARROW_LEVEL_COMPLETE = "arrow_level_complete";
    public static final String EVENT_ARROW_LEVEL_FAIL = "arrow_level_fail";
    public static final String EVENT_ARROW_HINT_USED = "arrow_hint_used";

    private static final Set<String> ALLOWED_EVENTS = Collections.unmodifiableSet(new HashSet<>(Arrays.asList(
            EVENT_SCREEN_VIEW,
            EVENT_LEVEL_COMPLETED,
            EVENT_GAME_OVER,
            EVENT_HIGH_SCORE,
            EVENT_REVIEW_PROMPT_SHOWN,
            EVENT_NOTIFICATION_SHOWN,
            EVENT_NOTIFICATION_OPEN,
            EVENT_HOUSE_AD_SHOWN,
            EVENT_HOUSE_AD_CLICK,
            EVENT_SURGE_REACHED,
            EVENT_BOMB_DEFUSED,
            EVENT_BOMB_EXPLODED,
            EVENT_ARROW_LEVEL_START,
            EVENT_ARROW_LEVEL_COMPLETE,
            EVENT_ARROW_LEVEL_FAIL,
            EVENT_ARROW_HINT_USED
    )));

    private static final Set<String> ALLOWED_PARAMS = Collections.unmodifiableSet(new HashSet<>(Arrays.asList(
            "screen_name",
            "screen_class",
            "level",
            "mode",
            "score",
            "channel",
            "deeplink",
            "target_package",
            "placement",
            "kind",
            "lives_left"
    )));

    private static volatile AnalyticsLogger instance;

    private final Context appContext;
    private final RemoteSwitches remoteSwitches;
    private final boolean firebaseAvailable;

    private AnalyticsLogger(Context context) {
        this.appContext = context.getApplicationContext();
        this.remoteSwitches = RemoteSwitches.getInstance(this.appContext);
        this.firebaseAvailable = !FirebaseApp.getApps(this.appContext).isEmpty();
        this.remoteSwitches.addListener(this::syncCollectionEnabled);
        syncCollectionEnabled();
    }

    public static AnalyticsLogger getInstance(@NonNull Context context) {
        if (instance == null) {
            synchronized (AnalyticsLogger.class) {
                if (instance == null) {
                    instance = new AnalyticsLogger(context);
                }
            }
        }
        return instance;
    }

    public boolean isCollectionAllowed() {
        return isCollectionAllowed(BuildConfig.DEBUG, remoteSwitches.isAnalyticsEnabled(), firebaseAvailable);
    }

    @VisibleForTesting
    static boolean isCollectionAllowed(boolean isDebug, boolean analyticsEnabled, boolean firebaseAvailable) {
        return !isDebug && analyticsEnabled && firebaseAvailable;
    }

    @VisibleForTesting
    static boolean isAllowedEvent(String eventName) {
        return eventName != null && ALLOWED_EVENTS.contains(eventName);
    }

    @VisibleForTesting
    static boolean isAllowedParam(String paramName) {
        return paramName != null && ALLOWED_PARAMS.contains(paramName);
    }

    public void syncCollectionEnabled() {
        if (!firebaseAvailable) {
            return;
        }
        try {
            boolean enabled = isCollectionAllowed();
            FirebaseAnalytics.getInstance(appContext).setAnalyticsCollectionEnabled(enabled);
        } catch (Exception e) {
            Log.w(TAG, "Failed to update analytics collection state", e);
        }
    }

    public void applyConsentMode(@NonNull ConsentModeMapper.ConsentSignals signals) {
        if (!firebaseAvailable) {
            return;
        }
        try {
            Map<ConsentType, ConsentStatus> consentMap = new EnumMap<>(ConsentType.class);
            consentMap.put(ConsentType.AD_STORAGE, signals.adStorageGranted ? ConsentStatus.GRANTED : ConsentStatus.DENIED);
            consentMap.put(ConsentType.ANALYTICS_STORAGE, signals.analyticsStorageGranted ? ConsentStatus.GRANTED : ConsentStatus.DENIED);
            consentMap.put(ConsentType.AD_USER_DATA, signals.adUserDataGranted ? ConsentStatus.GRANTED : ConsentStatus.DENIED);
            consentMap.put(ConsentType.AD_PERSONALIZATION, signals.adPersonalizationGranted ? ConsentStatus.GRANTED : ConsentStatus.DENIED);
            FirebaseAnalytics.getInstance(appContext).setConsent(consentMap);
        } catch (Exception e) {
            Log.w(TAG, "Failed to apply Consent Mode v2 flags", e);
        }
    }

    public void logScreenView(@NonNull String screenName) {
        Bundle bundle = new Bundle();
        bundle.putString("screen_name", screenName);
        bundle.putString("screen_class", screenName);
        logEventInternal(EVENT_SCREEN_VIEW, bundle);
    }

    public void logLevelCompleted(int level, @NonNull String mode) {
        Bundle bundle = new Bundle();
        bundle.putInt("level", level);
        bundle.putString("mode", mode);
        logEventInternal(EVENT_LEVEL_COMPLETED, bundle);
    }

    public void logGameOver(long score, @NonNull String mode) {
        Bundle bundle = new Bundle();
        bundle.putLong("score", score);
        bundle.putString("mode", mode);
        logEventInternal(EVENT_GAME_OVER, bundle);
    }

    public void logHighScore(long score, @NonNull String mode) {
        Bundle bundle = new Bundle();
        bundle.putLong("score", score);
        bundle.putString("mode", mode);
        logEventInternal(EVENT_HIGH_SCORE, bundle);
    }

    public void logReviewPromptShown() {
        logEventInternal(EVENT_REVIEW_PROMPT_SHOWN, null);
    }

    public void logNotificationShown(@NonNull String channel, @NonNull String deeplink) {
        Bundle bundle = new Bundle();
        bundle.putString("channel", channel);
        bundle.putString("deeplink", deeplink);
        logEventInternal(EVENT_NOTIFICATION_SHOWN, bundle);
    }

    public void logNotificationOpen(@NonNull String channel, @NonNull String deeplink) {
        Bundle bundle = new Bundle();
        bundle.putString("channel", channel);
        bundle.putString("deeplink", deeplink);
        logEventInternal(EVENT_NOTIFICATION_OPEN, bundle);
    }

    public void logHouseAdShown(@NonNull String targetPackage, @NonNull String placement) {
        Bundle bundle = new Bundle();
        bundle.putString("target_package", targetPackage);
        bundle.putString("placement", placement);
        logEventInternal(EVENT_HOUSE_AD_SHOWN, bundle);
    }

    public void logHouseAdClick(@NonNull String targetPackage, @NonNull String placement) {
        Bundle bundle = new Bundle();
        bundle.putString("target_package", targetPackage);
        bundle.putString("placement", placement);
        logEventInternal(EVENT_HOUSE_AD_CLICK, bundle);
    }

    public void logAllowlistedEvent(@NonNull String name, @Nullable JSONObject params) {
        if (!isAllowedEvent(name)) {
            Log.w(TAG, "Ignored non-allowlisted event: " + name);
            return;
        }
        Bundle bundle = new Bundle();
        if (params != null) {
            Iterator<String> keys = params.keys();
            while (keys.hasNext()) {
                String key = keys.next();
                if (!isAllowedParam(key)) {
                    continue;
                }
                Object val = params.opt(key);
                if (val instanceof Number) {
                    bundle.putLong(key, ((Number) val).longValue());
                } else if (val instanceof String) {
                    bundle.putString(key, (String) val);
                }
            }
        }
        logEventInternal(name, bundle.isEmpty() ? null : bundle);
    }

    private void logEventInternal(@NonNull String eventName, @Nullable Bundle params) {
        if (!isCollectionAllowed()) {
            return;
        }
        try {
            FirebaseAnalytics.getInstance(appContext).logEvent(eventName, params);
        } catch (Exception e) {
            Log.w(TAG, "Failed to log event " + eventName, e);
        }
    }
}
