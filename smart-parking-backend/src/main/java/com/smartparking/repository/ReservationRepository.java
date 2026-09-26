package com.smartparking.repository;

import com.smartparking.entity.Reservation;
import com.smartparking.entity.ReservationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * Spring Data JPA Repository for Reservation entity operations.
 * Includes custom JPQL query for preventing double-booking time conflicts.
 */
@Repository
public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    List<Reservation> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<Reservation> findAllByOrderByCreatedAtDesc();

    Optional<Reservation> findByReservationCode(String reservationCode);

    /**
     * Checks whether a given parking slot already has an overlapping reservation
     * in PENDING, CONFIRMED, or ACTIVE status during [startTime, endTime].
     */
    @Query("""
        SELECT CASE WHEN COUNT(r) > 0 THEN true ELSE false END
        FROM Reservation r
        WHERE r.parkingSlot.id = :slotId
          AND r.status IN :activeStatuses
          AND r.startTime < :endTime
          AND r.endTime > :startTime
    """)
    boolean existsConflictingReservation(
            @Param("slotId") Long slotId,
            @Param("startTime") LocalDateTime startTime,
            @Param("endTime") LocalDateTime endTime,
            @Param("activeStatuses") Collection<ReservationStatus> activeStatuses
    );

    long countByStatusIn(Collection<ReservationStatus> statuses);

    boolean existsByVehicleIdAndStatusIn(Long vehicleId, Collection<ReservationStatus> statuses);
}
