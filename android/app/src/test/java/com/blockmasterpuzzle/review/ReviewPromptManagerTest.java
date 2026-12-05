package com.blockmasterpuzzle.review;

import static org.junit.Assert.*;

import org.junit.Test;

import java.util.concurrent.TimeUnit;

/**
 * Unit tests for ReviewPromptManager eligibility thresholds and cooldowns.
 */
public class ReviewPromptManagerTest {

    @Test
    public void neverPromptsWhenDisabledOrOnFirstLaunch() {
        long install = 1_700_000_000_000L;
        long later = install + TimeUnit.DAYS.toMillis(10);

        // Disabled by Remote Config
        assertFalse(ReviewPromptManager.isEligible(false, later, install, 10, 5, 0L, 3, 5, 2, 60));

        // First launch blocked even if minLaunches is set to 1
        assertFalse(ReviewPromptManager.isEligible(true, later, install, 1, 5, 0L, 0, 1, 1, 60));
    }

    @Test
    public void enforcesDaysLaunchesActionsAndCooldown() {
        long install = 1_700_000_000_000L;
        long twoDaysLater = install + TimeUnit.DAYS.toMillis(2);
        long fourDaysLater = install + TimeUnit.DAYS.toMillis(4);

        // Not enough days (< 3)
        assertFalse(ReviewPromptManager.isEligible(true, twoDaysLater, install, 6, 3, 0L, 3, 5, 2, 60));

        // Not enough launches (< 5)
        assertFalse(ReviewPromptManager.isEligible(true, fourDaysLater, install, 4, 3, 0L, 3, 5, 2, 60));

        // Not enough completed actions (< 2)
        assertFalse(ReviewPromptManager.isEligible(true, fourDaysLater, install, 6, 1, 0L, 3, 5, 2, 60));

        // All criteria met with no prior prompt
        assertTrue(ReviewPromptManager.isEligible(true, fourDaysLater, install, 5, 2, 0L, 3, 5, 2, 60));

        // Within 60-day cooldown
        long recentPrompt = fourDaysLater - TimeUnit.DAYS.toMillis(30);
        assertFalse(ReviewPromptManager.isEligible(true, fourDaysLater, install, 10, 5, recentPrompt, 3, 5, 2, 60));

        // Past 60-day cooldown
        long oldPrompt = fourDaysLater - TimeUnit.DAYS.toMillis(61);
        assertTrue(ReviewPromptManager.isEligible(true, fourDaysLater, install, 10, 5, oldPrompt, 3, 5, 2, 60));
    }
}
