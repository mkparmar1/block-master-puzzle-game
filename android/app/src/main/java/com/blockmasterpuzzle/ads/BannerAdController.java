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
 * Controls the bottom banner ad on allowed screens (every screen except the tutorial; see AdsGate).
 * The web layer shrinks each screen to end above the banner, so it never covers the board or controls.
 */
public class BannerAdController {
    private static final String TAG = "BannerAdController";
    private static final long RETRY_COOLDOWN_MS = 30_000L;

    public interface HeightListener {
        void onBannerHeightDp(int heightDp);
    }

    private FrameLayout container;
    private AdView adView;
    private boolean adLoaded = false;
    private boolean isLoading = false;
    private long lastLoadAttemptMs = 0L;
    private String currentScreen = "";
    private int lastReportedHeightDp = 0;
    private int adSizeWidthDp = 0;
    private int adSizeHeightDp = 0;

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

        float density = activity.getResources().getDisplayMetrics().density;
        int widthDp = Math.max(320, Math.round(activity.getResources().getDisplayMetrics().widthPixels / density));
        AdSize adSize = AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(activity, widthDp);
        int widthPixels = adSize.getWidthInPixels(activity);
        int nextSizeWidthDp = Math.round(widthPixels / density);
        int nextSizeHeightDp = adSize.getHeight();

        // An AdView's size can only be set once (setAdSize again throws IllegalStateException).
        // When the size changes (rotation, resize), replace the AdView with a new one.
        if (adView != null) {
            AdSize currentSize = adView.getAdSize();
            boolean sizeChanged = currentSize == null
                    || currentSize.getWidth() != adSize.getWidth()
                    || currentSize.getHeight() != adSize.getHeight()
                    || adSizeWidthDp != nextSizeWidthDp
                    || adSizeHeightDp != nextSizeHeightDp;
            if (sizeChanged) {
                if (container != null) {
                    container.removeView(adView);
                    container.setVisibility(View.GONE);
                }
                adView.destroy();
                adView = null;
                adLoaded = false;
            }
        }

        if (adView == null) {
            adLoaded = false;
            adView = new AdView(activity);
            adView.setBackgroundColor(0xFF0C0518);
            adView.setAdUnitId(AdConfig.getBannerUnitId());
            adView.setAdSize(adSize);
            adSizeWidthDp = nextSizeWidthDp;
            adSizeHeightDp = nextSizeHeightDp;

            adView.setAdListener(new AdListener() {
                @Override
                public void onAdLoaded() {
                    isLoading = false;
                    adLoaded = true;
                    if (AdsGate.getInstance(activity).canShowBanner(currentScreen)) {
                        if (container != null) {
                            container.setVisibility(View.VISIBLE);
                        }
                        AdSize loadedSize = adView.getAdSize();
                        reportHeight(loadedSize != null ? loadedSize.getHeight() : adSizeHeightDp, listener);
                    } else {
                        hide(listener);
                    }
                }

                @Override
                public void onAdFailedToLoad(@NonNull LoadAdError error) {
                    isLoading = false;
                    adLoaded = false;
                    Log.w(TAG, "Banner failed to load: " + error.getMessage());
                    hide(listener);
                }
            });

            container.removeAllViews();
            container.addView(adView);
            container.setVisibility(View.GONE);
            isLoading = true;
            lastLoadAttemptMs = System.currentTimeMillis();
            adView.loadAd(new AdRequest.Builder().build());
        } else {
            if (adLoaded) {
                container.setVisibility(View.VISIBLE);
                adView.resume();
                AdSize size = adView.getAdSize();
                reportHeight(size != null ? size.getHeight() : 50, listener);
            } else {
                container.setVisibility(View.GONE);
                reportHeight(0, listener);
                long now = System.currentTimeMillis();
                if (!isLoading && now - lastLoadAttemptMs >= RETRY_COOLDOWN_MS) {
                    isLoading = true;
                    lastLoadAttemptMs = now;
                    adView.loadAd(new AdRequest.Builder().build());
                }
            }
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
        container.setBackgroundColor(0xFF0C0518);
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
