package com.blockmasterpuzzle.ads;

import android.content.Context;
import android.util.Log;

import androidx.annotation.NonNull;

import com.blockmasterpuzzle.BuildConfig;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.RequestConfiguration;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * AdMob SDK initialization, test device registration, and build-type-safe ad unit IDs.
 * Debug builds always use Google's official test ad unit IDs.
 */
public final class AdConfig {
    private static final String TAG = "AdConfig";
    private static final AtomicBoolean initialized = new AtomicBoolean(false);

    // Official Google test ad unit IDs (fallback only when forceTestAds is active in debug builds)
    public static final String TEST_BANNER_ID = "ca-app-pub-3940256099942544/6300978111";
    public static final String TEST_NATIVE_ID = "ca-app-pub-3940256099942544/2247696110";
    public static final String TEST_INTERSTITIAL_ID = "ca-app-pub-3940256099942544/1033173712";
    public static final String TEST_REWARDED_ID = "ca-app-pub-3940256099942544/5224354917";
    public static final String TEST_APP_OPEN_ID = "ca-app-pub-3940256099942544/3419835294";

    private AdConfig() {}

    /**
     * Initializes MobileAds once (after UMP consent allows requesting ads) and registers test devices.
     */
    public static void ensureInitialized(@NonNull Context context) {
        if (initialized.compareAndSet(false, true)) {
            configureTestDevices();
            try {
                MobileAds.initialize(context.getApplicationContext(), initializationStatus ->
                        Log.d(TAG, "MobileAds initialized.")
                );
            } catch (Exception e) {
                Log.w(TAG, "MobileAds initialization failed", e);
                initialized.set(false);
            }
        }
    }

    private static void configureTestDevices() {
        List<String> testDevices = new ArrayList<>();
        if (BuildConfig.DEBUG) {
            testDevices.add(com.google.android.gms.ads.AdRequest.DEVICE_ID_EMULATOR);
        }
        String configured = BuildConfig.ADMOB_TEST_DEVICE_IDS;
        if (configured != null && !configured.trim().isEmpty()) {
            Arrays.stream(configured.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .forEach(testDevices::add);
        }
        if (!testDevices.isEmpty()) {
            RequestConfiguration config = new RequestConfiguration.Builder()
                    .setTestDeviceIds(testDevices)
                    .build();
            MobileAds.setRequestConfiguration(config);
        }
    }

    public static String getBannerUnitId() {
        return BuildConfig.DEBUG ? TEST_BANNER_ID : BuildConfig.ADMOB_BANNER_UNIT_ID;
    }

    public static String getNativeUnitId() {
        return BuildConfig.DEBUG ? TEST_NATIVE_ID : BuildConfig.ADMOB_NATIVE_UNIT_ID;
    }

    public static String getInterstitialUnitId() {
        return BuildConfig.DEBUG ? TEST_INTERSTITIAL_ID : BuildConfig.ADMOB_INTERSTITIAL_UNIT_ID;
    }

    public static String getRewardedUnitId() {
        return BuildConfig.DEBUG ? TEST_REWARDED_ID : BuildConfig.ADMOB_REWARDED_UNIT_ID;
    }

    public static String getAppOpenUnitId() {
        return BuildConfig.DEBUG ? TEST_APP_OPEN_ID : BuildConfig.ADMOB_APP_OPEN_UNIT_ID;
    }
}
