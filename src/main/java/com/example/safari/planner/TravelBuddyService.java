package com.example.safari.planner;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

@Service
public class TravelBuddyService {
    private static final long MAX_START_DATE_GAP_DAYS = 7;

    private final TravelBuddyListingRepository listings;
    private final TravelBuddyConnectionRepository connections;

    public TravelBuddyService(
            TravelBuddyListingRepository listings,
            TravelBuddyConnectionRepository connections) {
        this.listings = listings;
        this.connections = connections;
    }

    public record ListingInput(
            String destination,
            LocalDate startDate,
            int durationDays,
            int groupSize,
            BigDecimal budgetPerPersonUsd) {}

    public record ListingView(
            Long id,
            String destination,
            LocalDate startDate,
            int durationDays,
            int groupSize,
            BigDecimal budgetPerPersonUsd) {}

    public record MatchView(
            Long id,
            String destination,
            LocalDate startDate,
            int durationDays,
            int groupSize,
            BigDecimal budgetPerPersonUsd) {}

    public record ConnectionView(
            Long id,
            String destination,
            LocalDate startDate,
            int durationDays,
            int groupSize,
            BigDecimal budgetPerPersonUsd,
            String status,
            boolean incoming,
            String contactEmail) {}

    public record Overview(
            ListingView listing,
            List<MatchView> matches,
            List<ConnectionView> connections) {}

    @Transactional
    public ListingView saveListing(String ownerEmail, ListingInput input) {
        String normalizedEmail = normalizeEmail(ownerEmail);
        TravelBuddyListing listing = listings.findByOwnerEmail(normalizedEmail)
                .orElseGet(() -> new TravelBuddyListing(
                        normalizedEmail,
                        input.destination().trim(),
                        input.startDate(),
                        input.durationDays(),
                        input.groupSize(),
                        input.budgetPerPersonUsd()));
        listing.update(
                input.destination().trim(),
                input.startDate(),
                input.durationDays(),
                input.groupSize(),
                input.budgetPerPersonUsd());
        return view(listings.save(listing));
    }

    @Transactional
    public void removeListing(String ownerEmail) {
        listings.findByOwnerEmailAndActiveTrue(normalizeEmail(ownerEmail))
                .ifPresent(listing -> {
                    listing.deactivate();
                    listings.save(listing);
                });
    }

    @SuppressWarnings("null")
@Transactional
    public ConnectionView requestConnection(String requesterEmail, Long listingId) {
        String normalizedRequester = normalizeEmail(requesterEmail);
        TravelBuddyListing ownListing = listings.findByOwnerEmailAndActiveTrue(normalizedRequester)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT, "Create an active trip listing before contacting a traveller."));
        TravelBuddyListing target = listings.findById(listingId)
                .filter(TravelBuddyListing::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Traveller listing not found."));
        if (target.getOwnerEmail().equals(normalizedRequester)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot request to join your own trip.");
        }
        if (!compatible(ownListing, target)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This traveller's trip is no longer a match.");
        }
        if (connections.existsByListingIdAndRequesterEmail(target.getId(), normalizedRequester)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already contacted this traveller.");
        }

        TravelBuddyConnection connection = connections.save(new TravelBuddyConnection(
                target.getId(), normalizedRequester, target.getOwnerEmail()));
        return connectionView(connection, target, normalizedRequester);
    }

    @Transactional(readOnly = true)
    public List<ConnectionView> connections(String ownerEmail) {
        String normalizedEmail = normalizeEmail(ownerEmail);
        return connections.findByRequesterEmailOrRecipientEmailOrderByCreatedAtDesc(
                        normalizedEmail, normalizedEmail).stream()
                .map(connection -> {
                    String otherTravellerEmail = connection.getRequesterEmail().equals(normalizedEmail)
                            ? connection.getRecipientEmail()
                            : connection.getRequesterEmail();
                    TravelBuddyListing listing = listings.findByOwnerEmail(otherTravellerEmail)
                            .orElseThrow(() -> new ResponseStatusException(
                                    HttpStatus.INTERNAL_SERVER_ERROR, "Traveller listing not found."));
                    return connectionView(connection, listing, normalizedEmail);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public Overview overview(String ownerEmail) {
        String normalizedEmail = normalizeEmail(ownerEmail);
        TravelBuddyListing ownListing = listings.findByOwnerEmailAndActiveTrue(normalizedEmail).orElse(null);
        if (ownListing == null) {
            return new Overview(null, List.of(), connections(normalizedEmail));
        }
        List<MatchView> matches = listings
                .findByActiveTrueAndOwnerEmailNotOrderByStartDateAsc(normalizedEmail).stream()
                .filter(candidate -> compatible(ownListing, candidate))
                .filter(candidate -> !connections.existsByListingIdAndRequesterEmail(
                        candidate.getId(), normalizedEmail))
                .limit(25)
                .map(TravelBuddyService::matchView)
                .toList();
        return new Overview(view(ownListing), matches, connections(normalizedEmail));
    }

    @Transactional
    public ConnectionView respond(String recipientEmail, Long connectionId, boolean accepted) {
        String normalizedRecipient = normalizeEmail(recipientEmail);
        TravelBuddyConnection connection = connections.findByIdAndRecipientEmail(connectionId, normalizedRecipient)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Connection request not found."));
        if (connection.getStatus() != TravelBuddyConnection.Status.REQUESTED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This connection request has already been answered.");
        }
        connection.respond(accepted);
        TravelBuddyConnection saved = connections.save(connection);
        TravelBuddyListing listing = listings.findByOwnerEmail(saved.getRequesterEmail())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Traveller listing not found."));
        return connectionView(saved, listing, normalizedRecipient);
    }

    private static boolean compatible(TravelBuddyListing first, TravelBuddyListing second) {
        return first.getDestination().equalsIgnoreCase(second.getDestination())
                && Math.abs(ChronoUnit.DAYS.between(first.getStartDate(), second.getStartDate()))
                    <= MAX_START_DATE_GAP_DAYS;
    }

    private static ListingView view(TravelBuddyListing listing) {
        return new ListingView(
                listing.getId(),
                listing.getDestination(),
                listing.getStartDate(),
                listing.getDurationDays(),
                listing.getGroupSize(),
                listing.getBudgetPerPersonUsd());
    }

    private static MatchView matchView(TravelBuddyListing listing) {
        return new MatchView(
                listing.getId(),
                listing.getDestination(),
                listing.getStartDate(),
                listing.getDurationDays(),
                listing.getGroupSize(),
                listing.getBudgetPerPersonUsd());
    }

    private static ConnectionView connectionView(
            TravelBuddyConnection connection,
            TravelBuddyListing listing,
            String currentEmail) {
        boolean incoming = connection.getRecipientEmail().equals(currentEmail);
        boolean accepted = connection.getStatus() == TravelBuddyConnection.Status.ACCEPTED;
        String contactEmail = null;
        if (accepted) {
            contactEmail = incoming ? connection.getRequesterEmail() : connection.getRecipientEmail();
        }
        return new ConnectionView(
                connection.getId(),
                listing.getDestination(),
                listing.getStartDate(),
                listing.getDurationDays(),
                listing.getGroupSize(),
                listing.getBudgetPerPersonUsd(),
                connection.getStatus().name(),
                incoming,
                contactEmail);
    }

    private static String normalizeEmail(String email) {
        return Objects.requireNonNull(email).trim().toLowerCase(Locale.ROOT);
    }
}
