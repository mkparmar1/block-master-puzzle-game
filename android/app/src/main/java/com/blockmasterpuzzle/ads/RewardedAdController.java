package com.blockmasterpuzzle.ads;

import android.app.Activity;
import android.content.Context;
import android.util.Log;

import androidx.annotation.NonNull;

import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;

/**
 * Handles preloading and showing opt-in rewarded ads for continue, hints, and 24h ad-free pass.
 */
public class RewardedAdController {
    private static final String TAG = "RewardedAdCtrl";
    public static final String REWARD_NO_ADS_24H = "no_ads_24h";

    public interface Callback {
        void onComplete(boolean rewarded, long adFreeUntilMs);
    }

    private static volatile RewardedAdController instance;

    private RewardedAd rewardedAd;
    private boolean isLoading = false;
    private volatile boolean isShowing = false;

    private RewardedAdController() {}

    public static RewardedAdController getInstance() {
        if (instance == null) {
            synchronized (RewardedAdController.class) {
                if (instance == null) {
                    instance = new RewardedAdController();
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
        if (!gate.canShowRewarded() || rewardedAd != null || isLoading) {
            return;
        }
        String unitId = AdConfig.getRewardedUnitId();
        if (unitId.isEmpty()) {
            return;
        }

        AdConfig.ensureInitialized(appContext);
        isLoading = true;
        RewardedAd.load(
                appContext,
                unitId,
                new AdRequest.Builder().build(),
                new RewardedAdLoadCallback() {
                    @Override
                    public void onAdLoaded(@NonNull RewardedAd ad) {
                        rewardedAd = ad;
                        isLoading = false;
                    }

                    @Override
                    public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                        Log.w(TAG, "Rewarded failed to load: " + loadAdError.getMessage());
                        rewardedAd = null;
                        isLoading = false;
                    }
                }
        );
    }

    public void show(
            @NonNull Activity activity,
            @NonNull String rewardType,
            @NonNull Callback callback
    ) {
        AdsGate gate = AdsGate.getInstance(activity);
        if (!gate.canShowRewarded()) {
            callback.onComplete(false, gate.getAdFreeUntilMs());
            return;
        }

        if (rewardedAd != null) {
            RewardedAd adToShow = rewardedAd;
            rewardedAd = null;
            present(activity, adToShow, rewardType, callback);
            return;
        }

        String unitId = AdConfig.getRewardedUnitId();
        if (unitId.isEmpty()) {
            callback.onComplete(false, gate.getAdFreeUntilMs());
            return;
        }

        AdConfig.ensureInitialized(activity);
        RewardedAd.load(
                activity,
                unitId,
                new AdRequest.Builder().build(),
                new RewardedAdLoadCallback() {
                    @Override
                    public void onAdLoaded(@NonNull RewardedAd ad) {
                        present(activity, ad, rewardType, callback);
                    }

                    @Override
                    public void onAdFailedToLoad(@NonNull LoadAdError loadAdError) {
                        Log.w(TAG, "Rewarded on-demand load failed: " + loadAdError.getMessage());
                        callback.onComplete(false, gate.getAdFreeUntilMs());
                    }
                }
        );
    }

    private void present(
            @NonNull Activity activity,
            @NonNull RewardedAd ad,
            @NonNull String rewardType,
            @NonNull Callback callback
    ) {
        AdsGate gate = AdsGate.getInstance(activity);
        final boolean[] earned = {false};
        isShowing = true;

        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override
            public void onAdDismissedFullScreenContent() {
                isShowing = false;
                preload(activity);
                callback.onComplete(earned[0], gate.getAdFreeUntilMs());
            }

            @Override
            public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                Log.w(TAG, "Rewarded failed to show: " + adError.getMessage());
                isShowing = false;
                preload(activity);
                callback.onComplete(false, gate.getAdFreeUntilMs());
            }
        });

        ad.show(activity, rewardItem -> {
            earned[0] = true;
            if (REWARD_NO_ADS_24H.equals(rewardType)) {
                gate.grantAdFreeFor24Hours();
            }
        });
    }
}
