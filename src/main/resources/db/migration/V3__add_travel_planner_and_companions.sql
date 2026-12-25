CREATE TABLE travel_buddy_listings (
    id BIGSERIAL PRIMARY KEY,
    owner_email VARCHAR(254) NOT NULL UNIQUE,
    destination VARCHAR(180) NOT NULL,
    start_date DATE NOT NULL,
    duration_days INTEGER NOT NULL CHECK (duration_days BETWEEN 1 AND 30),
    group_size INTEGER NOT NULL CHECK (group_size BETWEEN 1 AND 20),
    budget_per_person_usd NUMERIC(10, 2),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_travel_buddy_listings_destination_date
    ON travel_buddy_listings (destination, start_date)
    WHERE active = TRUE;

CREATE TABLE travel_buddy_connections (
    id BIGSERIAL PRIMARY KEY,
    listing_id BIGINT NOT NULL REFERENCES travel_buddy_listings (id),
    requester_email VARCHAR(254) NOT NULL,
    recipient_email VARCHAR(254) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'REQUESTED'
        CHECK (status IN ('REQUESTED', 'ACCEPTED', 'DECLINED')),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    responded_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT uk_travel_buddy_connection_listing_requester
        UNIQUE (listing_id, requester_email)
);

CREATE INDEX idx_travel_buddy_connections_requester
    ON travel_buddy_connections (requester_email, created_at);

CREATE INDEX idx_travel_buddy_connections_recipient
    ON travel_buddy_connections (recipient_email, created_at);
