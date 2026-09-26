package com.smartparking.repository;

import com.smartparking.entity.Payment;
import com.smartparking.entity.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Spring Data JPA Repository for Payment entity operations.
 * Includes aggregate JPQL query for calculating revenue across date windows.
 */
@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findByReservationId(Long reservationId);

    boolean existsByReservationIdAndPaymentStatus(Long reservationId, PaymentStatus paymentStatus);

    List<Payment> findByReservationUserIdOrderByPaymentDateDesc(Long userId);

    List<Payment> findAllByOrderByPaymentDateDesc();

    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM Payment p
        WHERE p.paymentStatus = 'COMPLETED'
          AND p.paymentDate BETWEEN :startDate AND :endDate
    """)
    BigDecimal calculateRevenueBetween(
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );
}
