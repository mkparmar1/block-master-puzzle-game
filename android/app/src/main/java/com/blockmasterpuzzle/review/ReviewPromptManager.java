package com.blockmasterpuzzle.review;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.annotation.VisibleForTesting;

import com.blockmasterpuzzle.BuildConfig;
import com.blockmasterpuzzle.analytics.AnalyticsLogger;
import com.blockmasterpuzzle.config.RemoteSwitches;
import com.google.android.play.core.review.ReviewInfo;
import com.google.android.play.core.review.ReviewManager;
import com.google.android.play.core.review.ReviewManagerFactory;
import com.google.android.play.core.review.testing.FakeReviewManager;

import java.util.concurrent.TimeUnit;

/**
 * Manages Play In-App Review prompts (FakeReviewManager in debug builds),
 * plus Play Store rating and support feedback links.
 */
public class ReviewPromptManager {
    private static final String TAG = "ReviewPromptManager";
    private static final String PREFS_NAME = "block_master_review";
    private static final String KEY_FIRST_INSTALL_MS = "first_install_ms";
    private static final String KEY_LAUNCH_COUNT = "launch_count";
    private static final String KEY_ACTION_COUNT = "action_count";
    private static final String KEY_LAST_PROMPT_MS = "last_prompt_ms";

    public static final String SUPPORT_EMAIL = "mkparmar.131@gmail.com";

    public interface Callback {
        void onComplete(boolean launched);
    }

    private static volatile ReviewPromptManager instance;

    private final Context appContext;
    private final SharedPreferences prefs;

    private ReviewPromptManager(Context context) {
        this.appContext = context.getApplicationContext();
        this.prefs = this.appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        if (!prefs.contains(KEY_FIRST_INSTALL_MS)) {
            prefs.edit().putLong(KEY_FIRST_INSTALL_MS, System.currentTimeMillis()).apply();
        }
    }

    public static ReviewPromptManager getInstance(@NonNull Context context) {
        if (instance == null) {
            synchronized (ReviewPromptManager.class) {
                if (instance == null) {
                    instance = new ReviewPromptManager(context);
                }
            }
        }
        return instance;
    }

    public void recordLaunch() {
        int launches = prefs.getInt(KEY_LAUNCH_COUNT, 0) + 1;
        prefs.edit().putInt(KEY_LAUNCH_COUNT, launches).apply();
    }

    public void onLevelCompleted(
            @Nullable Activity activity,
            boolean isNewHighScore,
            @Nullable Callback callback
    ) {
        int actions = prefs.getInt(KEY_ACTION_COUNT, 0) + 1;
        prefs.edit().putInt(KEY_ACTION_COUNT, actions).apply();

        if (!isNewHighScore || activity == null) {
            if (callback != null) callback.onComplete(false);
            return;
        }

        RemoteSwitches switches = RemoteSwitches.getInstance(appContext);
        long nowMs = System.currentTimeMillis();
        long firstInstallMs = prefs.getLong(KEY_FIRST_INSTALL_MS, nowMs);
        int launches = prefs.getInt(KEY_LAUNCH_COUNT, 0);
        long lastPromptMs = prefs.getLong(KEY_LAST_PROMPT_MS, 0L);

        boolean eligible = isEligible(
                switches.isReviewEnabled(),
                nowMs,
                firstInstallMs,
                launches,
                actions,
                lastPromptMs,
                switches.getReviewMinDays(),
                switches.getReviewMinLaunches(),
                switches.getReviewMinActions(),
                switches.getReviewCooldownDays()
        );

        if (!eligible) {
            if (callback != null) callback.onComplete(false);
            return;
        }

        launchReviewFlow(activity, callback);
    }

    public void forceDebugReview(@NonNull Activity activity, @Nullable Callback callback) {
        if (!BuildConfig.DEBUG) {
            if (callback != null) callback.onComplete(false);
            return;
        }
        launchReviewFlow(activity, callback);
    }

    private void launchReviewFlow(@NonNull Activity activity, @Nullable Callback callback) {
        ReviewManager manager = BuildConfig.DEBUG
                ? new FakeReviewManager(appContext)
                : ReviewManagerFactory.create(appContext);

        manager.requestReviewFlow().addOnCompleteListener(task -> {
            if (!task.isSuccessful() || activity.isFinishing() || activity.isDestroyed()) {
                Log.w(TAG, "requestReviewFlow failed", task.getException());
                if (callback != null) callback.onComplete(false);
                return;
            }
            ReviewInfo reviewInfo = task.getResult();
            manager.launchReviewFlow(activity, reviewInfo).addOnCompleteListener(flowTask -> {
                prefs.edit().putLong(KEY_LAST_PROMPT_MS, System.currentTimeMillis()).apply();
                AnalyticsLogger.getInstance(appContext).logReviewPromptShown();
                if (callback != null) callback.onComplete(flowTask.isSuccessful());
            });
        });
    }

    public static void openPlayListing(@NonNull Context context) {
        String pkg = context.getPackageName();
        Intent marketIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + pkg));
        marketIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            context.startActivity(marketIntent);
        } catch (ActivityNotFoundException e) {
            Intent webIntent = new Intent(
                    Intent.ACTION_VIEW,
                    Uri.parse("https://play.google.com/store/apps/details?id=" + pkg)
            );
            webIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(webIntent);
        }
    }

    public static void sendFeedbackEmail(@NonNull Context context) {
        String subject = "Block Master Puzzle Feedback (v" + BuildConfig.VERSION_NAME
                + " / " + BuildConfig.VERSION_CODE + ")";
        Intent intent = new Intent(Intent.ACTION_SENDTO);
        intent.setData(Uri.parse("mailto:"));
        intent.putExtra(Intent.EXTRA_EMAIL, new String[]{SUPPORT_EMAIL});
        intent.putExtra(Intent.EXTRA_SUBJECT, subject);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            context.startActivity(Intent.createChooser(intent, "Send feedback"));
        } catch (ActivityNotFoundException e) {
            Log.w(TAG, "No email app found for feedback", e);
        }
    }

    @VisibleForTesting
    static boolean isEligible(
            boolean reviewEnabled,
            long nowMs,
            long firstInstallMs,
            int launchCount,
            int actionCount,
            long lastPromptMs,
            int minDays,
            int minLaunches,
            int minActions,
            int cooldownDays
    ) {
        if (!reviewEnabled) {
            return false;
        }
        // Never ask on first launch even if remote minLaunches is configured <= 1
        int effectiveMinLaunches = Math.max(2, minLaunches);
        if (launchCount < effectiveMinLaunches) {
            return false;
        }
        if (actionCount < minActions) {
            return false;
        }
        if ((nowMs - firstInstallMs) < TimeUnit.DAYS.toMillis(minDays)) {
            return false;
        }
        if (lastPromptMs > 0L && (nowMs - lastPromptMs) < TimeUnit.DAYS.toMillis(cooldownDays)) {
            return false;
        }
        return true;
    }
}
