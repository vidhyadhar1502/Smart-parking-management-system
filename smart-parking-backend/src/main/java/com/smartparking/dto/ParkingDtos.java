package com.smartparking.dto;

import com.smartparking.entity.*;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class ParkingDtos {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class VehicleDto {
        private Long id;

        @NotBlank(message = "Vehicle registration number is required")
        @Pattern(
            regexp = "^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$",
            message = "Invalid Indian vehicle registration format (e.g., KA01AB1234)"
        )
        private String vehicleNumber;

        @NotNull(message = "Vehicle type is required")
        private SlotType vehicleType;

        @NotBlank(message = "Vehicle model is required")
        private String vehicleModel;

        private Long userId;
        private LocalDateTime createdAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FeeEstimateRequest {
        @NotNull(message = "Vehicle type is required")
        private SlotType vehicleType;

        @NotNull(message = "Start time is required")
        private LocalDateTime startTime;

        @NotNull(message = "End time is required")
        private LocalDateTime endTime;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FeeEstimateResponse {
        private long hours;
        private BigDecimal amount;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateReservationRequest {
        @NotNull(message = "Parking slot ID is required")
        private Long parkingSlotId;

        @NotNull(message = "Vehicle ID is required")
        private Long vehicleId;

        @NotNull(message = "Start time is required")
        private LocalDateTime startTime;

        @NotNull(message = "End time is required")
        @Future(message = "Reservation end time must be in the future")
        private LocalDateTime endTime;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReservationResponseDto {
        private Long id;
        private String reservationCode;
        private Long userId;
        private String userName;
        private String userEmail;
        private Long vehicleId;
        private String vehicleNumber;
        private SlotType vehicleType;
        private String vehicleModel;
        private Long parkingSlotId;
        private String slotNumber;
        private SlotType slotType;
        private Long locationId;
        private String locationName;
        private String locationAddress;
        private LocalDateTime startTime;
        private LocalDateTime endTime;
        private ReservationStatus status;
        private BigDecimal estimatedAmount;
        private LocalDateTime createdAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PaymentRequestDto {
        @NotNull(message = "Reservation ID is required")
        private Long reservationId;

        @NotNull(message = "Payment method is required")
        private PaymentMethod paymentMethod;
    }
}
