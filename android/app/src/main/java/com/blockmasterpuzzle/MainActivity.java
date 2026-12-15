package com.blockmasterpuzzle;

import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.blockmasterpuzzle.analytics.AnalyticsLogger;
import com.blockmasterpuzzle.consent.ConsentManager;
import com.blockmasterpuzzle.notifications.DailyReminderWorker;
import com.blockmasterpuzzle.notifications.NotificationChannels;
import com.blockmasterpuzzle.notifications.NotificationPrefs;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppServicesPlugin.class);
        super.onCreate(savedInstanceState);
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.setBackgroundColor(0xFF0C0518);
            // Clear stale WebView HTTP cache once whenever the app updates to a new versionCode
            SharedPreferences appPrefs = getSharedPreferences("block_master_app_meta", MODE_PRIVATE);
            int lastVersionCode = appPrefs.getInt("last_version_code", -1);
            if (lastVersionCode != BuildConfig.VERSION_CODE) {
                webView.clearCache(true);
                appPrefs.edit().putInt("last_version_code", BuildConfig.VERSION_CODE).apply();
            }
            webView.setWebViewClient(new BridgeWebViewClient(getBridge()) {
                @Override
                public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        runOnUiThread(() -> {
                            if (!isFinishing() && !isDestroyed()) {
                                recreate();
                            }
                        });
                        return true;
                    }
                    return super.onRenderProcessGone(view, detail);
                }
            });
        }
        hideSystemUI();
        ConsentManager.getInstance(this).requestConsentInfo(this, null);
        handleNotificationIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleNotificationIntent(intent);
    }

    private void handleNotificationIntent(Intent intent) {
        if (intent == null) {
            return;
        }
        String deeplink = intent.getStringExtra(DailyReminderWorker.EXTRA_DEEPLINK);
        if (deeplink == null || deeplink.trim().isEmpty()) {
            deeplink = intent.getStringExtra("deeplink");
        }
        if (deeplink != null && !deeplink.trim().isEmpty()) {
            String trimmed = deeplink.trim();
            String channel = intent.getStringExtra(DailyReminderWorker.EXTRA_NOTIF_CHANNEL);
            if (channel == null || channel.trim().isEmpty()) {
                channel = NotificationChannels.CHANNEL_NEW_CONTENT;
            }
            NotificationPrefs prefs = NotificationPrefs.getInstance(this);
            prefs.recordNotificationOpened();
            prefs.setPendingDeeplink(trimmed);
            AnalyticsLogger.getInstance(this).logNotificationOpen(channel, trimmed);
            AppServicesPlugin.notifyDeepLinkIfActive(trimmed);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            hideSystemUI();
        }
    }

    private void hideSystemUI() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat controller = new WindowInsetsControllerCompat(getWindow(), getWindow().getDecorView());
        controller.hide(WindowInsetsCompat.Type.systemBars());
        controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }
}
