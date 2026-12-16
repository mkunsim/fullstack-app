package com.example.safari.tracker;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class AdminAnalyticsControllerTest {
    private JdbcTemplate jdbc;
    private AdminAnalyticsController controller;

    @BeforeEach
    void setUp() {
        DriverManagerDataSource dataSource = new DriverManagerDataSource(
                "jdbc:h2:mem:analytics_test;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
                "sa",
                ""
        );
        jdbc = new JdbcTemplate(dataSource);
        jdbc.execute("DROP ALL OBJECTS");
        jdbc.execute("""
                CREATE TABLE site_events (
                    event_type VARCHAR(64), occurred_at TIMESTAMP,
                    session_id VARCHAR(36), source VARCHAR(200), medium VARCHAR(200),
                    target VARCHAR(200), page_path VARCHAR(2048)
                )
                """);
        jdbc.execute("""
                CREATE TABLE bookings (
                    created_at TIMESTAMP, analytics_session_id VARCHAR(36),
                    marketing_source VARCHAR(200), marketing_medium VARCHAR(200),
                    payment_status VARCHAR(20), total_amount DECIMAL(12, 2)
                )
                """);
        jdbc.execute("""
                CREATE TABLE car_bookings (
                    created_at TIMESTAMP, analytics_session_id VARCHAR(36),
                    marketing_source VARCHAR(200), marketing_medium VARCHAR(200),
                    payment_status VARCHAR(20), total_amount DECIMAL(12, 2)
                )
                """);
        controller = new AdminAnalyticsController(jdbc);
    }

    @Test
    void dashboardAggregatesVisitorsSourcesFunnelAndPaidBookings() {
        Timestamp recent = Timestamp.from(Instant.now().minusSeconds(3600));
        jdbc.update("""
                INSERT INTO site_events
                (event_type, occurred_at, session_id, source, medium, target, page_path)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, "page_view", recent, "session-facebook",
                "facebook", "social", null, "/");
        jdbc.update("""
                INSERT INTO site_events
                (event_type, occurred_at, session_id, source, medium, target, page_path)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, "whatsapp_click", recent, "session-facebook",
                "facebook", "social", "WhatsApp", "/");
        jdbc.update("""
                INSERT INTO site_events
                (event_type, occurred_at, session_id, source, medium, target, page_path)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, "tour_view", recent, "session-google",
                "google", "organic", "Serengeti Migration", "/safari-tours/1");
        jdbc.update("""
                INSERT INTO site_events
                (event_type, occurred_at, session_id, source, medium, target, page_path)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, "page_view", recent, "session-google",
                "google", "organic", null, "/");
        jdbc.update("""
                INSERT INTO site_events
                (event_type, occurred_at, session_id, source, medium, page_path)
                VALUES (?, ?, ?, ?, ?, ?)
                """, "page_view", recent, "session-legacy",
                "facebook", "social", "/");
        jdbc.update("""
                INSERT INTO site_events
                (event_type, occurred_at, session_id, source, medium, target, page_path)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, "booking_started", recent, "session-abandoned",
                "facebook", "social", "Serengeti Migration", "/safari-tours/1");
        jdbc.update("""
                INSERT INTO bookings
                (created_at, analytics_session_id, marketing_source, marketing_medium,
                 payment_status, total_amount)
                VALUES (?, ?, ?, ?, ?, ?)
                """, recent, "session-facebook", "facebook", "social",
                "PAID", new BigDecimal("250.00"));
        jdbc.update("""
                INSERT INTO car_bookings
                (created_at, analytics_session_id, marketing_source, marketing_medium,
                 payment_status, total_amount)
                VALUES (?, ?, ?, ?, ?, ?)
                """, recent, "session-google", "google", "organic",
                "UNPAID", new BigDecimal("500.00"));

        AdminAnalyticsController.AnalyticsDashboard result = controller.dashboard(30);

        assertEquals(3, result.visitors());
        assertEquals(2, result.facebookVisitors());
        assertEquals(1, result.googleOrganicVisitors());
        assertEquals(1, result.whatsappVisitors());
        assertEquals(1, result.abandonedBookingVisitors());
        assertEquals(1, result.abandonedBookingSessions());
        assertEquals("Serengeti Migration", result.tourViews().get(0).tour());
        assertEquals(2, result.trafficBySource().stream()
                .filter(row -> row.source().equals("facebook") && row.medium().equals("social"))
                .findFirst().orElseThrow().visitors());
        assertEquals(2, result.bookingsByAttribution().size());
        assertEquals(new BigDecimal("250.00"), result.bookingsByAttribution().stream()
                .filter(row -> row.source().equals("facebook"))
                .findFirst().orElseThrow().paidRevenueUsd());
    }

    @Test
    void dashboardRejectsOutOfRangeDateWindows() {
        assertThrows(ResponseStatusException.class, () -> controller.dashboard(0));
        assertThrows(ResponseStatusException.class, () -> controller.dashboard(366));
    }
}
