package com.blockmasterpuzzle.notifications;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.os.Build;

import androidx.annotation.NonNull;

/**
 * Registers notification channels required across daily reminders, FCM content, and updates.
 */
public final class NotificationChannels {
    public static final String CHANNEL_DAILY_IDEAS = "channel_daily_ideas";
    public static final String CHANNEL_NEW_CONTENT = "channel_new_content";
    public static final String CHANNEL_APP_UPDATES = "channel_app_updates";

    private NotificationChannels() {}

    public static void ensureCreated(@NonNull Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            return;
        }
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null) {
            return;
        }

        NotificationChannel daily = new NotificationChannel(
                CHANNEL_DAILY_IDEAS,
                "Daily ideas",
                NotificationManager.IMPORTANCE_DEFAULT
        );
        daily.setDescription("Daily puzzle reminders and challenge prompts");

        NotificationChannel content = new NotificationChannel(
                CHANNEL_NEW_CONTENT,
                "New content",
                NotificationManager.IMPORTANCE_DEFAULT
        );
        content.setDescription("New modes, themes, and seasonal announcements");

        NotificationChannel updates = new NotificationChannel(
                CHANNEL_APP_UPDATES,
                "App updates",
                NotificationManager.IMPORTANCE_DEFAULT
        );
        updates.setDescription("Important app updates and release notes");

        manager.createNotificationChannel(daily);
        manager.createNotificationChannel(content);
        manager.createNotificationChannel(updates);
    }
}
