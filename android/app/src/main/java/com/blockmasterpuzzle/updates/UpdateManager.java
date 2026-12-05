package com.blockmasterpuzzle.updates;

import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.blockmasterpuzzle.BuildConfig;
import com.blockmasterpuzzle.config.RemoteSwitches;
import com.blockmasterpuzzle.review.ReviewPromptManager;
import com.google.android.play.core.appupdate.AppUpdateInfo;
import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.InstallStateUpdatedListener;
import com.google.android.play.core.install.model.AppUpdateType;
import com.google.android.play.core.install.model.InstallStatus;
import com.google.android.play.core.install.model.UpdateAvailability;

import org.json.JSONException;
import org.json.JSONObject;

import java.util.Set;
import java.util.concurrent.CopyOnWriteArraySet;

/**
 * Coordinates Play In-App Updates (flexible flow) and Remote Config version thresholds.
 */
public class UpdateManager {
    private static final String TAG = "UpdateManager";
    public static final int REQUEST_CODE_APP_UPDATE = 9401;

    private static volatile UpdateManager instance;

    private final Context appContext;
    private final AppUpdateManager appUpdateManager;
    private final Set<Runnable> listeners = new CopyOnWriteArraySet<>();
    private volatile boolean downloaded = false;
    private volatile String debugModeOverride = "";

    private final InstallStateUpdatedListener installStateListener = state -> {
        if (state.installStatus() == InstallStatus.DOWNLOADED) {
            downloaded = true;
            notifyListeners();
        }
    };

    private UpdateManager(Context context) {
        this.appContext = context.getApplicationContext();
        this.appUpdateManager = AppUpdateManagerFactory.create(this.appContext);
        try {
            this.appUpdateManager.registerListener(installStateListener);
        } catch (Exception e) {
            Log.w(TAG, "Unable to register AppUpdateManager listener", e);
        }
    }

    public static UpdateManager getInstance(@NonNull Context context) {
        if (instance == null) {
            synchronized (UpdateManager.class) {
                if (instance == null) {
                    instance = new UpdateManager(context);
                }
            }
        }
        return instance;
    }

    public void checkDownloadedOnResume() {
        try {
            appUpdateManager.getAppUpdateInfo().addOnSuccessListener(info -> {
                if (info.installStatus() == InstallStatus.DOWNLOADED && !downloaded) {
                    downloaded = true;
                    notifyListeners();
                }
            });
        } catch (Exception ignored) {
        }
    }

    public void setDebugModeOverride(@Nullable String mode) {
        if (!BuildConfig.DEBUG) {
            return;
        }
        debugModeOverride = mode != null ? mode : "";
        notifyListeners();
    }

    public UpdatePolicy.Mode getEffectiveMode() {
        if (BuildConfig.DEBUG && !debugModeOverride.isEmpty()) {
            if ("required".equals(debugModeOverride)) return UpdatePolicy.Mode.REQUIRED;
            if ("recommended".equals(debugModeOverride)) return UpdatePolicy.Mode.RECOMMENDED;
            return UpdatePolicy.Mode.NONE;
        }
        RemoteSwitches switches = RemoteSwitches.getInstance(appContext);
        return UpdatePolicy.evaluate(
                getCurrentVersionCode(),
                switches.getUpdateMinVersionCode(),
                switches.getUpdateRecommendedVersionCode()
        );
    }

    public void startFlexibleUpdate(@NonNull Activity activity, @Nullable Runnable onDone) {
        try {
            appUpdateManager.getAppUpdateInfo().addOnCompleteListener(task -> {
                if (!task.isSuccessful()) {
                    ReviewPromptManager.openPlayListing(activity);
                    if (onDone != null) onDone.run();
                    return;
                }
                AppUpdateInfo info = task.getResult();
                if (info.installStatus() == InstallStatus.DOWNLOADED) {
                    downloaded = true;
                    notifyListeners();
                    if (onDone != null) onDone.run();
                    return;
                }
                if (info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE
                        && info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE)) {
                    try {
                        appUpdateManager.startUpdateFlowForResult(
                                info,
                                activity,
                                AppUpdateOptions.newBuilder(AppUpdateType.FLEXIBLE).build(),
                                REQUEST_CODE_APP_UPDATE
                        );
                    } catch (Exception e) {
                        Log.w(TAG, "Failed to start flexible update flow", e);
                        ReviewPromptManager.openPlayListing(activity);
                    }
                } else {
                    ReviewPromptManager.openPlayListing(activity);
                }
                if (onDone != null) onDone.run();
            });
        } catch (Exception e) {
            ReviewPromptManager.openPlayListing(activity);
            if (onDone != null) onDone.run();
        }
    }

    public void completeFlexibleUpdate() {
        try {
            appUpdateManager.completeUpdate();
        } catch (Exception e) {
            Log.w(TAG, "Failed to complete flexible update", e);
        }
    }

    public JSONObject toJsonObject() {
        RemoteSwitches switches = RemoteSwitches.getInstance(appContext);
        JSONObject obj = new JSONObject();
        try {
            obj.put("mode", getEffectiveMode().value);
            obj.put("currentVersionCode", getCurrentVersionCode());
            obj.put("minVersionCode", switches.getUpdateMinVersionCode());
            obj.put("recommendedVersionCode", switches.getUpdateRecommendedVersionCode());
            obj.put("downloaded", downloaded);
        } catch (JSONException ignored) {
        }
        return obj;
    }

    public long getCurrentVersionCode() {
        try {
            PackageManager pm = appContext.getPackageManager();
            PackageInfo info = pm.getPackageInfo(appContext.getPackageName(), 0);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                return info.getLongVersionCode();
            }
            @SuppressWarnings("deprecation")
            long code = info.versionCode;
            return code;
        } catch (Exception e) {
            return BuildConfig.VERSION_CODE;
        }
    }

    public void addListener(@NonNull Runnable listener) {
        listeners.add(listener);
    }

    public void removeListener(@NonNull Runnable listener) {
        listeners.remove(listener);
    }

    private void notifyListeners() {
        for (Runnable listener : listeners) {
            listener.run();
        }
    }
}
