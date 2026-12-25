package com.blockmasterpuzzle.ads;

import static org.junit.Assert.*;

import org.junit.Test;

import java.util.concurrent.TimeUnit;

/**
 * Unit tests for AdsGate screen rules, consent, grace period, caps, and ad-free pass.
 */
public class AdsGateTest {

    @Test
    public void templeArrowsInterstitialUsesItsOwnTimeGap() {
        long now = 1_000_000_000L;
        assertTrue(AdsGate.canShowArrowInterstitialGap(now, 0L, 60));
        assertTrue(AdsGate.canShowArrowInterstitialGap(now, now - 1_000L, 0));
        assertFalse(AdsGate.canShowArrowInterstitialGap(now, now - 30_000L, 60));
        assertTrue(AdsGate.canShowArrowInterstitialGap(now, now - 60_000L, 60));
    }

    @Test
    public void bannerOnEveryScreenExceptTutorialAndGameOver() {
        for (String screen : new String[]{"home", "level-selection", "modes", "game", "settings",
                "leaderboard", "daily", "quests", "journey", "arrow"}) {
            assertTrue(screen, AdsGate.isScreenAllowedForBanner(screen));
        }

        assertFalse(AdsGate.isScreenAllowedForBanner("tutorial"));
        assertFalse(AdsGate.isScreenAllowedForBanner("game_over"));
        assertFalse(AdsGate.isScreenAllowedForBanner(""));
    }

    @Test
    public void passiveAdsRequireConsentRemoteSwitchNoGraceAndNoAdFree() {
        // Consent denied blocks even with forceTestAds
        assertFalse(AdsGate.canShowPassiveAd(false, true, true, true, false, false));
        // Ad-free 24h blocks passive ads
        assertFalse(AdsGate.canShowPassiveAd(true, true, true, true, false, true));
        // Within grace period blocks passive ads in normal mode
        assertFalse(AdsGate.canShowPassiveAd(true, true, true, false, true, false));
        // Remote switch off blocks passive ads in normal mode
        assertFalse(AdsGate.canShowPassiveAd(true, false, true, false, false, false));
        // Empty unit ID blocks ads
        assertFalse(AdsGate.canShowPassiveAd(true, true, false, true, false, false));
        // Normal eligible case
        assertTrue(AdsGate.canShowPassiveAd(true, true, true, false, false, false));
        // Debug forceTestAds overrides remote switch & grace period when consent & unit exist
        assertTrue(AdsGate.canShowPassiveAd(true, false, true, true, true, false));
    }

    @Test
    public void gracePeriodRespectsInstallTimestamp() {
        long install = 1_700_000_000_000L;
        long oneDayLater = install + TimeUnit.DAYS.toMillis(1);
        long twoDaysLater = install + TimeUnit.DAYS.toMillis(2);

        assertTrue(AdsGate.isWithinGracePeriod(oneDayLater, install, 2));
        assertFalse(AdsGate.isWithinGracePeriod(twoDaysLater, install, 2));
        assertFalse(AdsGate.isWithinGracePeriod(install, install, 0));
    }

    @Test
    public void interstitialCapsEnforceMinIntervalAndDailyMax() {
        long now = 1_700_000_500_000L;
        // Too soon (< 300s)
        assertFalse(AdsGate.canShowInterstitialCaps(now, now - TimeUnit.SECONDS.toMillis(120), 0, 300, 2));
        // At daily max
        assertFalse(AdsGate.canShowInterstitialCaps(now, now - TimeUnit.SECONDS.toMillis(600), 2, 300, 2));
        // Eligible
        assertTrue(AdsGate.canShowInterstitialCaps(now, now - TimeUnit.SECONDS.toMillis(300), 1, 300, 2));
    }

    @Test
    public void nativeCadenceRespectsEveryN() {
        assertFalse(AdsGate.shouldShowNativeForCount(0, 10));
        assertFalse(AdsGate.shouldShowNativeForCount(3, 10));
        assertTrue(AdsGate.shouldShowNativeForCount(10, 10));
        assertTrue(AdsGate.shouldShowNativeForCount(20, 10));
        assertTrue(AdsGate.shouldShowNativeForCount(1, 1));
    }

    @Test
    public void rewardedPolicyRequiresConsentAndUnitId() {
        assertFalse(AdsGate.canShowRewardedPolicy(false, true, true, true));
        assertFalse(AdsGate.canShowRewardedPolicy(true, false, true, false));
        assertTrue(AdsGate.canShowRewardedPolicy(true, true, true, false));
        assertTrue(AdsGate.canShowRewardedPolicy(true, false, true, true));
    }
}
