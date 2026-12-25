package com.example.safari.planner;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.ToString;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "travel_buddy_listings")
@Getter
@ToString
@EqualsAndHashCode(of = "id")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TravelBuddyListing {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_email", nullable = false, unique = true, length = 254)
    private String ownerEmail;

    @Column(nullable = false, length = 180)
    private String destination;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "duration_days", nullable = false)
    private int durationDays;

    @Column(name = "group_size", nullable = false)
    private int groupSize;

    @Column(name = "budget_per_person_usd", precision = 10, scale = 2)
    private BigDecimal budgetPerPersonUsd;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public TravelBuddyListing(
            String ownerEmail,
            String destination,
            LocalDate startDate,
            int durationDays,
            int groupSize,
            BigDecimal budgetPerPersonUsd) {
        this.ownerEmail = ownerEmail;
        update(destination, startDate, durationDays, groupSize, budgetPerPersonUsd);
    }

    public void update(
            String destination,
            LocalDate startDate,
            int durationDays,
            int groupSize,
            BigDecimal budgetPerPersonUsd) {
        this.destination = destination;
        this.startDate = startDate;
        this.durationDays = durationDays;
        this.groupSize = groupSize;
        this.budgetPerPersonUsd = budgetPerPersonUsd;
        this.active = true;
        this.updatedAt = Instant.now();
    }

    public void deactivate() {
        this.active = false;
        this.updatedAt = Instant.now();
    }
}
