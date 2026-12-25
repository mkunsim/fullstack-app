package com.example.safari.planner;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class TravelBuddyServiceTest {

    @SuppressWarnings("null")
@Test
    void sharesContactEmailOnlyAfterTheListingOwnerAccepts() {
        TravelBuddyListingRepository listings = mock(TravelBuddyListingRepository.class);
        TravelBuddyConnectionRepository connections = mock(TravelBuddyConnectionRepository.class);
        TravelBuddyService service = new TravelBuddyService(listings, connections);
        TravelBuddyListing requesterListing = new TravelBuddyListing(
                "traveller@example.com", "Tanzania", LocalDate.now().plusDays(21), 4, 1, new BigDecimal("800"));
        TravelBuddyConnection connection = new TravelBuddyConnection(
                11L, "traveller@example.com", "owner@example.com");
        ReflectionTestUtils.setField(connection, "id", 7L);

        when(connections.findByRequesterEmailOrRecipientEmailOrderByCreatedAtDesc(
                "owner@example.com", "owner@example.com")).thenReturn(List.of(connection));
        when(listings.findByOwnerEmail("traveller@example.com")).thenReturn(Optional.of(requesterListing));
        when(connections.findByIdAndRecipientEmail(7L, "owner@example.com")).thenReturn(Optional.of(connection));
        when(connections.save(any(TravelBuddyConnection.class))).thenAnswer(invocation -> invocation.getArgument(0));

        TravelBuddyService.ConnectionView pending = service.connections("owner@example.com").get(0);
        assertNull(pending.contactEmail());

        TravelBuddyService.ConnectionView accepted = service.respond("owner@example.com", 7L, true);

        assertEquals("traveller@example.com", accepted.contactEmail());
        assertEquals("ACCEPTED", accepted.status());
        assertEquals(1, accepted.groupSize());
    }
}
