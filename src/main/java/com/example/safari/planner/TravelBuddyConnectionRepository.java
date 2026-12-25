package com.example.safari.planner;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TravelBuddyConnectionRepository extends JpaRepository<TravelBuddyConnection, Long> {
    boolean existsByListingIdAndRequesterEmail(Long listingId, String requesterEmail);

    Optional<TravelBuddyConnection> findByIdAndRecipientEmail(Long id, String recipientEmail);

    List<TravelBuddyConnection> findByRequesterEmailOrRecipientEmailOrderByCreatedAtDesc(
            String requesterEmail,
            String recipientEmail);
}
