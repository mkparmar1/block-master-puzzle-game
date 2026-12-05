package com.blockmasterpuzzle.notifications;

import static org.junit.Assert.*;

import org.junit.Test;

import java.util.concurrent.TimeUnit;

/**
 * Unit tests for NotificationPolicy reminder rules, message rotation, and delay calculation.
 */
public class NotificationPolicyTest {

    @Test
    public void reminderSkipsWhenDisabledOpenedTodayDailyDoneOrIgnored() {
        // Eligible baseline
        assertTrue(NotificationPolicy.shouldSendDailyReminder(
                true, true, true, true, false, false, 0, 5, 0, 1
        ));

        // Remote switch off
        assertFalse(NotificationPolicy.shouldSendDailyReminder(
                false, true, true, true, false, false, 0, 5, 0, 1
        ));

        // User toggle off
        assertFalse(NotificationPolicy.shouldSendDailyReminder(
                true, false, true, true, false, false, 0, 5, 0, 1
        ));

        // Missing POST_NOTIFICATIONS permission
        assertFalse(NotificationPolicy.shouldSendDailyReminder(
                true, true, false, true, false, false, 0, 5, 0, 1
        ));

        // Skipped if opened today
        assertFalse(NotificationPolicy.shouldSendDailyReminder(
                true, true, true, true, true, false, 0, 5, 0, 1
        ));

        // Skipped if today's daily challenge already completed
        assertFalse(NotificationPolicy.shouldSendDailyReminder(
                true, true, true, false, false, true, 0, 5, 0, 1
        ));

        // Stopped after N ignored in a row
        assertFalse(NotificationPolicy.shouldSendDailyReminder(
                true, true, true, true, false, false, 5, 5, 0, 1
        ));

        // Daily cap reached
        assertFalse(NotificationPolicy.shouldSendDailyReminder(
                true, true, true, true, false, false, 0, 5, 1, 1
        ));
    }

    @Test
    public void picksRotatingMessagesAndFallsBackSafely() {
        String json = "[{\"title\":\"T1\",\"text\":\"B1\",\"deeplink\":\"daily\"}," +
                "{\"title\":\"T2\",\"text\":\"B2\",\"deeplink\":\"home\"}]";

        NotificationPolicy.ReminderMessage m0 = NotificationPolicy.pickRotatingMessage(json, 0);
        assertEquals("T1", m0.title);
        assertEquals("daily", m0.deeplink);

        NotificationPolicy.ReminderMessage m1 = NotificationPolicy.pickRotatingMessage(json, 1);
        assertEquals("T2", m1.title);
        assertEquals("home", m1.deeplink);

        NotificationPolicy.ReminderMessage wrapped = NotificationPolicy.pickRotatingMessage(json, 2);
        assertEquals("T1", wrapped.title);

        NotificationPolicy.ReminderMessage malformed = NotificationPolicy.pickRotatingMessage("not-json", 0);
        assertEquals("Your daily puzzle is ready", malformed.title);
        assertEquals("daily", malformed.deeplink);
    }

    @Test
    public void computesDelayForSameDayAndNextDay() {
        long sameDay = NotificationPolicy.computeInitialDelayMs(10, 0, 19, 30);
        assertEquals(TimeUnit.MINUTES.toMillis(9 * 60 + 30), sameDay);

        long nextDay = NotificationPolicy.computeInitialDelayMs(20, 0, 19, 0);
        assertEquals(TimeUnit.HOURS.toMillis(23), nextDay);
    }
}
