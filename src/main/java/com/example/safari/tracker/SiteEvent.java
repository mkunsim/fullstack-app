package com.example.safari.tracker;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "site_events", indexes = {
        @Index(name = "idx_site_events_session", columnList = "session_id"),
        @Index(name = "idx_site_events_type_time", columnList = "event_type, occurred_at")
})
public class SiteEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_type", nullable = false, length = 64)
    private String eventType;

    @Column(name = "occurred_at", nullable = false)
    private Instant occurredAt;

    @Column(name = "page_path", nullable = false, length = 2048)
    private String pagePath;

    @Column(name = "session_id", nullable = false, length = 36)
    private String sessionId;

    @Column(length = 200)
    private String source;

    @Column(length = 200)
    private String medium;

    @Column(name = "attribution_method", length = 32)
    private String attributionMethod;

    @Column(name = "referrer_host", length = 255)
    private String referrerHost;

    @Column(name = "language", length = 35)
    private String language;

    @Column(name = "device_category", length = 16)
    private String deviceCategory;

    @Column(name = "country_code", length = 2)
    private String countryCode;

    @Column(name = "city", length = 100)
    private String city;

    @Column(name = "target", length = 200)
    private String target;

    protected SiteEvent() {}

    public SiteEvent(
            String eventType,
            String pagePath,
            String sessionId,
            String language,
            String deviceCategory,
            String countryCode,
            String city,
            String target,
            String source,
            String medium,
            String attributionMethod,
            String referrerHost
    ) {
        this.eventType = eventType;
        this.pagePath = pagePath;
        this.sessionId = sessionId;
        this.language = language;
        this.deviceCategory = deviceCategory;
        this.countryCode = countryCode;
        this.city = city;
        this.target = target;
        this.source = source;
        this.medium = medium;
        this.attributionMethod = attributionMethod;
        this.referrerHost = referrerHost;
        this.occurredAt = Instant.now();
    }

    public String getLanguage() {
        return language;
    }

    public String getDeviceCategory() {
        return deviceCategory;
    }

    public String getCountryCode() {
        return countryCode;
    }

    public String getCity() {
        return city;
    }

    public String getSource() {
        return source;
    }

    public String getMedium() {
        return medium;
    }

    public String getAttributionMethod() {
        return attributionMethod;
    }

    public String getReferrerHost() {
        return referrerHost;
    }
}
