# Smart Parking Management System

A complete, production-style full-stack academic and portfolio engineering project built with **Java 17**, **Spring Boot 3.3.4**, **Spring Data JPA (Hibernate)**, **Spring Security 6 + JWT**, **MySQL 8.0**, and **React + Vite + Tailwind CSS**.

---

## 1. Architecture Overview

```
Controller Layer (REST APIs + Bean Validation)
       ↓
Service Layer (@Transactional Business Logic & Dynamic Fee Calculation)
       ↓
Repository Layer (Spring Data JPA & Custom JPQL Conflict Queries)
       ↓
MySQL 8.0 Relational Database (8 Normalized Tables)
```

---

## 2. Database Entities & Relationships

- **User (`users`)**: `1 -> N` Vehicles, `1 -> N` Reservations
- **Vehicle (`vehicles`)**: `N -> 1` User, `1 -> N` Reservations
- **ParkingLocation (`parking_locations`)**: `1 -> N` ParkingSlots
- **ParkingSlot (`parking_slots`)**: `N -> 1` ParkingLocation, `1 -> N` Reservations
- **ParkingRate (`parking_rates`)**: Dynamic first-hour, additional-hour, and daily max tariffs per `SlotType` (`CAR`, `EV`, `BIKE`, `DISABLED`)
- **Reservation (`reservations`)**: Links User, Vehicle, and ParkingSlot with `startTime`, `endTime`, `estimatedAmount`, and `ReservationStatus`
- **ParkingSession (`parking_sessions`)**: `1 <-> 1` Reservation tracking physical gate `entryTime`, `exitTime`, `duration`, and `finalAmount`
- **Payment (`payments`)**: `1 <-> 1` Reservation tracking `transactionId`, `paymentMethod`, and `paymentStatus`

---

## 3. Seeded Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| **ADMIN** | `admin@smartparking.com` | `Admin@123` |
| **USER** | `arjun.sharma@example.com` | `User@1234` |
| **USER** | `priya.nair@example.com` | `User@1234` |

---

## 4. Running Locally

### Step 1: Start MySQL & Run Backend
```bash
cd smart-parking-backend
mvn clean compile
mvn test
mvn spring-boot:run
```
Swagger UI is available at: `http://localhost:8080/swagger-ui.html`

### Step 2: Run React + Vite Frontend
```bash
npm install
npm run dev
```
