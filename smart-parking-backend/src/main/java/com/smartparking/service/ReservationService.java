package com.smartparking.service;

import com.smartparking.dto.ParkingDtos.CreateReservationRequest;
import com.smartparking.dto.ParkingDtos.FeeEstimateResponse;
import com.smartparking.dto.ParkingDtos.ReservationResponseDto;
import com.smartparking.entity.*;
import com.smartparking.exception.BadRequestException;
import com.smartparking.exception.ConflictException;
import com.smartparking.exception.ResourceNotFoundException;
import com.smartparking.mapper.EntityMapper;
import com.smartparking.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Core Parking Reservation, Gate Check-In, and Gate Check-Out Service (Sections 8, 10 & 17).
 * Enforces all 12 mandatory business rules inside @Transactional boundaries.
 */
@Service
@RequiredArgsConstructor
public class ReservationService {

    private final ReservationRepository reservationRepository;
    private final ParkingSlotRepository parkingSlotRepository;
    private final VehicleRepository vehicleRepository;
    private final UserRepository userRepository;
    private final ParkingSessionRepository parkingSessionRepository;
    private final ParkingFeeService parkingFeeService;
    private final EntityMapper entityMapper;

    /**
     * 9-Step Transactional Slot Reservation Workflow:
     * 1. Check whether the slot exists.
     * 2. Check whether the slot is AVAILABLE.
     * 3. Check whether the requested time range conflicts with another reservation.
     * 4. Validate vehicle ownership and vehicle type against slot type.
     * 5. Calculate estimated parking fee in backend service layer.
     * 6. Generate unique reservation code.
     * 7. Persist CONFIRMED reservation.
     * 8. Update slot status to RESERVED.
     */
    @Transactional
    public ReservationResponseDto createReservation(Long authenticatedUserId, CreateReservationRequest req) {
        // 1. Check whether the slot exists
        ParkingSlot slot = parkingSlotRepository.findById(req.getParkingSlotId())
                .orElseThrow(() -> new ResourceNotFoundException("Selected parking slot does not exist"));

        // 2. Check whether the slot is AVAILABLE (Rule 1 & Rule 5)
        if (slot.getStatus() != SlotStatus.AVAILABLE) {
            throw new ConflictException("Parking slot " + slot.getSlotNumber() + " is currently " + slot.getStatus());
        }

        // 3. Validate vehicle ownership (Rule 3) & compatibility
        Vehicle vehicle = vehicleRepository.findById(req.getVehicleId())
                .orElseThrow(() -> new ResourceNotFoundException("Selected vehicle does not exist"));

        if (!vehicle.getUser().getId().equals(authenticatedUserId)) {
            throw new BadRequestException("Vehicle can only be associated with its registered owner");
        }

        if (vehicle.getVehicleType() != slot.getSlotType()) {
            throw new BadRequestException(String.format(
                    "Vehicle type (%s) does not match parking slot type (%s)",
                    vehicle.getVehicleType(), slot.getSlotType()
            ));
        }

        // 4. Validate time window (Rule 6 & Rule 7)
        if (req.getStartTime().isBefore(LocalDateTime.now().minusMinutes(5))) {
            throw new BadRequestException("Reservation start time cannot be in the past");
        }
        if (!req.getEndTime().isAfter(req.getStartTime())) {
            throw new BadRequestException("Reservation end time must be after start time");
        }

        // 5. Check time-range overlap conflict (Rule 2)
        boolean conflict = reservationRepository.existsConflictingReservation(
                slot.getId(), req.getStartTime(), req.getEndTime()
        );
        if (conflict) {
            throw new ConflictException("Slot " + slot.getSlotNumber() + " has a conflicting reservation during the requested time window");
        }

        // 6. Calculate estimated fee in backend service layer (Rule 12)
        FeeEstimateResponse estimate = parkingFeeService.calculateFee(
                slot.getSlotType(), req.getStartTime(), req.getEndTime()
        );

        User user = userRepository.findById(authenticatedUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));

        // 7. Generate unique reservation code & save reservation
        String code = "RES-2026-" + ThreadLocalRandom.current().nextInt(1000, 9999);
        Reservation reservation = Reservation.builder()
                .reservationCode(code)
                .user(user)
                .vehicle(vehicle)
                .parkingSlot(slot)
                .startTime(req.getStartTime())
                .endTime(req.getEndTime())
                .status(ReservationStatus.CONFIRMED)
                .estimatedAmount(estimate.getAmount())
                .build();

        // 8. Transition slot status to RESERVED
        slot.setStatus(SlotStatus.RESERVED);
        parkingSlotRepository.save(slot);

        Reservation saved = reservationRepository.save(reservation);
        return entityMapper.toReservationDto(saved);
    }

    /**
     * Check-In Workflow (Section 10):
     * - Reservation status -> ACTIVE
     * - Parking slot status -> OCCUPIED
     * - ParkingSession -> STARTED with entryTime
     */
    @Transactional
    public ReservationResponseDto checkIn(Long userId, boolean isAdmin, Long reservationId) {
        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation does not exist"));

        if (!isAdmin && !reservation.getUser().getId().equals(userId)) {
            throw new BadRequestException("Reservation does not belong to the current user");
        }

        if (reservation.getStatus() != ReservationStatus.CONFIRMED) {
            throw new BadRequestException("Only CONFIRMED reservations can be checked in");
        }

        // Rule 9: A reservation cannot be checked in after it has expired
        if (reservation.getEndTime().isBefore(LocalDateTime.now())) {
            reservation.setStatus(ReservationStatus.EXPIRED);
            reservation.getParkingSlot().setStatus(SlotStatus.AVAILABLE);
            reservationRepository.save(reservation);
            throw new BadRequestException("Reservation has expired and cannot be checked in");
        }

        reservation.setStatus(ReservationStatus.ACTIVE);
        ParkingSlot slot = reservation.getParkingSlot();
        slot.setStatus(SlotStatus.OCCUPIED);
        parkingSlotRepository.save(slot);

        ParkingSession session = ParkingSession.builder()
                .reservation(reservation)
                .entryTime(LocalDateTime.now())
                .status(SessionStatus.STARTED)
                .build();
        parkingSessionRepository.save(session);

        return entityMapper.toReservationDto(reservationRepository.save(reservation));
    }

    /**
     * Check-Out Workflow (Section 10):
     * - Record exitTime & duration
     * - Calculate final fee
     * - Reservation status -> COMPLETED
     * - Parking slot status -> AVAILABLE (Rule 11)
     */
    @Transactional
    public ReservationResponseDto checkOut(Long userId, boolean isAdmin, Long reservationId) {
        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation does not exist"));

        if (!isAdmin && !reservation.getUser().getId().equals(userId)) {
            throw new BadRequestException("Reservation does not belong to the current user");
        }

        // Rule 8: A user cannot check out without checking in first
        if (reservation.getStatus() != ReservationStatus.ACTIVE) {
            throw new BadRequestException("Cannot check out: reservation has not been checked in");
        }

        ParkingSession session = parkingSessionRepository.findByReservationId(reservationId)
                .orElseThrow(() -> new BadRequestException("Active parking session not found"));

        LocalDateTime exitTime = LocalDateTime.now();
        int durationMinutes = (int) Math.max(1, Duration.between(session.getEntryTime(), exitTime).toMinutes());

        FeeEstimateResponse actualFee = parkingFeeService.calculateFee(
                reservation.getParkingSlot().getSlotType(),
                session.getEntryTime(),
                exitTime
        );
        BigDecimal finalAmount = reservation.getEstimatedAmount().max(actualFee.getAmount());

        session.setExitTime(exitTime);
        session.setDuration(durationMinutes);
        session.setFinalAmount(finalAmount);
        session.setStatus(SessionStatus.COMPLETED);
        parkingSessionRepository.save(session);

        reservation.setStatus(ReservationStatus.COMPLETED);
        ParkingSlot slot = reservation.getParkingSlot();
        slot.setStatus(SlotStatus.AVAILABLE);
        parkingSlotRepository.save(slot);

        return entityMapper.toReservationDto(reservationRepository.save(reservation));
    }

    /**
     * Cancel Reservation Workflow (Rule 4 & Rule 10).
     */
    @Transactional
    public ReservationResponseDto cancelReservation(Long userId, boolean isAdmin, Long reservationId) {
        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found"));

        // Rule 4: A user cannot cancel another user's reservation
        if (!isAdmin && !reservation.getUser().getId().equals(userId)) {
            throw new BadRequestException("You cannot cancel another user's reservation");
        }

        // Rule 10: A completed reservation cannot be cancelled
        if (reservation.getStatus() == ReservationStatus.COMPLETED) {
            throw new BadRequestException("A completed reservation cannot be cancelled");
        }

        reservation.setStatus(ReservationStatus.CANCELLED);
        ParkingSlot slot = reservation.getParkingSlot();
        if (slot.getStatus() == SlotStatus.RESERVED) {
            slot.setStatus(SlotStatus.AVAILABLE);
            parkingSlotRepository.save(slot);
        }

        return entityMapper.toReservationDto(reservationRepository.save(reservation));
    }

    public List<ReservationResponseDto> getUserReservations(Long userId) {
        return reservationRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(entityMapper::toReservationDto)
                .toList();
    }
}
