package com.blockmasterpuzzle.ads;

import android.app.Activity;
import android.app.Application;
import android.os.Bundle;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.blockmasterpuzzle.MainActivity;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.appopen.AppOpenAd;

import java.util.Date;

/**
 * App Open ad controller (built and ready, disabled by default via ads_app_open_enabled = false).
 */
public class AppOpenAdController implements Application.ActivityLifecycleCallbacks {
    private static final String TAG = "AppOpenAdCtrl";
    private static final long MAX_AD_AGE_MS = 4L * 60L * 60L * 1000L;

    private final Application application;
    private AppOpenAd appOpenAd;
    private boolean isLoading = false;
    private boolean isShowing = false;
    private long loadTimeMs = 0L;
    private int startedActivities = 0;
    private Activity currentActivity;

    public AppOpenAdController(@NonNull Application application) {
        this.application = application;
        this.application.registerActivityLifecycleCallbacks(this);
    }

    public void preloadIfEligible() {
        AdsGate gate = AdsGate.getInstance(application);
        if (!gate.canShowAppOpen() || isAdAvailable() || isLoading) {
            return;
        }
        String unitId = AdConfig.getAppOpenUnitId();
        if (unitId.isEmpty()) {
            return;
        }
        AdConfig.ensureInitialized(application);
        isLoading = true;
        AppOpenAd.load(
                application,
                unitId,
                new AdRequest.Builder().build(),
                new AppOpenAd.AppOpenAdLoadCallback() {
                    @Override
                    public void onAdLoaded(@NonNull AppOpenAd ad) {
                        appOpenAd = ad;
                        loadTimeMs = new Date().getTime();
                        isLoading = false;
                    }

                    @Override
                    public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                        Log.w(TAG, "AppOpen failed to load: " + loadAdError.getMessage());
                        isLoading = false;
                    }
                }
        );
    }

    private boolean isAdAvailable() {
        return appOpenAd != null && (new Date().getTime() - loadTimeMs) < MAX_AD_AGE_MS;
    }

    private void showIfEligible(@NonNull Activity activity) {
        if (!(activity instanceof MainActivity)) {
            return;
        }
        if (isShowing
                || InterstitialAdController.getInstance().isShowing()
                || RewardedAdController.getInstance().isShowing()) {
            return;
        }
        AdsGate gate = AdsGate.getInstance(application);
        if (!gate.canShowAppOpen()) {
            return;
        }
        if (!isAdAvailable()) {
            preloadIfEligible();
            return;
        }

        AppOpenAd adToShow = appOpenAd;
        appOpenAd = null;
        isShowing = true;
        adToShow.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override
            public void onAdDismissedFullScreenContent() {
                isShowing = false;
                preloadIfEligible();
            }

            @Override
            public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                isShowing = false;
                preloadIfEligible();
            }
        });
        adToShow.show(activity);
    }

    @Override
    public void onActivityStarted(@NonNull Activity activity) {
        boolean wasInBackground = (startedActivities == 0);
        startedActivities++;
        currentActivity = activity;
        if (wasInBackground) {
            showIfEligible(activity);
        }
    }

    @Override
    public void onActivityStopped(@NonNull Activity activity) {
        startedActivities = Math.max(0, startedActivities - 1);
        if (currentActivity == activity) {
            currentActivity = null;
        }
    }

    @Override public void onActivityCreated(@NonNull Activity activity, @Nullable Bundle savedInstanceState) {}
    @Override public void onActivityResumed(@NonNull Activity activity) { currentActivity = activity; }
    @Override public void onActivityPaused(@NonNull Activity activity) {}
    @Override public void onActivitySaveInstanceState(@NonNull Activity activity, @NonNull Bundle outState) {}
    @Override public void onActivityDestroyed(@NonNull Activity activity) {
        if (currentActivity == activity) {
            currentActivity = null;
        }
    }
}
