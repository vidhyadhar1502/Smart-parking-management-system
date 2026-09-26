package com.smartparking.controller;

import com.smartparking.dto.ParkingDtos.*;
import com.smartparking.entity.Payment;
import com.smartparking.service.ParkingFeeService;
import com.smartparking.service.PaymentService;
import com.smartparking.service.ReservationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "3. Reservations, Check-In/Out & Payments", description = "Slot reservation, gate check-in/out, and payment APIs")
public class ReservationController {

    private final ReservationService reservationService;
    private final ParkingFeeService parkingFeeService;
    private final PaymentService paymentService;

    private boolean isAdmin(Authentication auth) {
        return auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }

    @PostMapping("/reservations/estimate")
    @Operation(summary = "Calculate estimated dynamic parking fee before booking")
    public ResponseEntity<FeeEstimateResponse> estimateFee(@Valid @RequestBody FeeEstimateRequest request) {
        return ResponseEntity.ok(
                parkingFeeService.calculateFee(request.getVehicleType(), request.getStartTime(), request.getEndTime())
        );
    }

    @PostMapping("/reservations")
    @Operation(summary = "Reserve an available parking slot with conflict detection")
    public ResponseEntity<ReservationResponseDto> createReservation(
            Authentication auth,
            @Valid @RequestBody CreateReservationRequest request
    ) {
        Long userId = (Long) auth.getPrincipal();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reservationService.createReservation(userId, request));
    }

    @GetMapping("/reservations")
    @Operation(summary = "Get reservations for the authenticated user")
    public ResponseEntity<List<ReservationResponseDto>> getReservations(Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        return ResponseEntity.ok(reservationService.getUserReservations(userId));
    }

    @PutMapping("/reservations/{id}/cancel")
    @Operation(summary = "Cancel a confirmed reservation and release the slot")
    public ResponseEntity<ReservationResponseDto> cancelReservation(
            Authentication auth,
            @PathVariable Long id
    ) {
        Long userId = (Long) auth.getPrincipal();
        return ResponseEntity.ok(reservationService.cancelReservation(userId, isAdmin(auth), id));
    }

    @PostMapping("/reservations/{id}/check-in")
    @Operation(summary = "Gate Check-In: transitions reservation to ACTIVE and slot to OCCUPIED")
    public ResponseEntity<ReservationResponseDto> checkIn(
            Authentication auth,
            @PathVariable Long id
    ) {
        Long userId = (Long) auth.getPrincipal();
        return ResponseEntity.ok(reservationService.checkIn(userId, isAdmin(auth), id));
    }

    @PostMapping("/reservations/{id}/check-out")
    @Operation(summary = "Gate Check-Out: calculates final fee, completes session, and frees slot to AVAILABLE")
    public ResponseEntity<ReservationResponseDto> checkOut(
            Authentication auth,
            @PathVariable Long id
    ) {
        Long userId = (Long) auth.getPrincipal();
        return ResponseEntity.ok(reservationService.checkOut(userId, isAdmin(auth), id));
    }

    @PostMapping("/payments")
    @Operation(summary = "Process simulated payment (UPI, CARD, NET_BANKING, WALLET, CASH)")
    public ResponseEntity<Payment> processPayment(
            Authentication auth,
            @Valid @RequestBody PaymentRequestDto request
    ) {
        Long userId = (Long) auth.getPrincipal();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(paymentService.processPayment(userId, isAdmin(auth), request));
    }

    @GetMapping("/payments/history")
    @Operation(summary = "Get payment history for the authenticated user")
    public ResponseEntity<List<Payment>> getPaymentHistory(Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        return ResponseEntity.ok(paymentService.getPaymentHistoryForUser(userId));
    }
}
