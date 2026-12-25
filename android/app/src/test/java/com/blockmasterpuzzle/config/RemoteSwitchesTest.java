package com.blockmasterpuzzle.config;

import static org.junit.Assert.*;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;

import java.util.HashMap;
import java.util.Map;

/**
 * Unit tests verifying RemoteSwitches defaults, fail-safe fallbacks, and overriding behavior.
 */
public class RemoteSwitchesTest {

    @Test
    public void userFacingSwitchesDefaultToOff() {
        RemoteSwitches switches = new RemoteSwitches(new RemoteSwitches.DefaultsConfigSource());

        assertFalse(switches.isAdsEnabled());
        assertFalse(switches.isBannerEnabled());
        assertFalse(switches.isNativeEnabled());
        assertFalse(switches.isInterstitialEnabled());
        assertFalse(switches.isRewardedEnabled());
        assertFalse(switches.isAppOpenEnabled());
        assertFalse(switches.isReviewEnabled());
        assertFalse(switches.isDailyNotifEnabled());
        assertFalse(switches.isHouseAdsEnabled());
        assertTrue(switches.isHouseAdsFallbackOnly());
        assertTrue(switches.shouldSkipNotifIfOpenedToday());
        assertTrue(switches.isAnalyticsEnabled());
    }

    @Test
    public void numericAndJsonDefaultsMatchTemplate() throws Exception {
        RemoteSwitches switches = new RemoteSwitches(new RemoteSwitches.DefaultsConfigSource());

        assertEquals(300L, switches.getInterstitialMinIntervalSec());
        assertEquals(2, switches.getInterstitialMaxPerDay());
        assertEquals(10, switches.getNativeEveryN());
        assertEquals(2, switches.getAdsGracePeriodDays());

        assertEquals(3, switches.getReviewMinDays());
        assertEquals(5, switches.getReviewMinLaunches());
        assertEquals(2, switches.getReviewMinActions());
        assertEquals(60, switches.getReviewCooldownDays());

        assertEquals(19, switches.getDailyNotifHour());
        assertEquals(5, switches.getNotifStopAfterIgnored());
        assertEquals(1, switches.getNotifMaxPerDay());

        assertEquals(0L, switches.getUpdateMinVersionCode());
        assertEquals(0L, switches.getUpdateRecommendedVersionCode());

        JSONArray messages = new JSONArray(switches.getDailyNotifMessagesJson());
        assertTrue(messages.length() >= 1);
        assertEquals("daily", messages.getJSONObject(0).getString("deeplink"));

        JSONArray houseApps = new JSONArray(switches.getHouseAdsAppsJson());
        assertEquals(1, houseApps.length());
        assertEquals("com.dotwidgets.pro", houseApps.getJSONObject(0).getString("package"));
    }

    @Test
    public void adFormatsRespectMasterAdsEnabledSwitch() {
        Map<String, Object> overrides = new HashMap<>();
        overrides.put(RemoteSwitches.KEY_ADS_ENABLED, false);
        overrides.put(RemoteSwitches.KEY_ADS_BANNER_ENABLED, true);
        overrides.put(RemoteSwitches.KEY_ADS_INTERSTITIAL_ENABLED, true);

        RemoteSwitches switches = new RemoteSwitches(mapSource(overrides));
        assertFalse(switches.isBannerEnabled());
        assertFalse(switches.isInterstitialEnabled());

        overrides.put(RemoteSwitches.KEY_ADS_ENABLED, true);
        assertTrue(switches.isBannerEnabled());
        assertTrue(switches.isInterstitialEnabled());
        assertFalse(switches.isAppOpenEnabled());
    }

    @Test
    public void toJsonObjectContainsAll35Keys() {
        RemoteSwitches switches = new RemoteSwitches(new RemoteSwitches.DefaultsConfigSource());
        JSONObject json = switches.toJsonObject();

        assertEquals(35, json.length());
        assertTrue(json.has(RemoteSwitches.KEY_ADS_ENABLED));
        assertTrue(json.has(RemoteSwitches.KEY_ANALYTICS_ENABLED));
        assertTrue(json.has(RemoteSwitches.KEY_UPDATE_MIN_VERSION_CODE));
        assertTrue(json.has(RemoteSwitches.KEY_HOUSE_ADS_APPS));
        assertTrue(json.has(RemoteSwitches.KEY_NOTIF_DAILY_MESSAGES));
        assertTrue(json.has(RemoteSwitches.KEY_SURGES_ENABLED));
        assertTrue(json.has(RemoteSwitches.KEY_SURGES_STEP));
        assertTrue(json.has(RemoteSwitches.KEY_SURGES_BOMB_MOVES));
        assertTrue(json.has(RemoteSwitches.KEY_TIDE_ENABLED));
        assertTrue(json.has(RemoteSwitches.KEY_TIDE_EVERY_MOVES));
        assertTrue(json.has(RemoteSwitches.KEY_ARROW_MODE_ENABLED));
        assertTrue(json.has(RemoteSwitches.KEY_ARROW_INTERSTITIAL_EVERY));
    }

    @Test
    public void templeArrowsDefaultsAreOnWithAnInterstitialEvery10Levels() {
        RemoteSwitches switches = new RemoteSwitches(new RemoteSwitches.DefaultsConfigSource());
        assertTrue(switches.isArrowModeEnabled());
        assertEquals(10L, switches.getArrowInterstitialEvery());
        assertEquals(60L, switches.getArrowInterstitialMinIntervalSec());

        Map<String, Object> overrides = new HashMap<>();
        overrides.put(RemoteSwitches.KEY_ARROW_INTERSTITIAL_EVERY, 0L);
        assertEquals(1L, new RemoteSwitches(mapSource(overrides)).getArrowInterstitialEvery());
    }

    @Test
    public void surgeDefaultsAreOnEvery1000PointsWith8MoveBombs() {
        RemoteSwitches switches = new RemoteSwitches(new RemoteSwitches.DefaultsConfigSource());
        assertTrue(switches.isSurgesEnabled());
        assertEquals(1000L, switches.getSurgesStep());
        assertEquals(8L, switches.getSurgesBombMoves());
    }

    private static RemoteSwitches.ConfigSource mapSource(Map<String, Object> map) {
        return new RemoteSwitches.ConfigSource() {
            @Override
            public boolean getBoolean(String key, boolean fallback) {
                Object v = map.get(key);
                return v instanceof Boolean ? (Boolean) v : fallback;
            }

            @Override
            public long getLong(String key, long fallback) {
                Object v = map.get(key);
                return v instanceof Number ? ((Number) v).longValue() : fallback;
            }

            @Override
            public String getString(String key, String fallback) {
                Object v = map.get(key);
                return v instanceof String ? (String) v : fallback;
            }
        };
    }
}
