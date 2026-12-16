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
        @Index(name = "idx_site_events_visitor", columnList = "visitor_id"),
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

    @Column(name = "visitor_id", length = 36)
    private String visitorId;

    @Column(name = "utm_source", length = 200)
    private String utmSource;

    @Column(name = "utm_medium", length = 200)
    private String utmMedium;

    @Column(name = "utm_campaign", length = 200)
    private String utmCampaign;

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
            String visitorId,
            String utmSource,
            String utmMedium,
            String utmCampaign,
            String language,
            String deviceCategory,
            String countryCode,
            String city,
            String target
    ) {
        this.eventType = eventType;
        this.pagePath = pagePath;
        this.sessionId = sessionId;
        this.visitorId = visitorId;
        this.utmSource = utmSource;
        this.utmMedium = utmMedium;
        this.utmCampaign = utmCampaign;
        this.language = language;
        this.deviceCategory = deviceCategory;
        this.countryCode = countryCode;
        this.city = city;
        this.target = target;
        this.occurredAt = Instant.now();
    }

    public String getVisitorId() {
        return visitorId;
    }

    public String getUtmSource() {
        return utmSource;
    }

    public String getUtmMedium() {
        return utmMedium;
    }

    public String getUtmCampaign() {
        return utmCampaign;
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
}
