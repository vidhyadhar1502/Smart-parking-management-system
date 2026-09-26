package com.smartparking.service;

import com.smartparking.dto.ParkingDtos.PaymentRequestDto;
import com.smartparking.entity.*;
import com.smartparking.exception.BadRequestException;
import com.smartparking.exception.ConflictException;
import com.smartparking.exception.ResourceNotFoundException;
import com.smartparking.repository.ParkingSessionRepository;
import com.smartparking.repository.PaymentRepository;
import com.smartparking.repository.ReservationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Payment Processing Service handling simulated UPI, Card, NetBanking, Wallet, and Cash payments.
 */
@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final ReservationRepository reservationRepository;
    private final ParkingSessionRepository parkingSessionRepository;

    @Transactional
    public Payment processPayment(Long userId, boolean isAdmin, PaymentRequestDto req) {
        Reservation reservation = reservationRepository.findById(req.getReservationId())
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found"));

        if (!isAdmin && !reservation.getUser().getId().equals(userId)) {
            throw new BadRequestException("Unauthorized payment attempt for another user's reservation");
        }

        paymentRepository.findByReservationId(reservation.getId()).ifPresent(existing -> {
            if (existing.getPaymentStatus() == PaymentStatus.COMPLETED) {
                throw new ConflictException("Payment has already been completed for this reservation");
            }
        });

        BigDecimal payableAmount = parkingSessionRepository.findByReservationId(reservation.getId())
                .map(ParkingSession::getFinalAmount)
                .orElse(reservation.getEstimatedAmount());

        if (payableAmount == null) {
            payableAmount = reservation.getEstimatedAmount();
        }

        String prefix = req.getPaymentMethod().name().substring(0, Math.min(3, req.getPaymentMethod().name().length()));
        String txnId = "TXN-" + prefix + "-" + ThreadLocalRandom.current().nextInt(10000000, 99999999);

        Payment payment = Payment.builder()
                .reservation(reservation)
                .amount(payableAmount)
                .paymentMethod(req.getPaymentMethod())
                .paymentStatus(PaymentStatus.COMPLETED)
                .transactionId(txnId)
                .paymentDate(LocalDateTime.now())
                .build();

        return paymentRepository.save(payment);
    }

    public List<Payment> getPaymentHistoryForUser(Long userId) {
        return paymentRepository.findByReservationUserIdOrderByPaymentDateDesc(userId);
    }
}
