package com.blockmasterpuzzle.notifications;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;

import com.blockmasterpuzzle.BuildConfig;
import com.blockmasterpuzzle.analytics.AnalyticsLogger;
import com.blockmasterpuzzle.config.RemoteSwitches;
import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.FirebaseMessaging;

import java.util.Calendar;
import java.util.concurrent.TimeUnit;

/**
 * Schedules WorkManager daily reminders and subscribes to FCM broadcast topics.
 */
public final class NotificationScheduler {
    private static final String TAG = "NotificationScheduler";
    private static final String UNIQUE_DAILY_WORK = "daily_puzzle_reminder";

    private NotificationScheduler() {}

    public static boolean hasPermission(@NonNull Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            return true;
        }
        return ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED;
    }

    public static void syncSchedule(@NonNull Context context) {
        Context appContext = context.getApplicationContext();
        NotificationPrefs prefs = NotificationPrefs.getInstance(appContext);
        RemoteSwitches switches = RemoteSwitches.getInstance(appContext);

        WorkManager workManager = WorkManager.getInstance(appContext);
        if (!switches.isDailyNotifEnabled() || !prefs.isUserDailyEnabled()) {
            workManager.cancelUniqueWork(UNIQUE_DAILY_WORK);
            return;
        }

        Calendar now = Calendar.getInstance();
        long initialDelayMs = NotificationPolicy.computeInitialDelayMs(
                now.get(Calendar.HOUR_OF_DAY),
                now.get(Calendar.MINUTE),
                prefs.getReminderHour(),
                prefs.getReminderMinute()
        );

        PeriodicWorkRequest request = new PeriodicWorkRequest.Builder(
                DailyReminderWorker.class,
                24,
                TimeUnit.HOURS
        )
                .setInitialDelay(initialDelayMs, TimeUnit.MILLISECONDS)
                .build();

        workManager.enqueueUniquePeriodicWork(
                UNIQUE_DAILY_WORK,
                ExistingPeriodicWorkPolicy.UPDATE,
                request
        );
    }

    public static void subscribeFcmTopics(@NonNull Context context) {
        if (FirebaseApp.getApps(context.getApplicationContext()).isEmpty()) {
            return;
        }
        try {
            FirebaseMessaging messaging = FirebaseMessaging.getInstance();
            messaging.subscribeToTopic("all");
            messaging.subscribeToTopic("new_content");
        } catch (Exception e) {
            Log.w(TAG, "Failed to subscribe FCM topics", e);
        }
    }

    public static boolean showDebugTestNotification(@NonNull Context context) {
        if (!BuildConfig.DEBUG || !hasPermission(context)) {
            return false;
        }
        NotificationPolicy.ReminderMessage msg = NotificationPolicy.pickRotatingMessage(
                RemoteSwitches.getInstance(context).getDailyNotifMessagesJson(),
                0
        );
        DailyReminderWorker.postNotification(
                context,
                NotificationChannels.CHANNEL_DAILY_IDEAS,
                msg.title,
                msg.text,
                msg.deeplink
        );
        AnalyticsLogger.getInstance(context).logNotificationShown(
                NotificationChannels.CHANNEL_DAILY_IDEAS,
                msg.deeplink
        );
        return true;
    }
}
