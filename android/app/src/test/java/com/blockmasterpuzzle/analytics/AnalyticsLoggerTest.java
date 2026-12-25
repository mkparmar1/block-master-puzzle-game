package com.blockmasterpuzzle.analytics;

import static org.junit.Assert.*;

import org.junit.Test;

/**
 * Unit tests for AnalyticsLogger gating and product-event allowlist rules.
 */
public class AnalyticsLoggerTest {

    @Test
    public void collectionIsAlwaysOffInDebugBuilds() {
        assertFalse(AnalyticsLogger.isCollectionAllowed(true, true, true));
        assertFalse(AnalyticsLogger.isCollectionAllowed(false, false, true));
        assertFalse(AnalyticsLogger.isCollectionAllowed(false, true, false));
        assertTrue(AnalyticsLogger.isCollectionAllowed(false, true, true));
    }

    @Test
    public void onlyProductEventsAndSafeParamsAreAllowlisted() {
        assertTrue(AnalyticsLogger.isAllowedEvent(AnalyticsLogger.EVENT_LEVEL_COMPLETED));
        assertTrue(AnalyticsLogger.isAllowedEvent(AnalyticsLogger.EVENT_ARROW_LEVEL_START));
        assertTrue(AnalyticsLogger.isAllowedEvent(AnalyticsLogger.EVENT_ARROW_LEVEL_COMPLETE));
        assertTrue(AnalyticsLogger.isAllowedEvent(AnalyticsLogger.EVENT_ARROW_LEVEL_FAIL));
        assertTrue(AnalyticsLogger.isAllowedEvent(AnalyticsLogger.EVENT_ARROW_HINT_USED));
        assertTrue(AnalyticsLogger.isAllowedParam("lives_left"));
        assertTrue(AnalyticsLogger.isAllowedEvent(AnalyticsLogger.EVENT_GAME_OVER));
        assertTrue(AnalyticsLogger.isAllowedEvent(AnalyticsLogger.EVENT_HIGH_SCORE));
        assertTrue(AnalyticsLogger.isAllowedEvent(AnalyticsLogger.EVENT_SCREEN_VIEW));
        assertTrue(AnalyticsLogger.isAllowedEvent(AnalyticsLogger.EVENT_REVIEW_PROMPT_SHOWN));
        assertTrue(AnalyticsLogger.isAllowedEvent(AnalyticsLogger.EVENT_NOTIFICATION_SHOWN));
        assertTrue(AnalyticsLogger.isAllowedEvent(AnalyticsLogger.EVENT_NOTIFICATION_OPEN));
        assertTrue(AnalyticsLogger.isAllowedEvent(AnalyticsLogger.EVENT_HOUSE_AD_SHOWN));
        assertTrue(AnalyticsLogger.isAllowedEvent(AnalyticsLogger.EVENT_HOUSE_AD_CLICK));

        assertFalse(AnalyticsLogger.isAllowedEvent("custom_arbitrary_event"));

        assertTrue(AnalyticsLogger.isAllowedParam("level"));
        assertTrue(AnalyticsLogger.isAllowedParam("mode"));
        assertTrue(AnalyticsLogger.isAllowedParam("score"));
        assertFalse(AnalyticsLogger.isAllowedParam("email"));
        assertFalse(AnalyticsLogger.isAllowedParam("location"));
        assertFalse(AnalyticsLogger.isAllowedParam("typed_text"));
    }
}
