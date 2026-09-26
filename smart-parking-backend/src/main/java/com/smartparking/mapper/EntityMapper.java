package com.smartparking.mapper;

import com.smartparking.dto.AuthDtos.UserDto;
import com.smartparking.dto.ParkingDtos.ReservationResponseDto;
import com.smartparking.dto.ParkingDtos.VehicleDto;
import com.smartparking.entity.ParkingLocation;
import com.smartparking.entity.ParkingSlot;
import com.smartparking.entity.Reservation;
import com.smartparking.entity.User;
import com.smartparking.entity.Vehicle;
import org.springframework.stereotype.Component;

/**
 * Clean mapper converting JPA Entities to API Response DTOs without exposing sensitive fields.
 */
@Component
public class EntityMapper {

    public UserDto toUserDto(User user) {
        if (user == null) return null;
        return UserDto.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .role(user.getRole())
                .status(user.getStatus())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }

    public VehicleDto toVehicleDto(Vehicle vehicle) {
        if (vehicle == null) return null;
        return VehicleDto.builder()
                .id(vehicle.getId())
                .vehicleNumber(vehicle.getVehicleNumber())
                .vehicleType(vehicle.getVehicleType())
                .vehicleModel(vehicle.getVehicleModel())
                .userId(vehicle.getUser().getId())
                .createdAt(vehicle.getCreatedAt())
                .build();
    }

    public ReservationResponseDto toReservationDto(Reservation res) {
        if (res == null) return null;
        User user = res.getUser();
        Vehicle vehicle = res.getVehicle();
        ParkingSlot slot = res.getParkingSlot();
        ParkingLocation loc = slot.getLocation();

        return ReservationResponseDto.builder()
                .id(res.getId())
                .reservationCode(res.getReservationCode())
                .userId(user.getId())
                .userName(user.getName())
                .userEmail(user.getEmail())
                .vehicleId(vehicle.getId())
                .vehicleNumber(vehicle.getVehicleNumber())
                .vehicleType(vehicle.getVehicleType())
                .vehicleModel(vehicle.getVehicleModel())
                .parkingSlotId(slot.getId())
                .slotNumber(slot.getSlotNumber())
                .slotType(slot.getSlotType())
                .locationId(loc.getId())
                .locationName(loc.getName())
                .locationAddress(loc.getAddress())
                .startTime(res.getStartTime())
                .endTime(res.getEndTime())
                .status(res.getStatus())
                .estimatedAmount(res.getEstimatedAmount())
                .createdAt(res.getCreatedAt())
                .build();
    }
}
