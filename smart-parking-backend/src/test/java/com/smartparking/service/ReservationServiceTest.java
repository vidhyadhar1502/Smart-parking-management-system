package com.smartparking.service;

import com.smartparking.dto.ParkingDtos.CreateReservationRequest;
import com.smartparking.entity.*;
import com.smartparking.exception.BadRequestException;
import com.smartparking.exception.ConflictException;
import com.smartparking.mapper.EntityMapper;
import com.smartparking.repository.*;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

/**
 * Phase 10 JUnit 5 + Mockito Unit Tests for Reservation Business Rules (Section 17).
 */
@ExtendWith(MockitoExtension.class)
class ReservationServiceTest {

    @Mock
    private ReservationRepository reservationRepository;
    @Mock
    private ParkingSlotRepository parkingSlotRepository;
    @Mock
    private VehicleRepository vehicleRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ParkingSessionRepository parkingSessionRepository;
    @Mock
    private ParkingFeeService parkingFeeService;
    @Mock
    private EntityMapper entityMapper;

    @InjectMocks
    private ReservationService reservationService;

    @Test
    @DisplayName("Rule 1 & 5: Should throw ConflictException when slot status is MAINTENANCE or OCCUPIED")
    void shouldPreventBookingMaintenanceSlot() {
        ParkingSlot maintenanceSlot = ParkingSlot.builder()
                .id(5L)
                .slotNumber("A05")
                .slotType(SlotType.CAR)
                .status(SlotStatus.MAINTENANCE)
                .build();

        when(parkingSlotRepository.findById(5L)).thenReturn(Optional.of(maintenanceSlot));

        CreateReservationRequest req = CreateReservationRequest.builder()
                .parkingSlotId(5L)
                .vehicleId(1L)
                .startTime(LocalDateTime.now().plusHours(1))
                .endTime(LocalDateTime.now().plusHours(3))
                .build();

        assertThrows(ConflictException.class, () -> reservationService.createReservation(2L, req));
    }

    @Test
    @DisplayName("Rule 4: Should prevent user from cancelling another user's reservation")
    void shouldPreventUnauthorizedUserCancellation() {
        User owner = User.builder().id(2L).name("Arjun Sharma").build();
        Reservation res = Reservation.builder()
                .id(100L)
                .user(owner)
                .status(ReservationStatus.CONFIRMED)
                .build();

        when(reservationRepository.findById(100L)).thenReturn(Optional.of(res));

        assertThrows(BadRequestException.class,
                () -> reservationService.cancelReservation(99L, false, 100L));
    }
}
