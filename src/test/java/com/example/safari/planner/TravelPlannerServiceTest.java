package com.example.safari.planner;

import com.example.safari.tour.Departure;
import com.example.safari.tour.Tour;
import com.example.safari.tour.TourRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class TravelPlannerServiceTest {

    @Test
    void ranksOnlyToursThatFitDestinationBudgetAndPartyAvailability() {
        TourRepository tours = mock(TourRepository.class);
        TravelPlannerService planner = new TravelPlannerService(
                tours, RestClient.builder(), new ObjectMapper(), "http://localhost:11434", "test-model");
        LocalDate preferredDate = LocalDate.now().plusDays(14);

        Tour affordable = tour(
                1L, "Serengeti safari", "Tanzania", new BigDecimal("800.00"),
                List.of(departure(preferredDate, 5, 0)));
        Tour tooExpensive = tour(
                2L, "Luxury safari", "Tanzania", new BigDecimal("1800.00"),
                List.of(departure(preferredDate, 5, 0)));
        Tour tooSmall = tour(
                3L, "Small group safari", "Tanzania", new BigDecimal("700.00"),
                List.of(departure(preferredDate, 2, 0)));
        Tour otherCountry = tour(
                4L, "Kenya safari", "Kenya", new BigDecimal("700.00"),
                List.of(departure(preferredDate, 5, 0)));

        List<TravelPlannerService.ScoredTour> ranked = planner.rank(
                List.of(affordable, tooExpensive, tooSmall, otherCountry),
                "Tanzania",
                new BigDecimal("1000.00"),
                preferredDate,
                5,
                4,
                "wildlife");

        assertEquals(List.of(1L), ranked.stream().map(item -> item.tour().getId()).toList());
    }

    @SuppressWarnings("null")
@Test
    void interpretsStructuredRequestsLocallyWithoutCallingTheModel() {
        TourRepository tours = mock(TourRepository.class);
        LocalDate preferredDate = LocalDate.now().plusDays(14);
        Tour kenyaTour = tour(
                1L, "Kenya wildlife safari", "Kenya", new BigDecimal("1000.00"),
                List.of(departure(preferredDate, 4, 0)));
        when(tours.findByActiveTrueOrderByIdAsc()).thenReturn(List.of(kenyaTour));

        TravelPlannerService planner = new TravelPlannerService(
                tours, RestClient.builder(), new ObjectMapper(), "http://localhost:11434", "test-model");
        TravelPlannerController.PlannerResponse response = planner.recommend(
                new TravelPlannerController.PlannerRequest(
                        "A five-day wildlife safari with a $1,500 budget",
                        "Kenya",
                        preferredDate,
                        null,
                        2,
                        null));

        assertEquals("Kenya", response.interpretedDestination());
        assertEquals(5, response.interpretedDurationDays());
        assertEquals(2, response.interpretedGroupSize());
        assertEquals(0, response.interpretedBudgetPerPersonUsd().compareTo(new BigDecimal("1500")));
        assertEquals(List.of(1L), response.recommendations().stream()
                .map(TravelPlannerController.Recommendation::id)
                .toList());
    }

    @SuppressWarnings("null")
@Test
    void interpretsRecognizedFreeformPreferencesLocallyWithoutCallingTheModel() {
        TourRepository tours = mock(TourRepository.class);
        LocalDate preferredDate = LocalDate.now().plusDays(14);
        Tour kenyaTour = tour(
                1L, "Kenya wildlife safari", "Kenya", new BigDecimal("1000.00"),
                List.of(departure(preferredDate, 4, 0)));
        when(tours.findByActiveTrueOrderByIdAsc()).thenReturn(List.of(kenyaTour));

        TravelPlannerService planner = new TravelPlannerService(
                tours, RestClient.builder(), new ObjectMapper(), "http://localhost:11434", "test-model");
        TravelPlannerController.PlannerResponse response = planner.recommend(
                new TravelPlannerController.PlannerRequest(
                        "A five-day wildlife safari in Kenya for two, around $1,500 per person",
                        null,
                        null,
                        null,
                        null,
                        null));

        assertEquals("Kenya", response.interpretedDestination());
        assertEquals(5, response.interpretedDurationDays());
        assertEquals(2, response.interpretedGroupSize());
        assertEquals(0, response.interpretedBudgetPerPersonUsd().compareTo(new BigDecimal("1500")));
        assertEquals(List.of(1L), response.recommendations().stream()
                .map(TravelPlannerController.Recommendation::id)
                .toList());
    }

    private static Tour tour(Long id, String name, String destination, BigDecimal price, List<Departure> departures) {
        return Tour.builder()
                .id(id)
                .name(name)
                .description("Wildlife and landscape experience")
                .destination(destination)
                .durationDays(5)
                .pricePerPerson(price)
                .imageUrl("https://example.com/safari.jpg")
                .active(true)
                .departures(departures)
                .build();
    }

    private static Departure departure(LocalDate date, int capacity, int reservedGuests) {
        return Departure.builder()
                .startDate(date)
                .capacity(capacity)
                .reservedGuests(reservedGuests)
                .active(true)
                .build();
    }
}
