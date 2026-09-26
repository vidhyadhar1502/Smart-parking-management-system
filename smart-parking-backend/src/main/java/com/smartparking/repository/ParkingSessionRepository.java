package com.smartparking.repository;

import com.smartparking.entity.ParkingSession;
import com.smartparking.entity.SessionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Spring Data JPA Repository for ParkingSession entity operations.
 */
@Repository
public interface ParkingSessionRepository extends JpaRepository<ParkingSession, Long> {

    Optional<ParkingSession> findByReservationId(Long reservationId);

    List<ParkingSession> findByStatus(SessionStatus status);
}
