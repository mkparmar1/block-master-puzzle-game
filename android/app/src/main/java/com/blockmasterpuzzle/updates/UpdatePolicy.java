package com.blockmasterpuzzle.updates;

/**
 * Pure version-gating evaluator for Remote Config update thresholds.
 */
public final class UpdatePolicy {

    public enum Mode {
        NONE("none"),
        RECOMMENDED("recommended"),
        REQUIRED("required");

        public final String value;

        Mode(String value) {
            this.value = value;
        }
    }

    private UpdatePolicy() {}

    public static Mode evaluate(
            long currentVersionCode,
            long minVersionCode,
            long recommendedVersionCode
    ) {
        if (minVersionCode > 0L && currentVersionCode < minVersionCode) {
            return Mode.REQUIRED;
        }
        if (recommendedVersionCode > 0L && currentVersionCode < recommendedVersionCode) {
            return Mode.RECOMMENDED;
        }
        return Mode.NONE;
    }
}
