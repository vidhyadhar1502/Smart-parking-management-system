package com.smartparking;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

/**
 * Main entry point for the Smart Parking Management System Spring Boot Backend.
 * Enables JPA Auditing for automatic management of createdAt and updatedAt timestamps.
 */
@SpringBootApplication
@EnableJpaAuditing
public class SmartParkingApplication {

    public static void main(String[] args) {
        SpringApplication.run(SmartParkingApplication.class, args);
    }
}
