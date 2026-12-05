package com.blockmasterpuzzle.consent;

import static org.junit.Assert.*;

import com.google.android.ump.ConsentInformation;

import org.junit.Test;

/**
 * Unit tests for UMP -> Consent Mode v2 signal mapping.
 */
public class ConsentModeMapperTest {

    @Test
    public void grantsAllWhenConsentNotRequiredOutsideGdpr() {
        ConsentModeMapper.ConsentSignals signals = ConsentModeMapper.resolve(
                ConsentInformation.ConsentStatus.NOT_REQUIRED,
                true,
                0,
                ""
        );

        assertTrue(signals.adStorageGranted);
        assertTrue(signals.adUserDataGranted);
        assertTrue(signals.adPersonalizationGranted);
        assertTrue(signals.analyticsStorageGranted);
    }

    @Test
    public void deniesAllWhenCannotRequestAds() {
        ConsentModeMapper.ConsentSignals signals = ConsentModeMapper.resolve(
                ConsentInformation.ConsentStatus.REQUIRED,
                false,
                1,
                "1111111111"
        );

        assertFalse(signals.adStorageGranted);
        assertFalse(signals.adUserDataGranted);
        assertFalse(signals.adPersonalizationGranted);
        assertFalse(signals.analyticsStorageGranted);
    }

    @Test
    public void mapsTcfPurposeConsentsAccurately() {
        // Purpose 1 only (no personalization or analytics purposes)
        ConsentModeMapper.ConsentSignals basicOnly = ConsentModeMapper.resolve(
                ConsentInformation.ConsentStatus.OBTAINED,
                true,
                1,
                "1000000000"
        );
        assertTrue(basicOnly.adStorageGranted);
        assertFalse(basicOnly.adUserDataGranted);
        assertFalse(basicOnly.adPersonalizationGranted);
        assertFalse(basicOnly.analyticsStorageGranted);

        // Full TCF grant across purposes 1..10
        ConsentModeMapper.ConsentSignals full = ConsentModeMapper.resolve(
                ConsentInformation.ConsentStatus.OBTAINED,
                true,
                1,
                "1111111111"
        );
        assertTrue(full.adStorageGranted);
        assertTrue(full.adUserDataGranted);
        assertTrue(full.adPersonalizationGranted);
        assertTrue(full.analyticsStorageGranted);

        // All TCF purposes rejected
        ConsentModeMapper.ConsentSignals denied = ConsentModeMapper.resolve(
                ConsentInformation.ConsentStatus.OBTAINED,
                true,
                1,
                "0000000000"
        );
        assertFalse(denied.adStorageGranted);
        assertFalse(denied.adUserDataGranted);
        assertFalse(denied.adPersonalizationGranted);
        assertFalse(denied.analyticsStorageGranted);
    }
}
