package com.example.safari.tracker;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/admin/site-events")
public class AdminSiteEventController {
    private final JdbcTemplate jdbc;

    public AdminSiteEventController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    public List<SiteEventRow> recentEvents(@RequestParam(defaultValue = "50") int limit) {
        if (limit < 1 || limit > 200) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Event limit must be between 1 and 200.");
        }

        return jdbc.query(
                "SELECT event_type, occurred_at, page_path, session_id, source, medium, " +
                        "device_category, country_code, city, target " +
                        "FROM site_events ORDER BY occurred_at DESC, id DESC LIMIT ?",
                (rs, rowNum) -> new SiteEventRow(
                        rs.getString("event_type"),
                        rs.getTimestamp("occurred_at").toInstant(),
                        rs.getString("page_path"),
                        rs.getString("session_id"),
                        rs.getString("source"),
                        rs.getString("medium"),
                        rs.getString("device_category"),
                        rs.getString("country_code"),
                        rs.getString("city"),
                        rs.getString("target")
                ),
                limit
        );
    }

    public record SiteEventRow(
            String eventType,
            Instant occurredAt,
            String pagePath,
            String sessionId,
            String source,
            String medium,
            String deviceCategory,
            String countryCode,
            String city,
            String target
    ) {}
}
