package com.blockmasterpuzzle.ads;

import android.app.Activity;
import android.util.Log;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.blockmasterpuzzle.R;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdLoader;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.nativead.NativeAd;
import com.google.android.gms.ads.nativead.NativeAdView;

/**
 * Renders a real AdMob NativeAdView inside a dedicated slot on the Game Over screen.
 */
public class NativeAdController {
    private static final String TAG = "NativeAdController";

    public interface Callback {
        void onResult(boolean loaded);
    }

    private FrameLayout slotContainer;
    private NativeAd currentAd;

    public void showAtSlot(
            @NonNull Activity activity,
            int leftDp,
            int topDp,
            int widthDp,
            int heightDp,
            @Nullable Callback callback
    ) {
        AdsGate gate = AdsGate.getInstance(activity);
        if (!gate.canShowNative()) {
            hide();
            if (callback != null) callback.onResult(false);
            return;
        }

        String unitId = AdConfig.getNativeUnitId();
        if (unitId.isEmpty()) {
            hide();
            if (callback != null) callback.onResult(false);
            return;
        }

        AdConfig.ensureInitialized(activity);
        ensureSlotContainer(activity, leftDp, topDp, widthDp, heightDp);

        AdLoader loader = new AdLoader.Builder(activity, unitId)
                .forNativeAd(nativeAd -> {
                    if (activity.isDestroyed() || activity.isFinishing() || slotContainer == null) {
                        nativeAd.destroy();
                        if (callback != null) callback.onResult(false);
                        return;
                    }
                    if (currentAd != null) {
                        currentAd.destroy();
                    }
                    currentAd = nativeAd;

                    NativeAdView adView = (NativeAdView) LayoutInflater.from(activity)
                            .inflate(R.layout.native_ad_card, slotContainer, false);
                    populateNativeAdView(nativeAd, adView);

                    slotContainer.removeAllViews();
                    slotContainer.addView(adView);
                    slotContainer.setVisibility(View.VISIBLE);
                    if (callback != null) callback.onResult(true);
                })
                .withAdListener(new AdListener() {
                    @Override
                    public void onAdFailedToLoad(@NonNull LoadAdError error) {
                        Log.w(TAG, "Native ad failed to load: " + error.getMessage());
                        hide();
                        if (callback != null) callback.onResult(false);
                    }
                })
                .build();

        loader.loadAd(new AdRequest.Builder().build());
    }

    public void hide() {
        if (slotContainer != null) {
            slotContainer.setVisibility(View.GONE);
            slotContainer.removeAllViews();
        }
    }

    public void destroy() {
        hide();
        if (currentAd != null) {
            currentAd.destroy();
            currentAd = null;
        }
        if (slotContainer != null) {
            ViewGroup parent = (ViewGroup) slotContainer.getParent();
            if (parent != null) {
                parent.removeView(slotContainer);
            }
            slotContainer = null;
        }
    }

    private void ensureSlotContainer(Activity activity, int leftDp, int topDp, int widthDp, int heightDp) {
        float density = activity.getResources().getDisplayMetrics().density;
        int leftPx = Math.round(leftDp * density);
        int topPx = Math.round(topDp * density);
        int widthPx = Math.max(1, Math.round(widthDp * density));
        int heightPx = heightDp > 0 ? Math.round(heightDp * density) : FrameLayout.LayoutParams.WRAP_CONTENT;

        if (slotContainer == null) {
            ViewGroup root = activity.findViewById(android.R.id.content);
            slotContainer = new FrameLayout(activity);
            root.addView(slotContainer);
        }

        ViewGroup root = (ViewGroup) slotContainer.getParent();
        int rootWidth = root != null && root.getWidth() > 0
                ? root.getWidth()
                : activity.getResources().getDisplayMetrics().widthPixels;
        int rootHeight = root != null && root.getHeight() > 0
                ? root.getHeight()
                : activity.getResources().getDisplayMetrics().heightPixels;
        int leftMargin = Math.max(0, Math.min(leftPx, rootWidth - 1));
        int topMargin = Math.max(0, Math.min(topPx, rootHeight - 1));
        int safeWidth = rootWidth > leftMargin ? rootWidth - leftMargin : rootWidth;
        int safeHeight = rootHeight > topMargin ? rootHeight - topMargin : rootHeight;

        FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
                Math.max(1, Math.min(widthPx, safeWidth)),
                heightPx == FrameLayout.LayoutParams.WRAP_CONTENT
                        ? FrameLayout.LayoutParams.WRAP_CONTENT
                        : Math.max(1, Math.min(heightPx, safeHeight))
        );
        params.leftMargin = leftMargin;
        params.topMargin = topMargin;
        slotContainer.setLayoutParams(params);
    }

    private void populateNativeAdView(NativeAd nativeAd, NativeAdView adView) {
        TextView headline = adView.findViewById(R.id.ad_headline);
        TextView body = adView.findViewById(R.id.ad_body);
        Button cta = adView.findViewById(R.id.ad_call_to_action);
        ImageView icon = adView.findViewById(R.id.ad_app_icon);

        adView.setHeadlineView(headline);
        adView.setBodyView(body);
        adView.setCallToActionView(cta);
        adView.setIconView(icon);

        headline.setText(nativeAd.getHeadline());
        if (nativeAd.getBody() != null) {
            body.setVisibility(View.VISIBLE);
            body.setText(nativeAd.getBody());
        } else {
            body.setVisibility(View.GONE);
        }

        if (nativeAd.getCallToAction() != null) {
            cta.setVisibility(View.VISIBLE);
            cta.setText(nativeAd.getCallToAction());
        } else {
            cta.setVisibility(View.INVISIBLE);
        }

        if (nativeAd.getIcon() != null) {
            icon.setVisibility(View.VISIBLE);
            icon.setImageDrawable(nativeAd.getIcon().getDrawable());
        } else {
            icon.setVisibility(View.GONE);
        }

        adView.setNativeAd(nativeAd);
    }
}
