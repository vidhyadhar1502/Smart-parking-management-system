package com.smartparking.repository;

import com.smartparking.entity.LocationStatus;
import com.smartparking.entity.ParkingLocation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Spring Data JPA Repository for ParkingLocation entity operations.
 */
@Repository
public interface ParkingLocationRepository extends JpaRepository<ParkingLocation, Long> {

    List<ParkingLocation> findByStatusOrderByNameAsc(LocationStatus status);

    boolean existsByNameIgnoreCase(String name);
}
