package com.blockmasterpuzzle.ads;

import android.app.Activity;
import android.content.Context;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;

/**
 * Handles preloading and showing interstitial ads strictly after Game Over has appeared.
 */
public class InterstitialAdController {
    private static final String TAG = "InterstitialAdCtrl";

    public interface Callback {
        void onComplete(boolean shown);
    }

    private static volatile InterstitialAdController instance;

    private InterstitialAd interstitialAd;
    private boolean isLoading = false;
    private volatile boolean isShowing = false;

    private InterstitialAdController() {}

    public static InterstitialAdController getInstance() {
        if (instance == null) {
            synchronized (InterstitialAdController.class) {
                if (instance == null) {
                    instance = new InterstitialAdController();
                }
            }
        }
        return instance;
    }

    public boolean isShowing() {
        return isShowing;
    }

    public void preload(@NonNull Context context) {
        Context appContext = context.getApplicationContext();
        AdsGate gate = AdsGate.getInstance(appContext);
        if (!(gate.canShowInterstitial() || gate.canShowArrowInterstitial()) || interstitialAd != null || isLoading) {
            return;
        }
        String unitId = AdConfig.getInterstitialUnitId();
        if (unitId.isEmpty()) {
            return;
        }

        AdConfig.ensureInitialized(appContext);
        isLoading = true;
        InterstitialAd.load(
                appContext,
                unitId,
                new AdRequest.Builder().build(),
                new InterstitialAdLoadCallback() {
                    @Override
                    public void onAdLoaded(@NonNull InterstitialAd ad) {
                        interstitialAd = ad;
                        isLoading = false;
                    }

                    @Override
                    public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                        Log.w(TAG, "Interstitial failed to load: " + loadAdError.getMessage());
                        interstitialAd = null;
                        isLoading = false;
                    }
                }
        );
    }

    public void showAfterGameOver(@NonNull Activity activity, @Nullable Callback callback) {
        AdsGate gate = AdsGate.getInstance(activity);
        if (!gate.canShowInterstitial()) {
            if (callback != null) callback.onComplete(false);
            return;
        }
        present(activity, gate::recordInterstitialShown, callback);
    }

    /** Temple Arrows: before Restart / Try Again and between levels, with its own time gap */
    public void showForArrows(@NonNull Activity activity, @Nullable Callback callback) {
        AdsGate gate = AdsGate.getInstance(activity);
        if (!gate.canShowArrowInterstitial()) {
            if (callback != null) callback.onComplete(false);
            return;
        }
        present(activity, gate::recordArrowInterstitialShown, callback);
    }

    private void present(@NonNull Activity activity, @NonNull Runnable onShown, @Nullable Callback callback) {

        if (interstitialAd == null) {
            preload(activity);
            if (callback != null) callback.onComplete(false);
            return;
        }

        InterstitialAd adToShow = interstitialAd;
        interstitialAd = null;
        isShowing = true;

        adToShow.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override
            public void onAdShowedFullScreenContent() {
                onShown.run();
            }

            @Override
            public void onAdDismissedFullScreenContent() {
                isShowing = false;
                preload(activity);
                if (callback != null) callback.onComplete(true);
            }

            @Override
            public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                Log.w(TAG, "Interstitial failed to show: " + adError.getMessage());
                isShowing = false;
                preload(activity);
                if (callback != null) callback.onComplete(false);
            }
        });

        adToShow.show(activity);
    }
}
