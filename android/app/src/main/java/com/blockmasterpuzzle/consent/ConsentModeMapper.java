package com.blockmasterpuzzle.consent;

import com.google.android.ump.ConsentInformation;

/**
 * Pure helper mapping UMP status and IAB TCF v2 purpose strings into Consent Mode v2 signals.
 */
public final class ConsentModeMapper {

    public static final class ConsentSignals {
        public final boolean adStorageGranted;
        public final boolean adUserDataGranted;
        public final boolean adPersonalizationGranted;
        public final boolean analyticsStorageGranted;

        public ConsentSignals(
                boolean adStorageGranted,
                boolean adUserDataGranted,
                boolean adPersonalizationGranted,
                boolean analyticsStorageGranted
        ) {
            this.adStorageGranted = adStorageGranted;
            this.adUserDataGranted = adUserDataGranted;
            this.adPersonalizationGranted = adPersonalizationGranted;
            this.analyticsStorageGranted = analyticsStorageGranted;
        }
    }

    private ConsentModeMapper() {}

    /**
     * Resolves Consent Mode v2 flags from UMP consent state and IAB TCF v2 SharedPreferences values.
     */
    public static ConsentSignals resolve(
            int consentStatus,
            boolean canRequestAds,
            int gdprApplies,
            String purposeConsents
    ) {
        if (!canRequestAds) {
            return new ConsentSignals(false, false, false, false);
        }

        // Outside EEA/UK or other regulated regions where consent is not required.
        if (consentStatus == ConsentInformation.ConsentStatus.NOT_REQUIRED && gdprApplies != 1) {
            return new ConsentSignals(true, true, true, true);
        }

        if (purposeConsents != null && !purposeConsents.isEmpty()) {
            boolean p1 = isPurposeGranted(purposeConsents, 1); // Store/access info on device
            boolean p3 = isPurposeGranted(purposeConsents, 3); // Personalized ads profile
            boolean p4 = isPurposeGranted(purposeConsents, 4); // Select personalized ads
            boolean p7 = isPurposeGranted(purposeConsents, 7); // Measure ad performance
            boolean p9 = isPurposeGranted(purposeConsents, 9); // Audience insights / analytics
            boolean p10 = isPurposeGranted(purposeConsents, 10); // Develop & improve products

            boolean adStorage = p1;
            boolean adUserData = p1 && (p3 || p4 || p7);
            boolean adPersonalization = p3 && p4;
            boolean analyticsStorage = p9 || p10;

            return new ConsentSignals(adStorage, adUserData, adPersonalization, analyticsStorage);
        }

        // If UMP obtained consent without a TCF purpose string (e.g. non-TCF region), allow based on canRequestAds.
        boolean obtained = consentStatus == ConsentInformation.ConsentStatus.OBTAINED;
        return new ConsentSignals(obtained, obtained, obtained, obtained);
    }

    private static boolean isPurposeGranted(String purposeConsents, int purposeNumber) {
        int index = purposeNumber - 1;
        return index >= 0
                && index < purposeConsents.length()
                && purposeConsents.charAt(index) == '1';
    }
}
