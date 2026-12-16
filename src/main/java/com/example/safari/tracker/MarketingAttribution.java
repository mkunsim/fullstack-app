package com.example.safari.tracker;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record MarketingAttribution(
        @Pattern(regexp = "^[0-9a-fA-F-]{36}$") String sessionId,
        @Size(max = 200) String source,
        @Size(max = 200) String medium,
        @Size(max = 32) String attributionMethod,
        @Size(max = 255) String referrerHost,
        @Size(max = 35) String language
) {}
