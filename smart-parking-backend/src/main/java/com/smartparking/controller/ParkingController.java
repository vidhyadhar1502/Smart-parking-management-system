package com.smartparking.controller;

import com.smartparking.dto.ParkingDtos.VehicleDto;
import com.smartparking.entity.ParkingLocation;
import com.smartparking.entity.ParkingRate;
import com.smartparking.entity.ParkingSlot;
import com.smartparking.entity.SlotStatus;
import com.smartparking.entity.SlotType;
import com.smartparking.entity.User;
import com.smartparking.entity.Vehicle;
import com.smartparking.exception.ConflictException;
import com.smartparking.exception.ResourceNotFoundException;
import com.smartparking.mapper.EntityMapper;
import com.smartparking.repository.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "2. Parking & Vehicles", description = "Parking locations, slots, dynamic rates, and user vehicles")
public class ParkingController {

    private final ParkingLocationRepository locationRepository;
    private final ParkingSlotRepository slotRepository;
    private final ParkingRateRepository rateRepository;
    private final VehicleRepository vehicleRepository;
    private final UserRepository userRepository;
    private final ReservationRepository reservationRepository;
    private final EntityMapper entityMapper;

    @GetMapping("/parking/locations")
    @Operation(summary = "List all parking locations")
    public ResponseEntity<List<ParkingLocation>> getLocations() {
        return ResponseEntity.ok(locationRepository.findAll());
    }

    @GetMapping("/parking/locations/{id}")
    @Operation(summary = "Get parking location details by ID")
    public ResponseEntity<ParkingLocation> getLocationById(@PathVariable Long id) {
        ParkingLocation location = locationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Parking location not found"));
        return ResponseEntity.ok(location);
    }

    @GetMapping("/parking/slots")
    @Operation(summary = "Get parking slots filtered by locationId, slotType, or status")
    public ResponseEntity<List<ParkingSlot>> getSlots(
            @RequestParam(required = false) Long locationId,
            @RequestParam(required = false) SlotType slotType,
            @RequestParam(required = false) SlotStatus status
    ) {
        if (locationId != null && slotType != null && status != null) {
            return ResponseEntity.ok(slotRepository.findByLocationIdAndSlotTypeAndStatusOrderBySlotNumberAsc(locationId, slotType, status));
        }
        if (locationId != null && status != null) {
            return ResponseEntity.ok(slotRepository.findByLocationIdAndStatusOrderBySlotNumberAsc(locationId, status));
        }
        if (locationId != null) {
            return ResponseEntity.ok(slotRepository.findByLocationIdOrderBySlotNumberAsc(locationId));
        }
        return ResponseEntity.ok(slotRepository.findAll());
    }

    @GetMapping("/parking/slots/available")
    @Operation(summary = "Get all AVAILABLE parking slots")
    public ResponseEntity<List<ParkingSlot>> getAvailableSlots(@RequestParam(required = false) Long locationId) {
        if (locationId != null) {
            return ResponseEntity.ok(slotRepository.findByLocationIdAndStatusOrderBySlotNumberAsc(locationId, SlotStatus.AVAILABLE));
        }
        return ResponseEntity.ok(slotRepository.findByStatusOrderBySlotNumberAsc(SlotStatus.AVAILABLE));
    }

    @GetMapping("/parking/rates")
    @Operation(summary = "Get active parking rate card")
    public ResponseEntity<List<ParkingRate>> getRates() {
        return ResponseEntity.ok(rateRepository.findAll());
    }

    @GetMapping("/vehicles")
    @Operation(summary = "Get registered vehicles for the authenticated user")
    public ResponseEntity<List<VehicleDto>> getUserVehicles(Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        List<VehicleDto> dtos = vehicleRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(entityMapper::toVehicleDto)
                .toList();
        return ResponseEntity.ok(dtos);
    }

    @PostMapping("/vehicles")
    @Operation(summary = "Register a new vehicle for the authenticated user")
    public ResponseEntity<VehicleDto> addVehicle(
            Authentication auth,
            @Valid @RequestBody VehicleDto req
    ) {
        Long userId = (Long) auth.getPrincipal();
        String normalized = req.getVehicleNumber().toUpperCase().trim();
        if (vehicleRepository.existsByVehicleNumberIgnoreCase(normalized)) {
            throw new ConflictException("Vehicle with this registration number is already registered");
        }
        User owner = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Vehicle saved = vehicleRepository.save(Vehicle.builder()
                .vehicleNumber(normalized)
                .vehicleType(req.getVehicleType())
                .vehicleModel(req.getVehicleModel().trim())
                .user(owner)
                .build());

        return ResponseEntity.status(HttpStatus.CREATED).body(entityMapper.toVehicleDto(saved));
    }

    @DeleteMapping("/vehicles/{id}")
    @Operation(summary = "Delete a registered vehicle if it has no active reservations")
    public ResponseEntity<Map<String, String>> deleteVehicle(Authentication auth, @PathVariable Long id) {
        Vehicle vehicle = vehicleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle not found"));
        boolean hasActive = reservationRepository.existsByVehicleIdAndStatusIn(
                id,
                List.of(com.smartparking.entity.ReservationStatus.CONFIRMED, com.smartparking.entity.ReservationStatus.ACTIVE)
        );
        if (hasActive) {
            throw new ConflictException("Cannot delete vehicle with active or confirmed reservations");
        }
        vehicleRepository.delete(vehicle);
        return ResponseEntity.ok(Map.of("message", "Vehicle deleted successfully"));
    }
}
