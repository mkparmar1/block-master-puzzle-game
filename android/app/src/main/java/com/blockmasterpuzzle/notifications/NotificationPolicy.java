package com.blockmasterpuzzle.notifications;

import androidx.annotation.NonNull;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.concurrent.TimeUnit;

/**
 * Pure policy logic for daily reminder eligibility, message rotation, and delay calculation.
 */
public final class NotificationPolicy {

    public static final class ReminderMessage {
        public final String title;
        public final String text;
        public final String deeplink;

        public ReminderMessage(String title, String text, String deeplink) {
            this.title = title;
            this.text = text;
            this.deeplink = deeplink;
        }
    }

    private NotificationPolicy() {}

    public static boolean shouldSendDailyReminder(
            boolean remoteDailyEnabled,
            boolean userDailyEnabled,
            boolean hasPermission,
            boolean skipIfOpenedToday,
            boolean openedToday,
            boolean dailyCompletedToday,
            int consecutiveIgnored,
            int stopAfterIgnored,
            int shownTodayCount,
            int maxPerDay
    ) {
        if (!remoteDailyEnabled || !userDailyEnabled || !hasPermission) {
            return false;
        }
        if (skipIfOpenedToday && openedToday) {
            return false;
        }
        if (dailyCompletedToday) {
            return false;
        }
        if (stopAfterIgnored > 0 && consecutiveIgnored >= stopAfterIgnored) {
            return false;
        }
        if (maxPerDay <= 0 || shownTodayCount >= maxPerDay) {
            return false;
        }
        return true;
    }

    @NonNull
    public static ReminderMessage pickRotatingMessage(String messagesJson, int index) {
        String fallbackTitle = "Your daily puzzle is ready";
        String fallbackText = "A fresh 8x8 daily challenge awaits. Keep your streak going!";
        String fallbackLink = "daily";

        if (messagesJson == null || messagesJson.trim().isEmpty()) {
            return new ReminderMessage(fallbackTitle, fallbackText, fallbackLink);
        }

        try {
            JSONArray array = new JSONArray(messagesJson);
            if (array.length() == 0) {
                return new ReminderMessage(fallbackTitle, fallbackText, fallbackLink);
            }
            int safeIndex = Math.floorMod(index, array.length());
            JSONObject obj = array.optJSONObject(safeIndex);
            if (obj == null) {
                return new ReminderMessage(fallbackTitle, fallbackText, fallbackLink);
            }
            String title = obj.optString("title", fallbackTitle);
            String text = obj.optString("text", fallbackText);
            String deeplink = obj.optString("deeplink", fallbackLink);
            if (title.trim().isEmpty()) title = fallbackTitle;
            if (text.trim().isEmpty()) text = fallbackText;
            if (deeplink.trim().isEmpty()) deeplink = fallbackLink;
            return new ReminderMessage(title, text, deeplink);
        } catch (Exception e) {
            return new ReminderMessage(fallbackTitle, fallbackText, fallbackLink);
        }
    }

    public static long computeInitialDelayMs(
            int nowHour,
            int nowMinute,
            int targetHour,
            int targetMinute
    ) {
        int nowTotalMin = nowHour * 60 + nowMinute;
        int targetTotalMin = Math.max(0, Math.min(23, targetHour)) * 60
                + Math.max(0, Math.min(59, targetMinute));
        int diffMin = targetTotalMin - nowTotalMin;
        if (diffMin <= 0) {
            diffMin += 24 * 60;
        }
        return TimeUnit.MINUTES.toMillis(diffMin);
    }
}
