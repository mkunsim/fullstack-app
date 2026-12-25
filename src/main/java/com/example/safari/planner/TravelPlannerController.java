package com.example.safari.planner;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/planner")
public class TravelPlannerController {
    private final TravelPlannerService planner;

    public TravelPlannerController(TravelPlannerService planner) {
        this.planner = planner;
    }

    public record PlannerRequest(
            @NotBlank @Size(max = 1200) String query,
            @Size(max = 180) String destination,
            LocalDate startDate,
            @Min(1) @Max(30) Integer durationDays,
            @Min(1) @Max(20) Integer groupSize,
            @DecimalMin("1.00") @DecimalMax("100000.00") BigDecimal budgetPerPersonUsd
    ) {}

    public record Recommendation(
            Long id,
            String name,
            String description,
            String destination,
            int durationDays,
            BigDecimal pricePerPerson,
            boolean onDemand,
            String imageUrl,
            LocalDate nextDeparture,
            int availableGuests,
            String explanation
    ) {}

    public record PlannerResponse(
            String summary,
            String travelTip,
            String interpretedDestination,
            BigDecimal interpretedBudgetPerPersonUsd,
            Integer interpretedDurationDays,
            Integer interpretedGroupSize,
            List<Recommendation> recommendations
    ) {}

    @PostMapping("/recommendations")
    @ResponseStatus(HttpStatus.OK)
    public PlannerResponse recommend(@Valid @RequestBody PlannerRequest request) {
        return planner.recommend(request);
    }
}
