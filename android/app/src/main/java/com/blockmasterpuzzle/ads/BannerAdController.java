package com.blockmasterpuzzle.ads;

import android.app.Activity;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.LoadAdError;

/**
 * Controls bottom banner ads on allowed screens (Home and Level Selection only).
 */
public class BannerAdController {
    private static final String TAG = "BannerAdController";

    public interface HeightListener {
        void onBannerHeightDp(int heightDp);
    }

    private FrameLayout container;
    private AdView adView;
    private String currentScreen = "";
    private int lastReportedHeightDp = 0;

    public void setScreenPlacement(
            @NonNull Activity activity,
            @NonNull String screen,
            @Nullable HeightListener listener
    ) {
        currentScreen = screen;
        AdsGate gate = AdsGate.getInstance(activity);
        if (!gate.canShowBanner(screen)) {
            hide(listener);
            return;
        }

        AdConfig.ensureInitialized(activity);
        ensureContainer(activity);

        if (adView == null) {
            adView = new AdView(activity);
            adView.setAdUnitId(AdConfig.getBannerUnitId());

            float density = activity.getResources().getDisplayMetrics().density;
            int widthDp = Math.max(320, Math.round(activity.getResources().getDisplayMetrics().widthPixels / density));
            AdSize adSize = AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(activity, widthDp);
            adView.setAdSize(adSize);
            int expectedHeightDp = adSize.getHeight();

            adView.setAdListener(new AdListener() {
                @Override
                public void onAdLoaded() {
                    if (AdsGate.getInstance(activity).canShowBanner(currentScreen)) {
                        if (container != null) {
                            container.setVisibility(View.VISIBLE);
                        }
                        reportHeight(expectedHeightDp, listener);
                    } else {
                        hide(listener);
                    }
                }

                @Override
                public void onAdFailedToLoad(@NonNull LoadAdError error) {
                    Log.w(TAG, "Banner failed to load: " + error.getMessage());
                    hide(listener);
                }
            });

            container.removeAllViews();
            container.addView(adView);
            adView.loadAd(new AdRequest.Builder().build());
        } else {
            container.setVisibility(View.VISIBLE);
            adView.resume();
            AdSize size = adView.getAdSize();
            reportHeight(size != null ? size.getHeight() : 50, listener);
        }
    }

    public void hide(@Nullable HeightListener listener) {
        if (container != null) {
            container.setVisibility(View.GONE);
        }
        if (adView != null) {
            adView.pause();
        }
        reportHeight(0, listener);
    }

    public int getCurrentHeightDp() {
        return lastReportedHeightDp;
    }

    public void onPause() {
        if (adView != null) {
            adView.pause();
        }
    }

    public void onResume(@NonNull Activity activity, @Nullable HeightListener listener) {
        if (!currentScreen.isEmpty()) {
            setScreenPlacement(activity, currentScreen, listener);
        }
    }

    public void destroy() {
        if (adView != null) {
            adView.destroy();
            adView = null;
        }
        if (container != null) {
            ViewGroup parent = (ViewGroup) container.getParent();
            if (parent != null) {
                parent.removeView(container);
            }
            container = null;
        }
        lastReportedHeightDp = 0;
    }

    private void ensureContainer(Activity activity) {
        if (container != null) {
            return;
        }
        ViewGroup root = activity.findViewById(android.R.id.content);
        container = new FrameLayout(activity);
        FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL
        );
        container.setLayoutParams(params);
        container.setVisibility(View.GONE);
        root.addView(container);
    }

    private void reportHeight(int heightDp, @Nullable HeightListener listener) {
        if (lastReportedHeightDp != heightDp) {
            lastReportedHeightDp = heightDp;
            if (listener != null) {
                listener.onBannerHeightDp(heightDp);
            }
        }
    }
}
