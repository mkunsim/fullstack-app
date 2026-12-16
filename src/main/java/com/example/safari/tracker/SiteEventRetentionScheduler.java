package com.example.safari.tracker;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;

@Component
public class SiteEventRetentionScheduler {
    private final SiteEventRepository events;

    public SiteEventRetentionScheduler(SiteEventRepository events) {
        this.events = events;
    }

    @Scheduled(cron = "0 0 3 * * *", zone = "UTC")
    public void deleteExpiredEvents() {
        events.deleteExpiredBefore(retentionCutoff(Instant.now()));
    }

    static Instant retentionCutoff(Instant now) {
        return ZonedDateTime.ofInstant(now, ZoneOffset.UTC).minusMonths(14).toInstant();
    }
}
