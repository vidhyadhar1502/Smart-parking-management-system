-- =====================================================================
-- SMART PARKING MANAGEMENT SYSTEM - INITIAL SEED DATA (MySQL)
-- Default Admin: admin@smartparking.com / Admin@123
-- Default Users: Password is User@1234 (BCrypt hashed)
-- =====================================================================

-- 1. SEED USERS (1 Admin + 5 Users)
-- BCrypt hash below corresponds to 'Admin@123' for Admin and 'User@1234' for standard users
INSERT IGNORE INTO users (id, name, email, password, phone, role, status, created_at, updated_at) VALUES
(1, 'System Administrator', 'admin@smartparking.com', '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.AQubh4a', '9876543210', 'ADMIN', 'ACTIVE', NOW(), NOW()),
(2, 'Arjun Sharma', 'arjun.sharma@example.com', '$2a$10$DOWSDz/Cyj34H8.A/1G4ceW3yC1mF8/98sJ.1s6B4T.Y/V.q6W1xG', '9845012345', 'USER', 'ACTIVE', NOW(), NOW()),
(3, 'Priya Nair', 'priya.nair@example.com', '$2a$10$DOWSDz/Cyj34H8.A/1G4ceW3yC1mF8/98sJ.1s6B4T.Y/V.q6W1xG', '9820154321', 'USER', 'ACTIVE', NOW(), NOW()),
(4, 'Rohan Deshmukh', 'rohan.deshmukh@example.com', '$2a$10$DOWSDz/Cyj34H8.A/1G4ceW3yC1mF8/98sJ.1s6B4T.Y/V.q6W1xG', '9765432109', 'USER', 'ACTIVE', NOW(), NOW()),
(5, 'Ananya Iyer', 'ananya.iyer@example.com', '$2a$10$DOWSDz/Cyj34H8.A/1G4ceW3yC1mF8/98sJ.1s6B4T.Y/V.q6W1xG', '9900112233', 'USER', 'ACTIVE', NOW(), NOW()),
(6, 'Vikram Malhotra', 'vikram.malhotra@example.com', '$2a$10$DOWSDz/Cyj34H8.A/1G4ceW3yC1mF8/98sJ.1s6B4T.Y/V.q6W1xG', '9811223344', 'USER', 'ACTIVE', NOW(), NOW());

-- 2. SEED PARKING RATES (Dynamic Fee Structure)
-- CAR: First hour = ₹30, Additional hour = ₹20, Daily = ₹350
-- BIKE: First hour = ₹15, Additional hour = ₹10, Daily = ₹150
-- EV: First hour = ₹25, Additional hour = ₹15, Daily = ₹280
-- DISABLED: First hour = ₹10, Additional hour = ₹10, Daily = ₹100
INSERT IGNORE INTO parking_rates (id, vehicle_type, first_hour_rate, hourly_rate, daily_rate, effective_from, status) VALUES
(1, 'CAR', 30.00, 20.00, 350.00, '2026-01-01', 'ACTIVE'),
(2, 'BIKE', 15.00, 10.00, 150.00, '2026-01-01', 'ACTIVE'),
(3, 'EV', 25.00, 15.00, 280.00, '2026-01-01', 'ACTIVE'),
(4, 'DISABLED', 10.00, 10.00, 100.00, '2026-01-01', 'ACTIVE');

-- 3. SEED 3 PARKING LOCATIONS
INSERT IGNORE INTO parking_locations (id, name, address, latitude, longitude, total_slots, opening_time, closing_time, status) VALUES
(1, 'TechPark Nexus Plaza', '14 Outer Ring Road, Bellandur, Bengaluru, KA 560103', 12.9352000, 77.6245000, 12, '06:00:00', '23:30:00', 'ACTIVE'),
(2, 'Metro Central Concourse', 'MG Road Metro Station, Gate 2, Bengaluru, KA 560001', 12.9756000, 77.6066000, 6, '05:30:00', '23:59:00', 'ACTIVE'),
(3, 'Phoenix Marketcity Hub', 'Whitefield Main Road, Mahadevapura, Bengaluru, KA 560048', 12.9958000, 77.6964000, 6, '08:00:00', '23:00:00', 'ACTIVE');

-- 4. SEED 24 PARKING SLOTS (Across 3 Locations & 4 Slot Types)
-- Location 1: TechPark Nexus Plaza (12 Slots: A01-A05 CAR, E01-E03 EV, B01-B03 BIKE, D01 DISABLED)
INSERT IGNORE INTO parking_slots (id, slot_number, slot_type, status, location_id) VALUES
(1, 'A01', 'CAR', 'AVAILABLE', 1),
(2, 'A02', 'CAR', 'OCCUPIED', 1),
(3, 'A03', 'CAR', 'RESERVED', 1),
(4, 'A04', 'CAR', 'AVAILABLE', 1),
(5, 'A05', 'CAR', 'MAINTENANCE', 1),
(6, 'E01', 'EV', 'AVAILABLE', 1),
(7, 'E02', 'EV', 'OCCUPIED', 1),
(8, 'E03', 'EV', 'AVAILABLE', 1),
(9, 'B01', 'BIKE', 'AVAILABLE', 1),
(10, 'B02', 'BIKE', 'RESERVED', 1),
(11, 'B03', 'BIKE', 'AVAILABLE', 1),
(12, 'D01', 'DISABLED', 'AVAILABLE', 1),
-- Location 2: Metro Central Concourse (6 Slots)
(13, 'A01', 'CAR', 'AVAILABLE', 2),
(14, 'A02', 'CAR', 'OCCUPIED', 2),
(15, 'E01', 'EV', 'AVAILABLE', 2),
(16, 'E02', 'EV', 'AVAILABLE', 2),
(17, 'B01', 'BIKE', 'AVAILABLE', 2),
(18, 'B02', 'BIKE', 'MAINTENANCE', 2),
-- Location 3: Phoenix Marketcity Hub (6 Slots)
(19, 'A01', 'CAR', 'AVAILABLE', 3),
(20, 'A02', 'CAR', 'RESERVED', 3),
(21, 'A03', 'CAR', 'AVAILABLE', 3),
(22, 'E01', 'EV', 'AVAILABLE', 3),
(23, 'B01', 'BIKE', 'AVAILABLE', 3),
(24, 'D01', 'DISABLED', 'AVAILABLE', 3);

-- 5. SEED 5 VEHICLES
INSERT IGNORE INTO vehicles (id, vehicle_number, vehicle_type, vehicle_model, user_id, created_at) VALUES
(1, 'KA01AB1234', 'CAR', 'Hyundai Creta SX', 2, NOW()),
(2, 'KA05MJ8899', 'EV', 'Tata Nexon EV Empowered', 3, NOW()),
(3, 'MH12DE4567', 'BIKE', 'Royal Enfield Classic 350', 4, NOW()),
(4, 'KA03NP7721', 'CAR', 'Honda City ZX', 5, NOW()),
(5, 'DL09CA3344', 'CAR', 'Maruti Suzuki Grand Vitara', 6, NOW());

-- 6. SEED RESERVATIONS
INSERT IGNORE INTO reservations (id, reservation_code, user_id, vehicle_id, parking_slot_id, start_time, end_time, status, estimated_amount, created_at) VALUES
(1, 'RES-2026-8401', 2, 1, 2, DATE_SUB(NOW(), INTERVAL 1 HOUR), DATE_ADD(NOW(), INTERVAL 2 HOUR), 'ACTIVE', 70.00, DATE_SUB(NOW(), INTERVAL 2 HOUR)),
(2, 'RES-2026-8402', 3, 2, 7, DATE_SUB(NOW(), INTERVAL 45 MINUTE), DATE_ADD(NOW(), INTERVAL 135 MINUTE), 'ACTIVE', 55.00, DATE_SUB(NOW(), INTERVAL 90 MINUTE)),
(3, 'RES-2026-8403', 4, 3, 10, DATE_ADD(NOW(), INTERVAL 1 HOUR), DATE_ADD(NOW(), INTERVAL 4 HOUR), 'CONFIRMED', 35.00, DATE_SUB(NOW(), INTERVAL 30 MINUTE)),
(4, 'RES-2026-8404', 5, 4, 3, DATE_ADD(NOW(), INTERVAL 2 HOUR), DATE_ADD(NOW(), INTERVAL 5 HOUR), 'CONFIRMED', 70.00, DATE_SUB(NOW(), INTERVAL 20 MINUTE)),
(5, 'RES-2026-8405', 6, 5, 14, DATE_SUB(NOW(), INTERVAL 90 MINUTE), DATE_ADD(NOW(), INTERVAL 90 MINUTE), 'ACTIVE', 70.00, DATE_SUB(NOW(), INTERVAL 2 HOUR)),
(6, 'RES-2026-8390', 2, 1, 1, DATE_SUB(NOW(), INTERVAL 26 HOUR), DATE_SUB(NOW(), INTERVAL 23 HOUR), 'COMPLETED', 70.00, DATE_SUB(NOW(), INTERVAL 27 HOUR)),
(7, 'RES-2026-8395', 5, 4, 20, DATE_ADD(NOW(), INTERVAL 3 HOUR), DATE_ADD(NOW(), INTERVAL 5 HOUR), 'CONFIRMED', 50.00, DATE_SUB(NOW(), INTERVAL 15 MINUTE));

-- 7. SEED PARKING SESSIONS
INSERT IGNORE INTO parking_sessions (id, reservation_id, entry_time, exit_time, duration, final_amount, status) VALUES
(1, 1, DATE_SUB(NOW(), INTERVAL 55 MINUTE), NULL, NULL, NULL, 'STARTED'),
(2, 2, DATE_SUB(NOW(), INTERVAL 40 MINUTE), NULL, NULL, NULL, 'STARTED'),
(3, 5, DATE_SUB(NOW(), INTERVAL 85 MINUTE), NULL, NULL, NULL, 'STARTED'),
(4, 6, DATE_SUB(NOW(), INTERVAL 26 HOUR), DATE_SUB(NOW(), INTERVAL 23 HOUR), 180, 70.00, 'COMPLETED');

-- 8. SEED PAYMENTS
INSERT IGNORE INTO payments (id, reservation_id, amount, payment_method, payment_status, transaction_id, payment_date) VALUES
(1, 6, 70.00, 'UPI', 'COMPLETED', 'TXN-UPI-99284102', DATE_SUB(NOW(), INTERVAL 23 HOUR)),
(2, 1, 70.00, 'CARD', 'COMPLETED', 'TXN-CRD-99284519', DATE_SUB(NOW(), INTERVAL 1 HOUR)),
(3, 2, 55.00, 'UPI', 'COMPLETED', 'TXN-UPI-99284788', DATE_SUB(NOW(), INTERVAL 45 MINUTE));
