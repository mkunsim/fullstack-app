package com.example.safari.tracker;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SiteEventControllerTest {
    @Mock
    private SiteEventRepository events;

    @Test
    @SuppressWarnings("null")
    void recordsPageViewForHumanUserAgent() {
        when(events.countByEventType("page_view")).thenReturn(12L);

        SiteEventController.EventResponse response = new SiteEventController(events).record(
                new SiteEventController.EventRequest(
                        "page_view",
                        "/safari-tours",
                        null,
                        new MarketingAttribution(
                                "22222222-2222-4222-8222-222222222222",
                                "facebook",
                                "social",
                                "utm",
                                null,
                                "en-GB"
                        )
                ),
                "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
                "KE",
                "Nairobi%20County"
        );

        assertEquals(12, response.totalPageViews());
        ArgumentCaptor<SiteEvent> savedEvent = ArgumentCaptor.forClass(SiteEvent.class);
        verify(events).save(savedEvent.capture());
        assertEquals("facebook", savedEvent.getValue().getSource());
        assertEquals("social", savedEvent.getValue().getMedium());
        assertEquals("en-GB", savedEvent.getValue().getLanguage());
        assertEquals("mobile", savedEvent.getValue().getDeviceCategory());
        assertEquals("KE", savedEvent.getValue().getCountryCode());
        assertEquals("Nairobi County", savedEvent.getValue().getCity());
    }

    @Test
    @SuppressWarnings("null")
    void acceptsAllConfiguredEventTypes() {
        for (String eventType : java.util.List.of(
                "page_view", "click", "booking_completed", "vehicle_booking_completed",
                "enquiry_submitted", "review_submitted", "sign_in_completed", "payment_completed",
                "tour_view", "whatsapp_click", "booking_started", "booking_submitted",
                "vehicle_booking_submitted"
        )) {
            new SiteEventController(events).record(
                    eventRequest(eventType, "/safari-tours"),
                    "Mozilla/5.0",
                    null,
                    null
            );
        }

        verify(events, org.mockito.Mockito.times(13))
                .save(org.mockito.ArgumentMatchers.any(SiteEvent.class));
    }

    @Test
    @SuppressWarnings("null")
    void ignoresKnownBotUserAgents() {
        when(events.countByEventType("page_view")).thenReturn(12L);

        SiteEventController.EventResponse response = new SiteEventController(events).record(
                eventRequest("page_view", "/safari-tours"),
                "Googlebot/2.1",
                null,
                null
        );

        assertEquals(12, response.totalPageViews());
        verify(events, never()).save(org.mockito.ArgumentMatchers.any(SiteEvent.class));
    }

    @Test
    @SuppressWarnings("null")
    void persistsCanonicalAttributionWithoutRawUtmFields() {
        SiteEventController.EventRequest request = new SiteEventController.EventRequest(
                "page_view",
                "/",
                null,
                new MarketingAttribution(
                        "22222222-2222-4222-8222-222222222222",
                        "facebook",
                        "social",
                        "click_id",
                        "l.facebook.com",
                        "en-GB"
                )
        );

        new SiteEventController(events).record(request, "Mozilla/5.0", null, null);

        ArgumentCaptor<SiteEvent> savedEvent = ArgumentCaptor.forClass(SiteEvent.class);
        verify(events).save(savedEvent.capture());
        assertEquals("facebook", savedEvent.getValue().getSource());
        assertEquals("social", savedEvent.getValue().getMedium());
        assertEquals("click_id", savedEvent.getValue().getAttributionMethod());
        assertEquals("l.facebook.com", savedEvent.getValue().getReferrerHost());
    }

    @Test
    @SuppressWarnings("null")
    void rejectsUnsupportedEventTypes() {
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> new SiteEventController(events).record(
                        eventRequest("unknown_event", "/safari-tours"),
                        "Mozilla/5.0",
                        null,
                        null
                )
        );

        assertEquals(HttpStatus.BAD_REQUEST.value(), exception.getStatusCode().value());
        verify(events, never()).save(org.mockito.ArgumentMatchers.any(SiteEvent.class));
    }

    private static SiteEventController.EventRequest eventRequest(String eventType, String pagePath) {
        return new SiteEventController.EventRequest(
                eventType,
                pagePath,
                null,
                new MarketingAttribution(
                        "22222222-2222-4222-8222-222222222222",
                        null,
                        null,
                        "direct",
                        null,
                        null
                )
        );
    }
}
