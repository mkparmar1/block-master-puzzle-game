package com.blockmasterpuzzle;

import android.app.Activity;
import android.app.Application;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;

import com.blockmasterpuzzle.analytics.AnalyticsLogger;
import com.blockmasterpuzzle.config.RemoteSwitches;
import com.blockmasterpuzzle.consent.ConsentManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;

/**
 * Capacitor bridge exposing native Firebase, UMP consent, analytics, and debug utilities.
 */
@CapacitorPlugin(name = "AppServices")
public class AppServicesPlugin extends Plugin {
    private final Runnable switchesListener = this::emitRemoteSwitches;
    private final Runnable consentListener = this::emitConsentStatus;

    @Override
    public void load() {
        super.load();
        RemoteSwitches.getInstance(getContext()).addListener(switchesListener);
        ConsentManager.getInstance(getContext()).addListener(consentListener);
    }

    @Override
    protected void handleOnDestroy() {
        RemoteSwitches.getInstance(getContext()).removeListener(switchesListener);
        ConsentManager.getInstance(getContext()).removeListener(consentListener);
        super.handleOnDestroy();
    }

    private void emitRemoteSwitches() {
        try {
            JSObject payload = JSObject.fromJSONObject(
                    RemoteSwitches.getInstance(getContext()).toJsonObject()
            );
            notifyListeners("remoteSwitchesUpdated", payload);
        } catch (JSONException ignored) {
        }
    }

    private void emitConsentStatus() {
        try {
            JSObject payload = JSObject.fromJSONObject(
                    ConsentManager.getInstance(getContext()).getSnapshot().toJsonObject()
            );
            notifyListeners("consentStatusUpdated", payload);
        } catch (JSONException ignored) {
        }
    }

    @PluginMethod
    public void getAppInfo(PluginCall call) {
        JSObject result = new JSObject();
        String versionName = BuildConfig.VERSION_NAME;
        long versionCode = BuildConfig.VERSION_CODE;

        try {
            PackageManager pm = getContext().getPackageManager();
            PackageInfo info = pm.getPackageInfo(getContext().getPackageName(), 0);
            if (info.versionName != null) {
                versionName = info.versionName;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                versionCode = info.getLongVersionCode();
            } else {
                @SuppressWarnings("deprecation")
                long legacyCode = info.versionCode;
                versionCode = legacyCode;
            }
        } catch (Exception ignored) {
        }

        boolean firebaseInit = false;
        Application app = getActivity() != null ? getActivity().getApplication() : null;
        if (app instanceof BlockMasterApplication) {
            firebaseInit = ((BlockMasterApplication) app).isFirebaseInitialized();
        }

        result.put("versionName", versionName);
        result.put("versionCode", versionCode);
        result.put("packageName", getContext().getPackageName());
        result.put("isDebug", BuildConfig.DEBUG);
        result.put("firebaseInitialized", firebaseInit);
        call.resolve(result);
    }

    @PluginMethod
    public void getRemoteSwitches(PluginCall call) {
        try {
            JSObject payload = JSObject.fromJSONObject(
                    RemoteSwitches.getInstance(getContext()).toJsonObject()
            );
            call.resolve(payload);
        } catch (JSONException e) {
            call.reject("Failed to serialize remote switches", e);
        }
    }

    @PluginMethod
    public void getConsentStatus(PluginCall call) {
        try {
            JSObject payload = JSObject.fromJSONObject(
                    ConsentManager.getInstance(getContext()).getSnapshot().toJsonObject()
            );
            call.resolve(payload);
        } catch (JSONException e) {
            call.reject("Failed to serialize consent status", e);
        }
    }

    @PluginMethod
    public void requestConsentInfo(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            getConsentStatus(call);
            return;
        }
        activity.runOnUiThread(() ->
                ConsentManager.getInstance(getContext()).requestConsentInfo(activity, snapshot -> {
                    try {
                        call.resolve(JSObject.fromJSONObject(snapshot.toJsonObject()));
                    } catch (JSONException e) {
                        call.reject("Failed to serialize consent status", e);
                    }
                })
        );
    }

    @PluginMethod
    public void showPrivacyOptionsForm(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }
        activity.runOnUiThread(() ->
                ConsentManager.getInstance(getContext()).showPrivacyOptionsForm(activity, snapshot -> {
                    try {
                        call.resolve(JSObject.fromJSONObject(snapshot.toJsonObject()));
                    } catch (JSONException e) {
                        call.reject("Failed to serialize consent status", e);
                    }
                })
        );
    }

    @PluginMethod
    public void logScreenView(PluginCall call) {
        String screenName = call.getString("screenName");
        if (screenName != null && !screenName.trim().isEmpty()) {
            AnalyticsLogger.getInstance(getContext()).logScreenView(screenName.trim());
        }
        call.resolve();
    }

    @PluginMethod
    public void logEvent(PluginCall call) {
        String name = call.getString("name");
        JSObject params = call.getObject("params");
        if (name != null && !name.trim().isEmpty()) {
            AnalyticsLogger.getInstance(getContext()).logAllowlistedEvent(name.trim(), params);
        }
        call.resolve();
    }

    @PluginMethod
    public void forceTestCrash(PluginCall call) {
        if (!BuildConfig.DEBUG) {
            call.reject("Test crash is only available in debug builds.");
            return;
        }
        call.resolve();
        new Handler(Looper.getMainLooper()).post(() -> {
            throw new RuntimeException("Block Master Debug Test Crash");
        });
    }
}
