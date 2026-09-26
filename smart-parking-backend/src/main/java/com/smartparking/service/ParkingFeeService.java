package com.smartparking.service;

import com.smartparking.dto.ParkingDtos.FeeEstimateResponse;
import com.smartparking.entity.ParkingRate;
import com.smartparking.entity.SlotType;
import com.smartparking.repository.ParkingRateRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;

/**
 * Dynamic Parking Fee Calculation Service (Section 9).
 * Formula:
 * - First billable hour = firstHourRate (CAR: ₹30, BIKE: ₹15, EV: ₹25, DISABLED: ₹10)
 * - Each additional hour = hourlyRate (CAR: ₹20, BIKE: ₹10, EV: ₹15, DISABLED: ₹10)
 * Example: 3 hours for CAR = 30 + 20 + 20 = ₹70.00
 */
@Service
@RequiredArgsConstructor
public class ParkingFeeService {

    private final ParkingRateRepository parkingRateRepository;

    public FeeEstimateResponse calculateFee(SlotType vehicleType, LocalDateTime startTime, LocalDateTime endTime) {
        if (endTime.isBefore(startTime) || endTime.isEqual(startTime)) {
            throw new IllegalArgumentException("End time must be strictly after start time");
        }

        long totalMinutes = Math.max(1, Duration.between(startTime, endTime).toMinutes());
        long billableHours = Math.max(1, (long) Math.ceil(totalMinutes / 60.0));

        ParkingRate rate = parkingRateRepository.findByVehicleType(vehicleType)
                .orElseGet(() -> ParkingRate.builder()
                        .firstHourRate(BigDecimal.valueOf(30.00))
                        .hourlyRate(BigDecimal.valueOf(20.00))
                        .dailyRate(BigDecimal.valueOf(350.00))
                        .build());

        long additionalHours = Math.max(0, billableHours - 1);
        BigDecimal totalAmount = rate.getFirstHourRate()
                .add(rate.getHourlyRate().multiply(BigDecimal.valueOf(additionalHours)));

        return FeeEstimateResponse.builder()
                .hours(billableHours)
                .amount(totalAmount)
                .build();
    }
}
