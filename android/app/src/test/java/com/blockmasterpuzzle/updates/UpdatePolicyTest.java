package com.blockmasterpuzzle.updates;

import static org.junit.Assert.*;

import org.junit.Test;

/**
 * Unit tests for UpdatePolicy version threshold evaluation.
 */
public class UpdatePolicyTest {

    @Test
    public void evaluatesNoneRecommendedAndRequiredThresholds() {
        assertEquals(UpdatePolicy.Mode.NONE, UpdatePolicy.evaluate(3, 0, 0));
        assertEquals(UpdatePolicy.Mode.NONE, UpdatePolicy.evaluate(3, 3, 3));
        assertEquals(UpdatePolicy.Mode.RECOMMENDED, UpdatePolicy.evaluate(3, 2, 4));
        assertEquals(UpdatePolicy.Mode.REQUIRED, UpdatePolicy.evaluate(3, 4, 5));
        assertEquals(UpdatePolicy.Mode.REQUIRED, UpdatePolicy.evaluate(3, 4, 0));
    }
}
