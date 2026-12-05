package com.blockmasterpuzzle.notifications;

import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;

import com.blockmasterpuzzle.MainActivity;
import com.blockmasterpuzzle.R;
import com.blockmasterpuzzle.analytics.AnalyticsLogger;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

/**
 * Handles Firebase Cloud Messaging announcements for topics "all" and "new_content".
 */
public class BlockMasterMessagingService extends FirebaseMessagingService {

    @Override
    public void onNewToken(@NonNull String token) {
        super.onNewToken(token);
        NotificationScheduler.subscribeFcmTopics(this);
    }

    @Override
    public void onMessageReceived(@NonNull RemoteMessage message) {
        super.onMessageReceived(message);
        if (!NotificationScheduler.hasPermission(this)) {
            return;
        }

        NotificationChannels.ensureCreated(this);
        Map<String, String> data = message.getData();

        String title = message.getNotification() != null && message.getNotification().getTitle() != null
                ? message.getNotification().getTitle()
                : data.getOrDefault("title", "Block Master Puzzle");
        String body = message.getNotification() != null && message.getNotification().getBody() != null
                ? message.getNotification().getBody()
                : data.getOrDefault("text", "New challenge waiting for you!");
        String deeplink = data.getOrDefault("deeplink", "daily");
        String channelKey = data.getOrDefault("channel", "new_content");

        String channelId = resolveChannelId(channelKey);

        Intent intent = new Intent(this, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        intent.putExtra(DailyReminderWorker.EXTRA_DEEPLINK, deeplink);
        intent.putExtra(DailyReminderWorker.EXTRA_NOTIF_CHANNEL, channelId);

        int notifId = (int) (System.currentTimeMillis() & 0x7fffffff);
        PendingIntent pendingIntent = PendingIntent.getActivity(
                this,
                notifId,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, channelId)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setAutoCancel(true)
                .setContentIntent(pendingIntent)
                .setPriority(NotificationCompat.PRIORITY_DEFAULT);

        NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager != null) {
            manager.notify(notifId, builder.build());
            AnalyticsLogger.getInstance(this).logNotificationShown(channelId, deeplink);
        }
    }

    private static String resolveChannelId(String channelKey) {
        if ("app_updates".equals(channelKey)) {
            return NotificationChannels.CHANNEL_APP_UPDATES;
        }
        if ("daily_ideas".equals(channelKey)) {
            return NotificationChannels.CHANNEL_DAILY_IDEAS;
        }
        return NotificationChannels.CHANNEL_NEW_CONTENT;
    }
}
