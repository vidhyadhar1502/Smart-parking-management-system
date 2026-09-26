package com.smartparking.service;

import com.smartparking.dto.ParkingDtos.FeeEstimateResponse;
import com.smartparking.entity.ParkingRate;
import com.smartparking.entity.SlotType;
import com.smartparking.repository.ParkingRateRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

/**
 * Phase 10 JUnit 5 + Mockito Unit Tests for Dynamic Parking Fee Calculation (Section 9).
 */
@ExtendWith(MockitoExtension.class)
class ParkingFeeServiceTest {

    @Mock
    private ParkingRateRepository parkingRateRepository;

    @InjectMocks
    private ParkingFeeService parkingFeeService;

    @Test
    @DisplayName("Should calculate ₹70.00 for a 3-hour CAR reservation (₹30 first hr + 2 * ₹20)")
    void shouldCalculateThreeHourCarFeeCorrectly() {
        ParkingRate carRate = ParkingRate.builder()
                .vehicleType(SlotType.CAR)
                .firstHourRate(BigDecimal.valueOf(30.00))
                .hourlyRate(BigDecimal.valueOf(20.00))
                .dailyRate(BigDecimal.valueOf(350.00))
                .build();

        when(parkingRateRepository.findByVehicleType(SlotType.CAR)).thenReturn(Optional.of(carRate));

        LocalDateTime start = LocalDateTime.of(2026, 10, 1, 10, 0);
        LocalDateTime end = LocalDateTime.of(2026, 10, 1, 13, 0);

        FeeEstimateResponse result = parkingFeeService.calculateFee(SlotType.CAR, start, end);

        assertEquals(3L, result.getHours());
        assertEquals(BigDecimal.valueOf(70.00), result.getAmount());
    }

    @Test
    @DisplayName("Should calculate ₹35.00 for a 3-hour BIKE reservation (₹15 first hr + 2 * ₹10)")
    void shouldCalculateThreeHourBikeFeeCorrectly() {
        ParkingRate bikeRate = ParkingRate.builder()
                .vehicleType(SlotType.BIKE)
                .firstHourRate(BigDecimal.valueOf(15.00))
                .hourlyRate(BigDecimal.valueOf(10.00))
                .dailyRate(BigDecimal.valueOf(150.00))
                .build();

        when(parkingRateRepository.findByVehicleType(SlotType.BIKE)).thenReturn(Optional.of(bikeRate));

        LocalDateTime start = LocalDateTime.of(2026, 10, 1, 9, 0);
        LocalDateTime end = LocalDateTime.of(2026, 10, 1, 12, 0);

        FeeEstimateResponse result = parkingFeeService.calculateFee(SlotType.BIKE, start, end);

        assertEquals(3L, result.getHours());
        assertEquals(BigDecimal.valueOf(35.00), result.getAmount());
    }

    @Test
    @DisplayName("Should reject end time earlier than or equal to start time")
    void shouldRejectInvalidTimeRange() {
        LocalDateTime start = LocalDateTime.of(2026, 10, 1, 14, 0);
        LocalDateTime end = LocalDateTime.of(2026, 10, 1, 12, 0);

        assertThrows(IllegalArgumentException.class,
                () -> parkingFeeService.calculateFee(SlotType.CAR, start, end));
    }
}
