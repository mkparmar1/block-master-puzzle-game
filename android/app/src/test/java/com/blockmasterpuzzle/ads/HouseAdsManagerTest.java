package com.blockmasterpuzzle.ads;

import static org.junit.Assert.*;

import org.junit.Test;

import java.util.List;
import java.util.Random;

/**
 * Unit tests for HouseAdsManager filtering, weighted selection, fallback logic, and Play referrer URL.
 */
public class HouseAdsManagerTest {

    @Test
    public void filtersOutCurrentAppAndInvalidEntries() {
        String json = "[" +
                "{\"package\":\"com.blockmasterpuzzle\",\"title\":\"Self\",\"text\":\"Skip\",\"icon_url\":\"\",\"cta\":\"Play\",\"weight\":10}," +
                "{\"package\":\"com.dotwidgets.pro\",\"title\":\"Dot Widgets\",\"text\":\"Dot-matrix widgets\",\"icon_url\":\"\",\"cta\":\"Install\",\"weight\":3}," +
                "{\"package\":\"com.zero.weight\",\"title\":\"Zero\",\"text\":\"Skip\",\"icon_url\":\"\",\"cta\":\"Install\",\"weight\":0}" +
                "]";

        List<HouseAdsManager.HouseAdItem> apps = HouseAdsManager.parseApps(json, "com.blockmasterpuzzle");
        assertEquals(1, apps.size());
        assertEquals("com.dotwidgets.pro", apps.get(0).packageName);
    }

    @Test
    public void weightedPickDistributesByWeight() {
        String json = "[" +
                "{\"package\":\"com.app.a\",\"title\":\"A\",\"text\":\"\",\"icon_url\":\"\",\"cta\":\"Install\",\"weight\":1}," +
                "{\"package\":\"com.app.b\",\"title\":\"B\",\"text\":\"\",\"icon_url\":\"\",\"cta\":\"Install\",\"weight\":3}" +
                "]";
        List<HouseAdsManager.HouseAdItem> apps = HouseAdsManager.parseApps(json, "com.blockmasterpuzzle");

        Random rng = new Random(42L);
        int countB = 0;
        for (int i = 0; i < 200; i++) {
            HouseAdsManager.HouseAdItem picked = HouseAdsManager.pickWeighted(apps, rng);
            assertNotNull(picked);
            if ("com.app.b".equals(picked.packageName)) {
                countB++;
            }
        }
        assertTrue(countB > 120);
    }

    @Test
    public void fallbackOnlyHonorsAdmobAndConsentState() {
        assertFalse(HouseAdsManager.shouldShowHouseAd(false, true, false, false, false, false));
        // Fallback only + AdMob already showing + ads on + consent given -> do not show house ad
        assertFalse(HouseAdsManager.shouldShowHouseAd(true, true, true, true, true, false));
        // Fallback only + AdMob failed to fill -> show house ad
        assertTrue(HouseAdsManager.shouldShowHouseAd(true, true, false, true, true, false));
        // Fallback only + AdMob ads off -> show house ad
        assertTrue(HouseAdsManager.shouldShowHouseAd(true, true, true, false, true, false));
        // Fallback only + consent not given -> show house ad
        assertTrue(HouseAdsManager.shouldShowHouseAd(true, true, true, true, false, false));
        // Not fallback only -> show regardless
        assertTrue(HouseAdsManager.shouldShowHouseAd(true, false, true, true, true, false));
        // Debug forceHouseAds -> always true
        assertTrue(HouseAdsManager.shouldShowHouseAd(false, true, true, true, true, true));
    }

    @Test
    public void trackedPlayUrlMatchesExpectedFormat() {
        String url = HouseAdsManager.buildTrackedPlayUrl("com.dotwidgets.pro", "com.blockmasterpuzzle");
        assertEquals(
                "https://play.google.com/store/apps/details?id=com.dotwidgets.pro&referrer=utm_source%3Dcom.blockmasterpuzzle%26utm_medium%3Dhouse_ad",
                url
        );
    }
}
