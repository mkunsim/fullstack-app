package com.example.safari.tracker;

import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;

class SiteEventRetentionSchedulerTest {
    @Test
    void retentionCutoffUsesFourteenCalendarMonths() {
        Instant now = Instant.parse("2025-03-31T12:00:00Z");

        assertEquals(
                Instant.parse("2024-01-31T12:00:00Z"),
                SiteEventRetentionScheduler.retentionCutoff(now)
        );
    }
}
