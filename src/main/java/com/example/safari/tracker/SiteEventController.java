package com.example.safari.tracker;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Set;

@RestController
@RequestMapping("/api/events")
public class SiteEventController {
    private static final java.util.regex.Pattern BOT_USER_AGENT = java.util.regex.Pattern.compile(
            "(?i)(bot|crawler|spider|slurp|headlesschrome|lighthouse|pagespeed|inspectiontool|facebookexternalhit|bingpreview|preview)"
    );
    private static final Set<String> ALLOWED_TYPES = Set.of(
            "page_view", "click", "booking_completed", "vehicle_booking_completed",
            "enquiry_submitted", "review_submitted", "sign_in_completed", "payment_completed",
            "tour_view", "whatsapp_click", "booking_started", "booking_submitted",
            "vehicle_booking_submitted"
    );

    private final SiteEventRepository events;

    public SiteEventController(SiteEventRepository events) {
        this.events = events;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    public EventResponse record(
            @Valid @RequestBody EventRequest request,
            @RequestHeader(value = "User-Agent", required = false) String userAgent,
            @RequestHeader(value = "CF-IPCountry", required = false) String countryCode,
            @RequestHeader(value = "CF-IPCity", required = false) String city
    ) {
        if (!ALLOWED_TYPES.contains(request.eventType())) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Unsupported event type.");
        }
        MarketingAttribution attribution = request.attribution();
        if (attribution.sessionId() == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "A tracking session is required.");
        }
        if (!isLikelyBot(userAgent)) {
            events.save(new SiteEvent(
                    request.eventType(),
                    request.pagePath(),
                    attribution.sessionId(),
                    attribution.language(),
                    deviceCategory(userAgent),
                    normalizeCountryCode(countryCode),
                    normalizeCity(city),
                    request.target(),
                    attribution.source(),
                    attribution.medium(),
                    attribution.attributionMethod(),
                    attribution.referrerHost()
            ));
        }
        return new EventResponse(events.countByEventType("page_view"));
    }

    private static boolean isLikelyBot(String userAgent) {
        return userAgent != null && BOT_USER_AGENT.matcher(userAgent).find();
    }

    private static String deviceCategory(String userAgent) {
        if (userAgent == null || userAgent.isBlank()) return "unknown";
        if (userAgent.matches("(?i).*(iPad|Tablet|Kindle|Silk|Android(?!.*Mobile)).*")) return "tablet";
        if (userAgent.matches("(?i).*(iPhone|iPod|Android.*Mobile|Mobile).*")) return "mobile";
        return "desktop";
    }

    private static String normalizeCountryCode(String countryCode) {
        if (countryCode == null || !countryCode.matches("(?i)^[A-Z]{2}$") ||
                countryCode.equalsIgnoreCase("XX") ||
                countryCode.equalsIgnoreCase("A1") ||
                countryCode.equalsIgnoreCase("T1")) {
            return null;
        }
        return countryCode.toUpperCase();
    }

    private static String normalizeCity(String city) {
        if (city == null || city.isBlank()) return null;
        try {
            String decoded = URLDecoder.decode(city, StandardCharsets.UTF_8)
                    .replaceAll("[\\p{Cntrl}]", "")
                    .trim();
            return decoded.isEmpty() ? null : decoded.substring(0, Math.min(decoded.length(), 100));
        } catch (IllegalArgumentException exception) {
            return null;
        }
    }

    public record EventRequest(
            @NotBlank @Size(max = 64) String eventType,
            @NotBlank @Size(max = 2048) @Pattern(regexp = "^/[^?#]*$") String pagePath,
            @Size(max = 200) String target,
            @NotNull @jakarta.validation.Valid MarketingAttribution attribution
    ) {}

    public record EventResponse(long totalPageViews) {}
}
