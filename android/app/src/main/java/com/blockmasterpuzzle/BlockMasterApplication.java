package com.blockmasterpuzzle;

import android.app.Application;
import android.util.Log;

import com.blockmasterpuzzle.ads.AppOpenAdController;
import com.blockmasterpuzzle.analytics.AnalyticsLogger;
import com.blockmasterpuzzle.config.RemoteSwitches;
import com.blockmasterpuzzle.notifications.NotificationChannels;
import com.blockmasterpuzzle.notifications.NotificationPrefs;
import com.blockmasterpuzzle.notifications.NotificationScheduler;
import com.blockmasterpuzzle.review.ReviewPromptManager;
import com.google.firebase.FirebaseApp;
import com.google.firebase.crashlytics.FirebaseCrashlytics;

/**
 * Application entry point configuring Firebase Crashlytics and Remote Config defaults at startup.
 */
public class BlockMasterApplication extends Application {
    private static final String TAG = "BlockMasterApp";

    private volatile boolean firebaseInitialized = false;

    @Override
    public void onCreate() {
        super.onCreate();
        initFirebase();
        RemoteSwitches.getInstance(this).initAndFetch();
        AnalyticsLogger.getInstance(this);
        ReviewPromptManager.getInstance(this).recordLaunch();
        NotificationChannels.ensureCreated(this);
        NotificationPrefs.getInstance(this).markOpenedToday();
        NotificationScheduler.subscribeFcmTopics(this);
        RemoteSwitches.getInstance(this).addListener(() -> NotificationScheduler.syncSchedule(this));
        NotificationScheduler.syncSchedule(this);
        new AppOpenAdController(this);
    }

    private void initFirebase() {
        try {
            if (FirebaseApp.getApps(this).isEmpty()) {
                FirebaseApp app = FirebaseApp.initializeApp(this);
                firebaseInitialized = (app != null);
            } else {
                firebaseInitialized = true;
            }
        } catch (Exception e) {
            Log.i(TAG, "FirebaseApp unavailable (add android/app/google-services.json to enable).");
            firebaseInitialized = false;
        }

        if (firebaseInitialized) {
            try {
                // Crashlytics is off in debug builds and on in release builds.
                FirebaseCrashlytics.getInstance().setCrashlyticsCollectionEnabled(!BuildConfig.DEBUG);
            } catch (Exception e) {
                Log.w(TAG, "Unable to configure FirebaseCrashlytics", e);
            }
        }
    }

    public boolean isFirebaseInitialized() {
        return firebaseInitialized;
    }
}
