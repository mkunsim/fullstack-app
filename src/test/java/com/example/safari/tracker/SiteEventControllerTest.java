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
    void recordsPageViewForHumanUserAgent() {
        when(events.countByEventType("page_view")).thenReturn(12L);

        SiteEventController.EventResponse response = new SiteEventController(events).record(
                new SiteEventController.EventRequest(
                        "page_view",
                        "/safari-tours",
                        "11111111-1111-4111-8111-111111111111",
                        "22222222-2222-4222-8222-222222222222",
                        "facebook",
                        "social",
                        "summer",
                        "en-GB",
                        null
                ),
                "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
                "KE",
                "Nairobi%20County"
        );

        assertEquals(12, response.totalPageViews());
        ArgumentCaptor<SiteEvent> savedEvent = ArgumentCaptor.forClass(SiteEvent.class);
        verify(events).save(savedEvent.capture());
        assertEquals("22222222-2222-4222-8222-222222222222", savedEvent.getValue().getVisitorId());
        assertEquals("facebook", savedEvent.getValue().getUtmSource());
        assertEquals("social", savedEvent.getValue().getUtmMedium());
        assertEquals("summer", savedEvent.getValue().getUtmCampaign());
        assertEquals("en-GB", savedEvent.getValue().getLanguage());
        assertEquals("mobile", savedEvent.getValue().getDeviceCategory());
        assertEquals("KE", savedEvent.getValue().getCountryCode());
        assertEquals("Nairobi County", savedEvent.getValue().getCity());
    }

    @Test
    void acceptsAllConfiguredEventTypes() {
        for (String eventType : java.util.List.of(
                "page_view", "click", "booking_completed", "vehicle_booking_completed",
                "enquiry_submitted", "review_submitted", "sign_in_completed", "payment_completed"
        )) {
            new SiteEventController(events).record(
                    new SiteEventController.EventRequest(
                            eventType,
                            "/safari-tours",
                            "11111111-1111-4111-8111-111111111111",
                            null,
                            null,
                            null,
                            null,
                            null,
                            null
                    ),
                    "Mozilla/5.0",
                    null,
                    null
            );
        }

        verify(events, org.mockito.Mockito.times(8))
                .save(org.mockito.ArgumentMatchers.any(SiteEvent.class));
    }

    @Test
    void ignoresKnownBotUserAgents() {
        when(events.countByEventType("page_view")).thenReturn(12L);

        SiteEventController.EventResponse response = new SiteEventController(events).record(
                new SiteEventController.EventRequest(
                        "page_view",
                        "/safari-tours",
                        "11111111-1111-4111-8111-111111111111",
                        null,
                        null,
                        null,
                        null,
                        null,
                        null
                ),
                "Googlebot/2.1",
                null,
                null
        );

        assertEquals(12, response.totalPageViews());
        verify(events, never()).save(org.mockito.ArgumentMatchers.any(SiteEvent.class));
    }

    @Test
    void rejectsUnsupportedEventTypes() {
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> new SiteEventController(events).record(
                        new SiteEventController.EventRequest(
                                "unknown_event",
                                "/safari-tours",
                                "11111111-1111-4111-8111-111111111111",
                                null,
                                null,
                                null,
                                null,
                                null,
                                null
                        ),
                        "Mozilla/5.0",
                        null,
                        null
                )
        );

        assertEquals(HttpStatus.BAD_REQUEST.value(), exception.getStatusCode().value());
        verify(events, never()).save(org.mockito.ArgumentMatchers.any(SiteEvent.class));
    }
}
