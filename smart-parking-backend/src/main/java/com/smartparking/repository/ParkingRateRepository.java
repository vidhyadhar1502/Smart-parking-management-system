package com.smartparking.repository;

import com.smartparking.entity.ParkingRate;
import com.smartparking.entity.RateStatus;
import com.smartparking.entity.SlotType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Spring Data JPA Repository for ParkingRate entity operations.
 */
@Repository
public interface ParkingRateRepository extends JpaRepository<ParkingRate, Long> {

    Optional<ParkingRate> findByVehicleTypeAndStatus(SlotType vehicleType, RateStatus status);

    Optional<ParkingRate> findByVehicleType(SlotType vehicleType);
}
