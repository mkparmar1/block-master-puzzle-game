package com.blockmasterpuzzle.consent;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.blockmasterpuzzle.analytics.AnalyticsLogger;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

import org.json.JSONException;
import org.json.JSONObject;

import java.util.Set;
import java.util.concurrent.CopyOnWriteArraySet;

/**
 * Manages Google UMP consent flow, privacy options status, and Consent Mode v2 propagation.
 */
public class ConsentManager {
    private static final String TAG = "ConsentManager";

    public static final class ConsentSnapshot {
        public final boolean canRequestAds;
        public final boolean privacyOptionsRequired;
        public final boolean adStorageGranted;
        public final boolean adUserDataGranted;
        public final boolean adPersonalizationGranted;
        public final boolean analyticsStorageGranted;

        public ConsentSnapshot(
                boolean canRequestAds,
                boolean privacyOptionsRequired,
                ConsentModeMapper.ConsentSignals signals
        ) {
            this.canRequestAds = canRequestAds;
            this.privacyOptionsRequired = privacyOptionsRequired;
            this.adStorageGranted = signals.adStorageGranted;
            this.adUserDataGranted = signals.adUserDataGranted;
            this.adPersonalizationGranted = signals.adPersonalizationGranted;
            this.analyticsStorageGranted = signals.analyticsStorageGranted;
        }

        public JSONObject toJsonObject() {
            JSONObject obj = new JSONObject();
            try {
                obj.put("canRequestAds", canRequestAds);
                obj.put("privacyOptionsRequired", privacyOptionsRequired);
                obj.put("adStorageGranted", adStorageGranted);
                obj.put("adUserDataGranted", adUserDataGranted);
                obj.put("adPersonalizationGranted", adPersonalizationGranted);
                obj.put("analyticsStorageGranted", analyticsStorageGranted);
            } catch (JSONException ignored) {
            }
            return obj;
        }
    }

    public interface Callback {
        void onComplete(ConsentSnapshot snapshot);
    }

    private static volatile ConsentManager instance;

    private final Context appContext;
    private final ConsentInformation consentInformation;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final Set<Runnable> listeners = new CopyOnWriteArraySet<>();
    private volatile boolean requestInFlight = false;

    private ConsentManager(Context context) {
        this.appContext = context.getApplicationContext();
        this.consentInformation = UserMessagingPlatform.getConsentInformation(this.appContext);
    }

    public static ConsentManager getInstance(@NonNull Context context) {
        if (instance == null) {
            synchronized (ConsentManager.class) {
                if (instance == null) {
                    instance = new ConsentManager(context);
                }
            }
        }
        return instance;
    }

    public void requestConsentInfo(@NonNull Activity activity, @Nullable Callback callback) {
        if (requestInFlight) {
            if (callback != null) {
                callback.onComplete(getSnapshot());
            }
            return;
        }
        requestInFlight = true;

        ConsentRequestParameters params = new ConsentRequestParameters.Builder()
                .setTagForUnderAgeOfConsent(false)
                .build();

        consentInformation.requestConsentInfoUpdate(
                activity,
                params,
                () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity, formError -> {
                    if (formError != null) {
                        Log.w(TAG, "UMP consent form error: " + formError.getMessage());
                    }
                    requestInFlight = false;
                    ConsentSnapshot snapshot = applyAndSnapshot();
                    if (callback != null) {
                        callback.onComplete(snapshot);
                    }
                }),
                requestConsentError -> {
                    Log.w(TAG, "UMP consent info update failed: " + requestConsentError.getMessage());
                    requestInFlight = false;
                    ConsentSnapshot snapshot = applyAndSnapshot();
                    if (callback != null) {
                        callback.onComplete(snapshot);
                    }
                }
        );
    }

    public void showPrivacyOptionsForm(@NonNull Activity activity, @Nullable Callback callback) {
        UserMessagingPlatform.showPrivacyOptionsForm(activity, formError -> {
            if (formError != null) {
                Log.w(TAG, "Privacy options form error: " + formError.getMessage());
            }
            ConsentSnapshot snapshot = applyAndSnapshot();
            if (callback != null) {
                callback.onComplete(snapshot);
            }
        });
    }

    public boolean canRequestAds() {
        return consentInformation.canRequestAds();
    }

    public boolean isPrivacyOptionsRequired() {
        return consentInformation.getPrivacyOptionsRequirementStatus()
                == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
    }

    public ConsentSnapshot getSnapshot() {
        return new ConsentSnapshot(
                canRequestAds(),
                isPrivacyOptionsRequired(),
                resolveSignals()
        );
    }

    public ConsentSnapshot applyAndSnapshot() {
        ConsentModeMapper.ConsentSignals signals = resolveSignals();
        AnalyticsLogger.getInstance(appContext).applyConsentMode(signals);
        ConsentSnapshot snapshot = new ConsentSnapshot(
                canRequestAds(),
                isPrivacyOptionsRequired(),
                signals
        );
        notifyListeners();
        return snapshot;
    }

    private ConsentModeMapper.ConsentSignals resolveSignals() {
        SharedPreferences prefs = appContext.getSharedPreferences(
                appContext.getPackageName() + "_preferences",
                Context.MODE_PRIVATE
        );
        int gdprApplies = prefs.getInt("IABTCF_gdprApplies", -1);
        String purposeConsents = prefs.getString("IABTCF_PurposeConsents", "");
        return ConsentModeMapper.resolve(
                consentInformation.getConsentStatus(),
                canRequestAds(),
                gdprApplies,
                purposeConsents
        );
    }

    public void addListener(@NonNull Runnable listener) {
        listeners.add(listener);
    }

    public void removeListener(@NonNull Runnable listener) {
        listeners.remove(listener);
    }

    private void notifyListeners() {
        mainHandler.post(() -> {
            for (Runnable listener : listeners) {
                listener.run();
            }
        });
    }
}
