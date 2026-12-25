# Go-Live Checklist — Block Master Puzzle (`com.blockmasterpuzzle`)

Use this checklist before publishing `versionCode 7` (or higher) to Google Play Production.

---

## 1. Keystore & Upload Key Reset
1. Confirm Google Play Console approved the upload key reset using `C:\Users\parma\blockmaster-keys\upload_certificate.pem`.
2. Once approved, update gitignored `android/keystore.properties` to point to `C:/Users/parma/blockmaster-keys/upload-key-2026-12.jks` (alias `upload`, password from `C:\Users\parma\blockmaster-keys\upload-key-2026-12-password.txt`).
3. Verify `git status` shows **no** `.jks`, `keystore.properties`, `local.properties`, or `google-services.json` tracked.

---

## 2. Firebase Console (`block-master-puzzle-app`)
1. **Android App:** Ensure `com.blockmasterpuzzle` is registered with both your **Play App Signing SHA-1/SHA-256** and **Upload Key SHA-1/SHA-256**.
2. **Download config:** Place `google-services.json` at `android/app/google-services.json` before building the release AAB (the Gradle plugin + Crashlytics R8 mapping upload activate automatically when present).
3. **Remote Config:** Import or create all parameters from `docs/firebase/remoteconfig.template.json`.
4. **Firebase Integrations:**
   - **Project Settings → Integrations → Google Play:** Link `com.blockmasterpuzzle`.
   - **Project Settings → Integrations → AdMob:** Link your AdMob app once created.
5. **Firebase Hosting (Privacy Policy):**
   - Run `firebase login` once, then run `npm run hosting:publish` (or `.\scripts\publish-privacy-policy.ps1`).
   - Verify `https://block-master-puzzle-app.web.app/privacy-policy` loads cleanly.

### Remote Config Keys to Flip at Launch
| Key | In-App Default | Launch Value | Notes |
|---|---|---|---|
| `ads_enabled` | `false` | `true` | Master switch — flip `true` only after AdMob units + UMP consent are live |
| `ads_banner_enabled` | `false` | `true` | Home & Level Selection bottom banner |
| `ads_native_enabled` | `false` | `true` | Game Over card below score |
| `ads_interstitial_enabled` | `false` | `true` | Post-Game Over only (`300s` interval, `2/day` cap) |
| `ads_rewarded_enabled` | `false` | `true` | Continue, extra hint/move, Temple Arrows hint and extra life |
| `ads_app_open_enabled` | `false` | `false` | Keep `false` per launch preference |
| `ads_interstitial_min_interval_sec` | `300` | `300` | 5 minutes minimum between interstitials |
| `ads_interstitial_max_per_day` | `2` | `2` | Max 2 interstitials per day |
| `ads_native_every_n` | `10` | `10` | Native cadence on Game Over |
| `ads_grace_period_days` | `2` | `2` | No passive ads during first 2 days |
| `review_enabled` | `false` | `true` | Triggers only after `level_completed` + new high score |
| `review_min_days` | `3` | `3` | Days since install |
| `review_min_launches` | `5` | `5` | Launches before prompting |
| `review_min_actions` | `2` | `2` | Completed levels before prompting |
| `review_cooldown_days` | `60` | `60` | Days between prompts |
| `notif_daily_enabled` | `false` | `true` | Enables WorkManager daily puzzle reminders |
| `notif_daily_hour` | `19` | `19` | Default 7:00 PM local time |
| `notif_daily_skip_if_opened_today` | `true` | `true` | Skip if opened today (also skips if daily puzzle completed) |
| `notif_stop_after_ignored` | `5` | `5` | Auto-pause after 5 ignored notifications |
| `notif_max_per_day` | `1` | `1` | Max 1 reminder per day |
| `notif_daily_messages` | `[...]` | Keep / edit JSON | `{title, text, deeplink}` pointing to `"daily"` |
| `house_ads_enabled` | `false` | `true` | Promotes Dot Widgets when enabled |
| `house_ads_fallback_only` | `true` | `true` | Shows when AdMob has no ad, ads are off, or consent denied |
| `house_ads_apps` | `[Dot Widgets]` | Add `icon_url` | Paste Play Store icon URL for `com.dotwidgets.pro` when ready |
| `update_min_version_code` | `0` | `0` (or `4` later) | Force-update blocking threshold |
| `update_recommended_version_code` | `0` | `0` (or `4` later) | Soft-update prompt threshold |
| `analytics_enabled` | `true` | `true` | Kill switch (`false` to emergency-disable Analytics) |

---

## 3. AdMob Console
1. Create Android app **Block Master Puzzle** (`com.blockmasterpuzzle`) and link it to the Google Play listing once live.
2. Create 5 Ad Units: **Banner**, **Native Advanced**, **Interstitial**, **Rewarded**, and (optionally) **App Open**.
3. Paste the real App ID and Ad Unit IDs into gitignored `android/local.properties`:
   - `ADMOB_APP_ID`
   - `ADMOB_BANNER_UNIT_ID`
   - `ADMOB_NATIVE_UNIT_ID`
   - `ADMOB_INTERSTITIAL_UNIT_ID`
   - `ADMOB_REWARDED_UNIT_ID`
   - `ADMOB_APP_OPEN_UNIT_ID`
4. **Link AdMob ↔ Firebase:** In AdMob **App settings → Linked services**, enable Firebase Analytics so ad impression/click events flow to Firebase automatically.
5. **Privacy & messaging (UMP):** Publish your **GDPR / European regulations** (and US state regulations if applicable) consent message in AdMob so `UserMessagingPlatform` serves your real consent form.
6. **`app-ads.txt`:** Publish your AdMob `app-ads.txt` line at the root of your developer website (and optionally on Firebase Hosting if that domain is listed as your Play Store developer website).

---

## 4. Google Play Console — App Content & Data Safety
1. **Privacy Policy URL:** `https://block-master-puzzle-app.web.app/privacy-policy`
2. **Ads:** **Yes, my app contains ads.**
3. **Advertising ID (`com.google.android.gms.permission.AD_ID`):** **Yes** — select **Advertising or marketing** and **Analytics**.
4. **Data Safety Form (match every bundled SDK):**
   - **SDKs in release APK/AAB:** Firebase Analytics, Firebase Crashlytics, Firebase Remote Config, Firebase Cloud Messaging, Google Mobile Ads (AdMob), Google UMP Consent SDK, Google Play In-App Review, Google Play In-App Updates, Android WorkManager.
   - **Data types collected / shared:**
     - **Device or other IDs** (Advertising ID, Firebase/App-instance ID, FCM token): Collected & Shared (with Google AdMob/Firebase) for **Advertising or marketing**, **Analytics**, **App functionality**.
     - **App interactions** (gameplay events `level_completed`, `game_over`, `high_score`, screen views, ad interactions): Collected for **Analytics** and **Advertising or marketing**.
     - **Crash logs & Diagnostics** (Crashlytics stack traces): Collected for **Analytics** / stability.
     - **Approximate location** (IP-derived coarse region by AdMob/Analytics): Collected for **Analytics** and **Advertising or marketing**.
   - **Encryption & deletion:** Data is encrypted in transit (HTTPS/TLS). No personal user accounts are created.

---

## 5. Final Release Build Verification
1. Build web & sync Capacitor: `npm run mobile:sync`
2. Build release AAB: `cd android && ./gradlew bundleRelease`
3. Install & test the signed release build (via Play Internal Testing) on a **real Android phone**:
   - Verify UMP consent behavior and **Privacy options** in Settings.
   - Verify no **Debug Tools** section appears in Settings.
   - Verify **Settings** shows `Block Master v1.2.0 (7)`, **Privacy policy**, **Send feedback**, **Rate app**, **More apps**, and **Daily reminders**.
   - Verify R8 mapping uploaded cleanly in Firebase Crashlytics (`android/app/build/outputs/mapping/release/mapping.txt`).
