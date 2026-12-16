DO $$
BEGIN
    IF to_regclass('site_events') IS NOT NULL THEN
        ALTER TABLE site_events
            DROP COLUMN IF EXISTS utm_source,
            DROP COLUMN IF EXISTS utm_medium,
            DROP COLUMN IF EXISTS utm_campaign,
            DROP COLUMN IF EXISTS campaign;
    END IF;

    IF to_regclass('bookings') IS NOT NULL THEN
        ALTER TABLE bookings DROP COLUMN IF EXISTS marketing_campaign;
    END IF;

    IF to_regclass('car_bookings') IS NOT NULL THEN
        ALTER TABLE car_bookings DROP COLUMN IF EXISTS marketing_campaign;
    END IF;
END
$$;
