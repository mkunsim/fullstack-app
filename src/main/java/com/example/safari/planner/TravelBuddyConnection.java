package com.example.safari.planner;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.ToString;

import java.time.Instant;

@Entity
@Table(
        name = "travel_buddy_connections",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_travel_buddy_connection_listing_requester",
                columnNames = {"listing_id", "requester_email"}
        )
)
@Getter
@ToString
@EqualsAndHashCode(of = "id")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TravelBuddyConnection {
    public enum Status {
        REQUESTED,
        ACCEPTED,
        DECLINED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "listing_id", nullable = false)
    private Long listingId;

    @Column(name = "requester_email", nullable = false, length = 254)
    private String requesterEmail;

    @Column(name = "recipient_email", nullable = false, length = 254)
    private String recipientEmail;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status = Status.REQUESTED;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "responded_at")
    private Instant respondedAt;

    public TravelBuddyConnection(Long listingId, String requesterEmail, String recipientEmail) {
        this.listingId = listingId;
        this.requesterEmail = requesterEmail;
        this.recipientEmail = recipientEmail;
    }

    public void respond(boolean accepted) {
        this.status = accepted ? Status.ACCEPTED : Status.DECLINED;
        this.respondedAt = Instant.now();
    }
}
