package com.blockmasterpuzzle.notifications;

import android.content.Context;
import android.content.SharedPreferences;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.blockmasterpuzzle.config.RemoteSwitches;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Persists user reminder preferences and daily notification tracking state.
 */
public class NotificationPrefs {
    private static final String PREFS_NAME = "block_master_notifications";
    private static final String KEY_USER_DAILY_ENABLED = "user_daily_enabled";
    private static final String KEY_REMINDER_HOUR = "reminder_hour";
    private static final String KEY_REMINDER_MINUTE = "reminder_minute";
    private static final String KEY_LAST_OPENED_DAY = "last_opened_day";
    private static final String KEY_LAST_DAILY_COMPLETED_DAY = "last_daily_completed_day";
    private static final String KEY_SHOWN_DAY = "shown_day";
    private static final String KEY_SHOWN_DAY_COUNT = "shown_day_count";
    private static final String KEY_CONSECUTIVE_IGNORED = "consecutive_ignored";
    private static final String KEY_UNACKNOWLEDGED_SHOWN = "unacknowledged_shown";
    private static final String KEY_MESSAGE_INDEX = "message_index";
    private static final String KEY_PERM_ASKED_AFTER_ACTION = "perm_asked_after_action";
    private static final String KEY_PENDING_DEEPLINK = "pending_deeplink";

    private static volatile NotificationPrefs instance;

    private final Context appContext;
    private final SharedPreferences prefs;

    private NotificationPrefs(Context context) {
        this.appContext = context.getApplicationContext();
        this.prefs = this.appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    public static NotificationPrefs getInstance(@NonNull Context context) {
        if (instance == null) {
            synchronized (NotificationPrefs.class) {
                if (instance == null) {
                    instance = new NotificationPrefs(context);
                }
            }
        }
        return instance;
    }

    public boolean isUserDailyEnabled() {
        return prefs.getBoolean(KEY_USER_DAILY_ENABLED, false);
    }

    public void setUserDailyEnabled(boolean enabled) {
        SharedPreferences.Editor editor = prefs.edit().putBoolean(KEY_USER_DAILY_ENABLED, enabled);
        if (enabled) {
            editor.putInt(KEY_CONSECUTIVE_IGNORED, 0).putBoolean(KEY_UNACKNOWLEDGED_SHOWN, false);
        }
        editor.apply();
    }

    public int getReminderHour() {
        int saved = prefs.getInt(KEY_REMINDER_HOUR, -1);
        if (saved >= 0 && saved <= 23) {
            return saved;
        }
        return RemoteSwitches.getInstance(appContext).getDailyNotifHour();
    }

    public int getReminderMinute() {
        int saved = prefs.getInt(KEY_REMINDER_MINUTE, 0);
        return Math.max(0, Math.min(59, saved));
    }

    public void setReminderTime(int hour, int minute) {
        prefs.edit()
                .putInt(KEY_REMINDER_HOUR, Math.max(0, Math.min(23, hour)))
                .putInt(KEY_REMINDER_MINUTE, Math.max(0, Math.min(59, minute)))
                .apply();
    }

    public void markOpenedToday() {
        prefs.edit()
                .putString(KEY_LAST_OPENED_DAY, today())
                .putInt(KEY_CONSECUTIVE_IGNORED, 0)
                .putBoolean(KEY_UNACKNOWLEDGED_SHOWN, false)
                .apply();
    }

    public boolean wasOpenedToday() {
        return today().equals(prefs.getString(KEY_LAST_OPENED_DAY, ""));
    }

    public void markDailyChallengeCompletedToday() {
        prefs.edit().putString(KEY_LAST_DAILY_COMPLETED_DAY, today()).apply();
    }

    public boolean isDailyChallengeCompletedToday() {
        return today().equals(prefs.getString(KEY_LAST_DAILY_COMPLETED_DAY, ""));
    }

    public int getShownTodayCount() {
        String savedDay = prefs.getString(KEY_SHOWN_DAY, "");
        return today().equals(savedDay) ? prefs.getInt(KEY_SHOWN_DAY_COUNT, 0) : 0;
    }

    public int getConsecutiveIgnored() {
        return prefs.getInt(KEY_CONSECUTIVE_IGNORED, 0);
    }

    public void rollIgnoredIfUnacknowledged() {
        if (prefs.getBoolean(KEY_UNACKNOWLEDGED_SHOWN, false)) {
            int next = prefs.getInt(KEY_CONSECUTIVE_IGNORED, 0) + 1;
            prefs.edit()
                    .putInt(KEY_CONSECUTIVE_IGNORED, next)
                    .putBoolean(KEY_UNACKNOWLEDGED_SHOWN, false)
                    .apply();
        }
    }

    public void recordNotificationOpened() {
        prefs.edit()
                .putInt(KEY_CONSECUTIVE_IGNORED, 0)
                .putBoolean(KEY_UNACKNOWLEDGED_SHOWN, false)
                .apply();
    }

    public int getAndAdvanceMessageIndex() {
        int current = prefs.getInt(KEY_MESSAGE_INDEX, 0);
        prefs.edit().putInt(KEY_MESSAGE_INDEX, current + 1).apply();
        return current;
    }

    public void recordDailyReminderShown() {
        String todayStr = today();
        int count = todayStr.equals(prefs.getString(KEY_SHOWN_DAY, ""))
                ? prefs.getInt(KEY_SHOWN_DAY_COUNT, 0)
                : 0;
        prefs.edit()
                .putString(KEY_SHOWN_DAY, todayStr)
                .putInt(KEY_SHOWN_DAY_COUNT, count + 1)
                .putBoolean(KEY_UNACKNOWLEDGED_SHOWN, true)
                .apply();
    }

    public boolean wasPermissionAskedAfterAction() {
        return prefs.getBoolean(KEY_PERM_ASKED_AFTER_ACTION, false);
    }

    public void markPermissionAskedAfterAction() {
        prefs.edit().putBoolean(KEY_PERM_ASKED_AFTER_ACTION, true).apply();
    }

    public void setPendingDeeplink(@Nullable String deeplink) {
        if (deeplink == null || deeplink.trim().isEmpty()) {
            prefs.edit().remove(KEY_PENDING_DEEPLINK).apply();
        } else {
            prefs.edit().putString(KEY_PENDING_DEEPLINK, deeplink.trim()).apply();
        }
    }

    @Nullable
    public String consumePendingDeeplink() {
        String link = prefs.getString(KEY_PENDING_DEEPLINK, null);
        if (link != null) {
            prefs.edit().remove(KEY_PENDING_DEEPLINK).apply();
        }
        return link;
    }

    private static String today() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }
}
