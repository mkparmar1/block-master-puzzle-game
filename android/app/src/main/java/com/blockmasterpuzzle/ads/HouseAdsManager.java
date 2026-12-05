package com.blockmasterpuzzle.ads;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.annotation.VisibleForTesting;

import com.blockmasterpuzzle.BuildConfig;
import com.blockmasterpuzzle.analytics.AnalyticsLogger;
import com.blockmasterpuzzle.config.RemoteSwitches;
import com.blockmasterpuzzle.consent.ConsentManager;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.UnsupportedEncodingException;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/**
 * Manages weighted house-ad cross-promotion for own apps and tracked Play Store links.
 */
public class HouseAdsManager {
    private static final String TAG = "HouseAdsManager";
    private static final String PREFS_NAME = "block_master_house_ads";
    private static final String KEY_FORCE_HOUSE_ADS = "debug_force_house_ads";

    public static final class HouseAdItem {
        public final String packageName;
        public final String title;
        public final String text;
        public final String iconUrl;
        public final String cta;
        public final int weight;

        public HouseAdItem(
                String packageName,
                String title,
                String text,
                String iconUrl,
                String cta,
                int weight
        ) {
            this.packageName = packageName;
            this.title = title;
            this.text = text;
            this.iconUrl = iconUrl;
            this.cta = cta;
            this.weight = weight;
        }

        public JSONObject toJsonObject() {
            JSONObject obj = new JSONObject();
            try {
                obj.put("package", packageName);
                obj.put("title", title);
                obj.put("text", text);
                obj.put("icon_url", iconUrl);
                obj.put("cta", cta);
                obj.put("weight", weight);
            } catch (JSONException ignored) {
            }
            return obj;
        }
    }

    private static volatile HouseAdsManager instance;

    private final Context appContext;
    private final SharedPreferences prefs;
    private final Random random = new Random();

    private HouseAdsManager(Context context) {
        this.appContext = context.getApplicationContext();
        this.prefs = this.appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    public static HouseAdsManager getInstance(@NonNull Context context) {
        if (instance == null) {
            synchronized (HouseAdsManager.class) {
                if (instance == null) {
                    instance = new HouseAdsManager(context);
                }
            }
        }
        return instance;
    }

    public boolean isForceHouseAdsEnabled() {
        return BuildConfig.DEBUG && prefs.getBoolean(KEY_FORCE_HOUSE_ADS, false);
    }

    public void setForceHouseAdsEnabled(boolean enabled) {
        if (!BuildConfig.DEBUG) {
            return;
        }
        prefs.edit().putBoolean(KEY_FORCE_HOUSE_ADS, enabled).apply();
    }

    public List<HouseAdItem> getApps() {
        String json = RemoteSwitches.getInstance(appContext).getHouseAdsAppsJson();
        return parseApps(json, appContext.getPackageName());
    }

    @Nullable
    public HouseAdItem pickForPlacement(boolean admobHasAd) {
        RemoteSwitches switches = RemoteSwitches.getInstance(appContext);
        boolean eligible = shouldShowHouseAd(
                switches.isHouseAdsEnabled(),
                switches.isHouseAdsFallbackOnly(),
                admobHasAd,
                switches.isAdsEnabled(),
                ConsentManager.getInstance(appContext).canRequestAds(),
                isForceHouseAdsEnabled()
        );
        if (!eligible) {
            return null;
        }
        return pickWeighted(getApps(), random);
    }

    public void openTrackedPlayStore(@NonNull String targetPackage, @NonNull String placement) {
        if (targetPackage.trim().isEmpty() || targetPackage.equalsIgnoreCase(appContext.getPackageName())) {
            return;
        }
        AnalyticsLogger.getInstance(appContext).logHouseAdClick(targetPackage, placement);
        String url = buildTrackedPlayUrl(targetPackage, appContext.getPackageName());
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            appContext.startActivity(intent);
        } catch (Exception e) {
            Log.w(TAG, "Unable to open Play Store link for " + targetPackage, e);
        }
    }

    public JSONObject toStateJsonObject() {
        RemoteSwitches switches = RemoteSwitches.getInstance(appContext);
        JSONObject obj = new JSONObject();
        JSONArray arr = new JSONArray();
        for (HouseAdItem item : getApps()) {
            arr.put(item.toJsonObject());
        }
        try {
            obj.put("houseAdsEnabled", switches.isHouseAdsEnabled());
            obj.put("fallbackOnly", switches.isHouseAdsFallbackOnly());
            obj.put("forceHouseAds", isForceHouseAdsEnabled());
            obj.put("apps", arr);
        } catch (JSONException ignored) {
        }
        return obj;
    }

    @VisibleForTesting
    static List<HouseAdItem> parseApps(String json, String currentPackage) {
        List<HouseAdItem> result = new ArrayList<>();
        if (json == null || json.trim().isEmpty()) {
            return result;
        }
        try {
            JSONArray array = new JSONArray(json);
            for (int i = 0; i < array.length(); i++) {
                JSONObject obj = array.optJSONObject(i);
                if (obj == null) continue;
                String pkg = obj.optString("package", "").trim();
                if (pkg.isEmpty() || (currentPackage != null && pkg.equalsIgnoreCase(currentPackage))) {
                    continue;
                }
                String title = obj.optString("title", pkg).trim();
                String text = obj.optString("text", "").trim();
                String iconUrl = obj.optString("icon_url", "").trim();
                String cta = obj.optString("cta", "Install").trim();
                int weight = obj.has("weight") ? obj.optInt("weight", 1) : 1;
                if (weight <= 0) {
                    continue;
                }
                result.add(new HouseAdItem(
                        pkg,
                        title.isEmpty() ? pkg : title,
                        text,
                        iconUrl,
                        cta.isEmpty() ? "Install" : cta,
                        weight
                ));
            }
        } catch (Exception e) {
            Log.w(TAG, "Failed to parse house_ads_apps JSON", e);
        }
        return result;
    }

    @VisibleForTesting
    static boolean shouldShowHouseAd(
            boolean houseAdsEnabled,
            boolean fallbackOnly,
            boolean admobHasAd,
            boolean admobAdsEnabled,
            boolean consentGiven,
            boolean forceHouseAds
    ) {
        if (forceHouseAds) {
            return true;
        }
        if (!houseAdsEnabled) {
            return false;
        }
        if (!fallbackOnly) {
            return true;
        }
        return !admobHasAd || !admobAdsEnabled || !consentGiven;
    }

    @VisibleForTesting
    @Nullable
    static HouseAdItem pickWeighted(List<HouseAdItem> items, Random rng) {
        if (items == null || items.isEmpty()) {
            return null;
        }
        int totalWeight = 0;
        for (HouseAdItem item : items) {
            totalWeight += Math.max(1, item.weight);
        }
        if (totalWeight <= 0) {
            return items.get(0);
        }
        int roll = rng.nextInt(totalWeight);
        int cumulative = 0;
        for (HouseAdItem item : items) {
            cumulative += Math.max(1, item.weight);
            if (roll < cumulative) {
                return item;
            }
        }
        return items.get(items.size() - 1);
    }

    @VisibleForTesting
    static String buildTrackedPlayUrl(String targetPackage, String currentPackage) {
        String encodedPkg = urlEncode(targetPackage);
        String encodedSource = urlEncode(currentPackage);
        String referrer = urlEncode("utm_source=" + encodedSource + "&utm_medium=house_ad");
        return "https://play.google.com/store/apps/details?id=" + encodedPkg + "&referrer=" + referrer;
    }

    private static String urlEncode(String value) {
        try {
            return URLEncoder.encode(value != null ? value : "", "UTF-8");
        } catch (UnsupportedEncodingException e) {
            return value != null ? value : "";
        }
    }
}
