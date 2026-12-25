package com.example.safari.config;

import com.example.safari.operator.Operator;
import com.example.safari.operator.OperatorRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.boot.CommandLineRunner;

@Configuration
public class OperatorSeedData {

    private static final Logger log = LoggerFactory.getLogger(OperatorSeedData.class);

    @Value("${app.tour-operator.email:mmukunga@gmail.com}")
    private String operatorEmail;

    @Value("${app.tour-operator.name:Simon M. Mwanza}")
    private String operatorName;

    @Bean
    CommandLineRunner seedOperator(OperatorRepository operators) {
        return args -> {
            if (operators.existsByEmail(operatorEmail)) {
                log.info("Tour operator {} already seeded; skipping.", operatorEmail);
                return;
            }

            Operator operator = Operator.builder()
                    .name(operatorName)
                    .title("Tour Operator")
                    .address("Mwanza, Tanzania")
                    .phone("+254 722 373 721")
                    .email(operatorEmail)
                    .website("https://msitupath.com")
                    .motto("Explore East Africa’s wild places with a team you can trust.")
                    .build();

            operators.save(operator);
            log.info("Seeded tour operator: {} <{}>", operator.getName(), operator.getEmail());
        };
    }
}