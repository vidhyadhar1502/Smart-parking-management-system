package com.smartparking.controller;

import com.smartparking.dto.AuthDtos.UserDto;
import com.smartparking.dto.ParkingDtos.ReservationResponseDto;
import com.smartparking.entity.*;
import com.smartparking.exception.ResourceNotFoundException;
import com.smartparking.mapper.EntityMapper;
import com.smartparking.repository.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
@Tag(name = "4. Admin Console & Analytics", description = "RBAC-protected ADMIN endpoints for locations, slots, rates, users, and revenue analytics")
public class AdminController {

    private final UserRepository userRepository;
    private final VehicleRepository vehicleRepository;
    private final ParkingLocationRepository locationRepository;
    private final ParkingSlotRepository slotRepository;
    private final ParkingRateRepository rateRepository;
    private final ReservationRepository reservationRepository;
    private final PaymentRepository paymentRepository;
    private final EntityMapper entityMapper;

    @GetMapping("/dashboard/statistics")
    @Operation(summary = "Get comprehensive admin dashboard KPI metrics")
    public ResponseEntity<Map<String, Object>> getStatistics() {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalUsers", userRepository.countByRole(Role.USER));
        stats.put("totalSlots", slotRepository.count());
        stats.put("availableSlots", slotRepository.countByStatus(SlotStatus.AVAILABLE));
        stats.put("occupiedSlots", slotRepository.countByStatus(SlotStatus.OCCUPIED));
        stats.put("reservedSlots", slotRepository.countByStatus(SlotStatus.RESERVED));
        stats.put("maintenanceSlots", slotRepository.countByStatus(SlotStatus.MAINTENANCE));
        stats.put("activeReservations", reservationRepository.countByStatusIn(
                List.of(ReservationStatus.CONFIRMED, ReservationStatus.ACTIVE)
        ));
        stats.put("todaysRevenue", paymentRepository.calculateRevenueBetween(
                LocalDateTime.now().minusDays(1), LocalDateTime.now()
        ));
        stats.put("monthlyRevenue", paymentRepository.calculateRevenueBetween(
                LocalDateTime.now().minusDays(30), LocalDateTime.now()
        ));
        return ResponseEntity.ok(stats);
    }

    @PostMapping("/locations")
    @Operation(summary = "Create a new parking location")
    public ResponseEntity<ParkingLocation> createLocation(@RequestBody ParkingLocation location) {
        return ResponseEntity.status(HttpStatus.CREATED).body(locationRepository.save(location));
    }

    @PostMapping("/slots")
    @Operation(summary = "Create a new parking slot inside a location")
    public ResponseEntity<ParkingSlot> createSlot(@RequestBody Map<String, Object> payload) {
        Long locationId = Long.valueOf(payload.get("locationId").toString());
        ParkingLocation loc = locationRepository.findById(locationId)
                .orElseThrow(() -> new ResourceNotFoundException("Location not found"));

        ParkingSlot slot = ParkingSlot.builder()
                .slotNumber(payload.get("slotNumber").toString().toUpperCase().trim())
                .slotType(SlotType.valueOf(payload.get("slotType").toString()))
                .status(SlotStatus.valueOf(payload.getOrDefault("status", "AVAILABLE").toString()))
                .location(loc)
                .build();
        return ResponseEntity.status(HttpStatus.CREATED).body(slotRepository.save(slot));
    }

    @PutMapping("/slots/{id}")
    @Operation(summary = "Update parking slot status or type")
    public ResponseEntity<ParkingSlot> updateSlot(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        ParkingSlot slot = slotRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Slot not found"));
        if (payload.containsKey("status")) {
            slot.setStatus(SlotStatus.valueOf(payload.get("status")));
        }
        if (payload.containsKey("slotType")) {
            slot.setSlotType(SlotType.valueOf(payload.get("slotType")));
        }
        return ResponseEntity.ok(slotRepository.save(slot));
    }

    @PutMapping("/rates/{id}")
    @Operation(summary = "Update dynamic parking rate tariff")
    public ResponseEntity<ParkingRate> updateRate(@PathVariable Long id, @RequestBody ParkingRate updated) {
        ParkingRate rate = rateRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Parking rate not found"));
        if (updated.getFirstHourRate() != null) rate.setFirstHourRate(updated.getFirstHourRate());
        if (updated.getHourlyRate() != null) rate.setHourlyRate(updated.getHourlyRate());
        if (updated.getDailyRate() != null) rate.setDailyRate(updated.getDailyRate());
        return ResponseEntity.ok(rateRepository.save(rate));
    }

    @GetMapping("/users")
    @Operation(summary = "View all registered users")
    public ResponseEntity<List<UserDto>> getAllUsers() {
        return ResponseEntity.ok(userRepository.findAll().stream().map(entityMapper::toUserDto).toList());
    }

    @GetMapping("/reservations")
    @Operation(summary = "View all reservations across all locations")
    public ResponseEntity<List<ReservationResponseDto>> getAllReservations() {
        return ResponseEntity.ok(
                reservationRepository.findAllByOrderByCreatedAtDesc()
                        .stream()
                        .map(entityMapper::toReservationDto)
                        .toList()
        );
    }
}
