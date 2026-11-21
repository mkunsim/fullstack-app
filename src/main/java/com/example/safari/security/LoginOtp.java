package com.example.safari.security;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "login_otps")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class LoginOtp {

    @Id
    @Column(length = 254)
    private String email;

    @Column(name = "code_hash", nullable = false, length = 64)
    private String codeHash;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "last_sent_at", nullable = false)
    private Instant lastSentAt;

    @Column(nullable = false)
    private int attempts;

    // Nullable while existing rows are upgraded; the service initializes these
    // values on the next successful send.
    @Column(name = "send_hour_started_at")
    private Instant sendHourStartedAt;

    @Column(name = "send_hour_count")
    private Integer sendHourCount;

    @Column(name = "send_day_started_at")
    private Instant sendDayStartedAt;

    @Column(name = "send_day_count")
    private Integer sendDayCount;

    public LoginOtp(String email) {
        this.email = email;
    }

    public void issue(String codeHash, Instant expiresAt, Instant sentAt) {
        this.codeHash = codeHash;
        this.expiresAt = expiresAt;
        this.lastSentAt = sentAt;
        this.attempts = 0;
    }

    public void recordFailedAttempt() {
        attempts++;
    }

    public void consume(Instant now, int maxAttempts) {
        // Keep the row so its send quotas survive successful verification and
        // expired or exhausted codes. The replaced hash cannot match a 6-digit OTP.
        this.codeHash = "!consumed!";
        this.expiresAt = now;
        this.attempts = maxAttempts;
    }
}
