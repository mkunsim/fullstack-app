package com.example.safari.planner;

import com.example.safari.security.PasswordlessAuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/companions")
public class TravelBuddyController {
    private final TravelBuddyService companions;
    private final PasswordlessAuthService auth;

    public TravelBuddyController(TravelBuddyService companions, PasswordlessAuthService auth) {
        this.companions = companions;
        this.auth = auth;
    }

    public record ListingRequest(
            @NotBlank @Size(max = 180) String destination,
            @NotNull @FutureOrPresent LocalDate startDate,
            @Min(1) @Max(30) int durationDays,
            @Min(1) @Max(20) int groupSize,
            @DecimalMin("1.00") @DecimalMax("100000.00") BigDecimal budgetPerPersonUsd) {}

    public record ResponseRequest(@NotNull Boolean accepted) {}

    @GetMapping("/overview")
    public TravelBuddyService.Overview overview(HttpServletRequest request) {
        return companions.overview(auth.customerEmailFromRequest(request));
    }

    @PostMapping("/listing")
    @ResponseStatus(HttpStatus.CREATED)
    public TravelBuddyService.ListingView saveListing(
            @Valid @RequestBody ListingRequest request,
            HttpServletRequest servletRequest) {
        return companions.saveListing(
                auth.customerEmailFromRequest(servletRequest),
                new TravelBuddyService.ListingInput(
                        request.destination(),
                        request.startDate(),
                        request.durationDays(),
                        request.groupSize(),
                        request.budgetPerPersonUsd()));
    }

    @DeleteMapping("/listing")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeListing(HttpServletRequest request) {
        companions.removeListing(auth.customerEmailFromRequest(request));
    }

    @PostMapping("/matches/{listingId}/request")
    @ResponseStatus(HttpStatus.CREATED)
    public TravelBuddyService.ConnectionView requestConnection(
            @PathVariable Long listingId,
            HttpServletRequest request) {
        return companions.requestConnection(auth.customerEmailFromRequest(request), listingId);
    }

    @GetMapping("/connections")
    public List<TravelBuddyService.ConnectionView> connections(HttpServletRequest request) {
        return companions.connections(auth.customerEmailFromRequest(request));
    }

    @PostMapping("/connections/{connectionId}/response")
    public TravelBuddyService.ConnectionView respond(
            @PathVariable Long connectionId,
            @Valid @RequestBody ResponseRequest response,
            HttpServletRequest request) {
        return companions.respond(
                auth.customerEmailFromRequest(request),
                connectionId,
                response.accepted());
    }
}
