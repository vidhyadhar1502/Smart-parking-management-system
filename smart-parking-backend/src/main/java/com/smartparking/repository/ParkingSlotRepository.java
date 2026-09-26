package com.smartparking.repository;

import com.smartparking.entity.ParkingSlot;
import com.smartparking.entity.SlotStatus;
import com.smartparking.entity.SlotType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Spring Data JPA Repository for ParkingSlot entity operations.
 */
@Repository
public interface ParkingSlotRepository extends JpaRepository<ParkingSlot, Long> {

    List<ParkingSlot> findByLocationIdOrderBySlotNumberAsc(Long locationId);

    List<ParkingSlot> findByLocationIdAndStatusOrderBySlotNumberAsc(Long locationId, SlotStatus status);

    List<ParkingSlot> findByStatusOrderBySlotNumberAsc(SlotStatus status);

    List<ParkingSlot> findByLocationIdAndSlotTypeAndStatusOrderBySlotNumberAsc(
            Long locationId,
            SlotType slotType,
            SlotStatus status
    );

    boolean existsByLocationIdAndSlotNumberIgnoreCase(Long locationId, String slotNumber);

    long countByStatus(SlotStatus status);

    long countByLocationIdAndStatus(Long locationId, SlotStatus status);
}
