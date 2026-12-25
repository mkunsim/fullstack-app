package com.example.safari.planner;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TravelBuddyListingRepository extends JpaRepository<TravelBuddyListing, Long> {
    Optional<TravelBuddyListing> findByOwnerEmail(String ownerEmail);

    Optional<TravelBuddyListing> findByOwnerEmailAndActiveTrue(String ownerEmail);

    List<TravelBuddyListing> findByActiveTrueAndOwnerEmailNotOrderByStartDateAsc(String ownerEmail);
}
