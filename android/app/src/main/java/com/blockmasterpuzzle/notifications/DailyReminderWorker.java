package com.blockmasterpuzzle.notifications;

import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import com.blockmasterpuzzle.MainActivity;
import com.blockmasterpuzzle.R;
import com.blockmasterpuzzle.analytics.AnalyticsLogger;
import com.blockmasterpuzzle.config.RemoteSwitches;

/**
 * Periodic WorkManager job that posts at most one daily reminder at the user's chosen time.
 */
public class DailyReminderWorker extends Worker {
    public static final String EXTRA_DEEPLINK = "extra_deeplink";
    public static final String EXTRA_NOTIF_CHANNEL = "extra_notif_channel";
    private static final int DAILY_NOTIFICATION_ID = 1001;

    public DailyReminderWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        Context context = getApplicationContext();
        NotificationChannels.ensureCreated(context);

        NotificationPrefs prefs = NotificationPrefs.getInstance(context);
        prefs.rollIgnoredIfUnacknowledged();

        RemoteSwitches switches = RemoteSwitches.getInstance(context);
        boolean eligible = NotificationPolicy.shouldSendDailyReminder(
                switches.isDailyNotifEnabled(),
                prefs.isUserDailyEnabled(),
                NotificationScheduler.hasPermission(context),
                switches.shouldSkipNotifIfOpenedToday(),
                prefs.wasOpenedToday(),
                prefs.isDailyChallengeCompletedToday(),
                prefs.getConsecutiveIgnored(),
                switches.getNotifStopAfterIgnored(),
                prefs.getShownTodayCount(),
                switches.getNotifMaxPerDay()
        );

        if (!eligible) {
            return Result.success();
        }

        int msgIndex = prefs.getAndAdvanceMessageIndex();
        NotificationPolicy.ReminderMessage msg = NotificationPolicy.pickRotatingMessage(
                switches.getDailyNotifMessagesJson(),
                msgIndex
        );

        postNotification(context, NotificationChannels.CHANNEL_DAILY_IDEAS, msg.title, msg.text, msg.deeplink);
        prefs.recordDailyReminderShown();
        AnalyticsLogger.getInstance(context).logNotificationShown(
                NotificationChannels.CHANNEL_DAILY_IDEAS,
                msg.deeplink
        );
        return Result.success();
    }

    public static void postNotification(
            @NonNull Context context,
            @NonNull String channelId,
            @NonNull String title,
            @NonNull String body,
            @NonNull String deeplink
    ) {
        NotificationChannels.ensureCreated(context);
        Intent intent = new Intent(context, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        intent.putExtra(EXTRA_DEEPLINK, deeplink);
        intent.putExtra(EXTRA_NOTIF_CHANNEL, channelId);

        PendingIntent pendingIntent = PendingIntent.getActivity(
                context,
                DAILY_NOTIFICATION_ID,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, channelId)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setAutoCancel(true)
                .setContentIntent(pendingIntent)
                .setPriority(NotificationCompat.PRIORITY_DEFAULT);

        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager != null) {
            manager.notify(DAILY_NOTIFICATION_ID, builder.build());
        }
    }
}
