package com.example.safari.tracker;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

public interface SiteEventRepository extends JpaRepository<SiteEvent, Long> {
    long countByEventType(String eventType);

    @Modifying
    @Transactional
    @Query("delete from SiteEvent event where event.occurredAt < :cutoff")
    int deleteExpiredBefore(@Param("cutoff") Instant cutoff);
}
