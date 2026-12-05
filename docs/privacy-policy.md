# Privacy Policy — Block Master Puzzle

**Effective Date:** December 5, 2026  
**Developer Contact:** mkparmar.131@gmail.com  
**Application Package:** `com.blockmasterpuzzle`  

This Privacy Policy explains how **Block Master Puzzle** ("the App") handles information when you use our mobile application on Android or on the web.

---

## 1. Information We Do Not Collect
We do **not** collect, read, or upload:
- Typed personal messages, contacts, precise GPS location, or camera/photo library contents
- User accounts, names, or passwords (game progress is stored locally on your device)

---

## 2. Third-Party SDKs & Data Collected
To operate, improve stability, deliver optional notifications, and show ads (when enabled), the App integrates the following Google/Android SDKs:

| SDK | Purpose | Data Processed |
|---|---|---|
| **Google Mobile Ads (AdMob)** | Display banner, native, interstitial, and rewarded ads | Advertising ID (`AD_ID`), IP-derived coarse region, ad impressions/clicks, basic device/app diagnostics |
| **Google User Messaging Platform (UMP)** | Obtain and manage GDPR/privacy consent before requesting ads or analytics | Consent choices & IAB TCF strings stored locally on device |
| **Firebase Analytics** | Understand aggregate gameplay & feature usage (`level_completed`, `game_over`, `high_score`, screen views, notification/house-ad events) | App-instance ID, coarse usage & product events (never personal content). Disabled in debug builds and controlled by Consent Mode v2 (`analytics_storage`, `ad_user_data`, `ad_personalization`, `ad_storage`) |
| **Firebase Crashlytics** | Detect and diagnose app crashes and stability issues | Crash stack traces, device model, OS version, installation UUID (disabled in debug builds) |
| **Firebase Remote Config** | Remotely configure feature toggles and thresholds | App version, platform, and fetch metadata |
| **Firebase Cloud Messaging (FCM)** | Deliver optional announcements (`all`, `new_content` topics) | FCM registration token & topic subscriptions |
| **Android WorkManager** | Schedule local daily puzzle reminders at your chosen time | Local schedule preferences only (stays on device) |
| **Google Play In-App Review & Updates** | Prompt for Play Store ratings and notify about app updates | Handled directly by Google Play Services on device |

---

## 3. Advertising ID & Consent Choices
- Where required by law (such as the EEA/UK), the App asks for your consent at launch via **Google UMP** before requesting ads or enabling analytics storage.
- Consent choices are applied using **Google Consent Mode v2** (`ad_storage`, `ad_user_data`, `ad_personalization`, and `analytics_storage`).
- You can update or withdraw your consent anytime via **Settings → Privacy options** (visible when consent applies in your region), or reset/limit your **Advertising ID** in Android System Settings (**Settings → Google → Ads**).

---

## 4. Notifications
- On Android 13+, notifications require your explicit `POST_NOTIFICATIONS` permission.
- You can turn **Daily reminders** on/off or change the reminder time anytime inside **Settings → Notifications**, or disable notifications in Android System Settings.

---

## 5. House Ads (Cross-Promotion)
- The App may promote our own companion apps (such as **Dot Widgets**) via Google Play Store links with basic campaign attribution parameters (`utm_source=com.blockmasterpuzzle&utm_medium=house_ad`).

---

## 6. Children's Privacy
Block Master Puzzle is a general-audience puzzle game and does not knowingly collect personal information from children under 13 (or the applicable age in your jurisdiction).

---

## 7. Changes & Contact
We may update this policy when SDKs or features change. Questions or privacy requests can be sent to **mkparmar.131@gmail.com**.
