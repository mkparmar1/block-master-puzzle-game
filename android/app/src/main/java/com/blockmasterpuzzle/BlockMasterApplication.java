package com.blockmasterpuzzle;

import android.app.Application;
import android.util.Log;

import com.blockmasterpuzzle.analytics.AnalyticsLogger;
import com.blockmasterpuzzle.config.RemoteSwitches;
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
