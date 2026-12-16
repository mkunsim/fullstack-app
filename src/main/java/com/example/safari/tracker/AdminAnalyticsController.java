package com.example.safari.tracker;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/admin/analytics")
public class AdminAnalyticsController {
    private static final int BOOKING_ABANDONMENT_MINUTES = 30;
    private final JdbcTemplate jdbc;

    public AdminAnalyticsController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    public AnalyticsDashboard dashboard(@RequestParam(defaultValue = "30") int days) {
        if (days < 1 || days > 365) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Analytics range must be between 1 and 365 days."
            );
        }

        Instant now = Instant.now();
        Timestamp since = Timestamp.from(now.minusSeconds(days * 24L * 60 * 60));
        Timestamp abandonedBefore = Timestamp.from(now.minusSeconds(BOOKING_ABANDONMENT_MINUTES * 60L));
        String normalizedSource = "LOWER(NULLIF(source, ''))";
        String normalizedMedium = "LOWER(NULLIF(medium, ''))";

        return new AnalyticsDashboard(
                days,
                countVisitors(since, "1 = 1"),
                countVisitors(since, normalizedSource + " = 'facebook'"),
                countVisitors(since, normalizedSource + " = 'google' AND " + normalizedMedium + " = 'organic'"),
                countInteractionVisitors(since, "whatsapp_click"),
                countAbandonedVisitors(since, abandonedBefore),
                countAbandonedSessions(since, abandonedBefore),
                trafficBySource(since),
                tourViews(since),
                bookingsByAttribution(since),
                now,
                BOOKING_ABANDONMENT_MINUTES
        );
    }

    private long countVisitors(Timestamp since, String condition) {
        Long count = jdbc.queryForObject(
                "SELECT COUNT(DISTINCT session_id) FROM site_events " +
                        "WHERE event_type = 'page_view' AND occurred_at >= ? " +
                        "AND session_id IS NOT NULL AND (" + condition + ")",
                Long.class,
                since
        );
        return count == null ? 0 : count;
    }

    private long countInteractionVisitors(Timestamp since, String eventType) {
        Long count = jdbc.queryForObject(
            "SELECT COUNT(DISTINCT session_id) FROM site_events " +
                    "WHERE (event_type = ? OR (event_type = 'click' AND LOWER(target) LIKE '%whatsapp%')) " +
                    "AND occurred_at >= ? AND session_id IS NOT NULL",
            Long.class,
            eventType,
            since
        );
        return count == null ? 0 : count;
    }

    private long countAbandonedVisitors(Timestamp since, Timestamp abandonedBefore) {
        Long count = jdbc.queryForObject(
                "SELECT COUNT(DISTINCT started.session_id) FROM site_events started " +
                        "WHERE started.event_type = 'booking_started' " +
                        "AND started.occurred_at >= ? AND started.occurred_at <= ? " +
                        "AND NOT EXISTS (SELECT 1 FROM bookings b " +
                        "WHERE b.analytics_session_id = started.session_id " +
                        "AND b.created_at >= started.occurred_at) " +
                        "AND NOT EXISTS (SELECT 1 FROM car_bookings cb " +
                        "WHERE cb.analytics_session_id = started.session_id " +
                        "AND cb.created_at >= started.occurred_at)",
                Long.class,
                since,
                abandonedBefore
        );
        return count == null ? 0 : count;
    }

    private long countAbandonedSessions(Timestamp since, Timestamp abandonedBefore) {
        Long count = jdbc.queryForObject(
                "SELECT COUNT(DISTINCT started.session_id) FROM site_events started " +
                        "WHERE started.event_type = 'booking_started' " +
                        "AND started.occurred_at >= ? AND started.occurred_at <= ? " +
                        "AND NOT EXISTS (SELECT 1 FROM bookings b " +
                        "WHERE b.analytics_session_id = started.session_id " +
                        "AND b.created_at >= started.occurred_at) " +
                        "AND NOT EXISTS (SELECT 1 FROM car_bookings cb " +
                        "WHERE cb.analytics_session_id = started.session_id " +
                        "AND cb.created_at >= started.occurred_at)",
                Long.class,
                since,
                abandonedBefore
        );
        return count == null ? 0 : count;
    }

    private List<TrafficMetric> trafficBySource(Timestamp since) {
        return jdbc.query(
                "SELECT source, medium, COUNT(DISTINCT session_id) AS visitors, " +
                        "COUNT(*) AS page_views FROM (" +
                        "SELECT COALESCE(NULLIF(source, ''), 'unattributed') AS source, " +
                        "COALESCE(NULLIF(medium, ''), '(not set)') AS medium, " +
                        "session_id FROM site_events WHERE event_type = 'page_view' AND occurred_at >= ?" +
                        ") traffic GROUP BY source, medium ORDER BY visitors DESC, page_views DESC",
                (rs, rowNum) -> new TrafficMetric(
                        rs.getString("source"),
                        rs.getString("medium"),
                        rs.getLong("visitors"),
                        rs.getLong("page_views")
                ),
                since
        );
    }

    private List<TourViewMetric> tourViews(Timestamp since) {
        return jdbc.query(
                "SELECT COALESCE(NULLIF(target, ''), page_path) AS tour, " +
                        "COUNT(DISTINCT session_id) AS visitors, COUNT(*) AS views " +
                        "FROM site_events WHERE (event_type = 'tour_view' OR " +
                        "(event_type = 'page_view' AND page_path LIKE '/safari-tours/%')) " +
                        "AND occurred_at >= ? " +
                        "GROUP BY tour ORDER BY views DESC",
                (rs, rowNum) -> new TourViewMetric(
                        rs.getString("tour"),
                        rs.getLong("visitors"),
                        rs.getLong("views")
                ),
                since
        );
    }

    private List<BookingAttributionMetric> bookingsByAttribution(Timestamp since) {
        return jdbc.query(
                "SELECT source, medium, SUM(bookings) AS bookings, " +
                        "SUM(paid_revenue) AS paid_revenue FROM (" +
                        "SELECT COALESCE(NULLIF(marketing_source, ''), 'unattributed') AS source, " +
                        "COALESCE(NULLIF(marketing_medium, ''), '(not set)') AS medium, " +
                        "COUNT(*) AS bookings, " +
                        "SUM(CASE WHEN payment_status = 'PAID' THEN total_amount ELSE 0 END) AS paid_revenue " +
                        "FROM bookings WHERE created_at >= ? GROUP BY marketing_source, marketing_medium " +
                        "UNION ALL " +
                        "SELECT COALESCE(NULLIF(marketing_source, ''), 'unattributed') AS source, " +
                        "COALESCE(NULLIF(marketing_medium, ''), '(not set)') AS medium, " +
                        "COUNT(*) AS bookings, " +
                        "SUM(CASE WHEN payment_status = 'PAID' THEN total_amount ELSE 0 END) AS paid_revenue " +
                        "FROM car_bookings WHERE created_at >= ? GROUP BY marketing_source, marketing_medium" +
                        ") attributed GROUP BY source, medium ORDER BY bookings DESC",
                (rs, rowNum) -> new BookingAttributionMetric(
                        rs.getString("source"),
                        rs.getString("medium"),
                        rs.getLong("bookings"),
                        rs.getBigDecimal("paid_revenue")
                ),
                since,
                since
        );
    }

    public record AnalyticsDashboard(
            int rangeDays,
            long visitors,
            long facebookVisitors,
            long googleOrganicVisitors,
            long whatsappVisitors,
            long abandonedBookingVisitors,
            long abandonedBookingSessions,
            List<TrafficMetric> trafficBySource,
            List<TourViewMetric> tourViews,
            List<BookingAttributionMetric> bookingsByAttribution,
            Instant generatedAt,
            int abandonmentWindowMinutes
    ) {}

    public record TrafficMetric(
            String source,
            String medium,
            long visitors,
            long pageViews
    ) {}

    public record TourViewMetric(String tour, long visitors, long views) {}

    public record BookingAttributionMetric(
            String source,
            String medium,
            long bookings,
            BigDecimal paidRevenueUsd
    ) {}
}
