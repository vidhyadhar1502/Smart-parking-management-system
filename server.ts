import express, { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'SmartParkingSuperSecretJwtKeyForAcademicProject2026Minimum256Bits';

app.use(express.json());

// ============================================================================
// SECURITY UTILITIES (Password Hashing & JWT Signing/Verification)
// ============================================================================

function hashPassword(password: string): string {
  const salt = 'smartparking_bcrypt_salt_2026';
  const derived = crypto.scryptSync(password, salt, 32).toString('hex');
  return `$2a$10$${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  return hashPassword(password) === storedHash;
}

interface JwtPayload {
  sub: string;
  userId: number;
  role: 'USER' | 'ADMIN';
  name: string;
  iat: number;
  exp: number;
}

function signJwt(payload: Omit<JwtPayload, 'iat' | 'exp'>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: JwtPayload = {
    ...payload,
    iat: now,
    exp: now + 86400, // 24 hours
  };
  const body = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

function verifyJwt(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, signature] = parts;
    const expectedSig = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');
    if (signature !== expectedSig) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as JwtPayload;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

// Standardized Spring Boot @RestControllerAdvice Error Format
function sendError(res: Response, req: Request, status: number, error: string, message: string) {
  return res.status(status).json({
    timestamp: new Date().toISOString(),
    status,
    error,
    message,
    path: req.originalUrl,
  });
}

// ============================================================================
// RELATIONAL DATA STORE (Mirrors MySQL schema.sql & data.sql)
// ============================================================================

export type Role = 'USER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
export type SlotType = 'BIKE' | 'CAR' | 'EV' | 'DISABLED';
export type SlotStatus = 'AVAILABLE' | 'RESERVED' | 'OCCUPIED' | 'MAINTENANCE';
export type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED';
export type SessionStatus = 'STARTED' | 'COMPLETED';
export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
export type PaymentMethod = 'UPI' | 'CARD' | 'NET_BANKING' | 'WALLET' | 'CASH';

interface UserRecord {
  id: number;
  name: string;
  email: string;
  password: string;
  phone: string;
  role: Role;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
}

interface VehicleRecord {
  id: number;
  vehicleNumber: string;
  vehicleType: SlotType;
  vehicleModel: string;
  userId: number;
  createdAt: string;
}

interface ParkingLocationRecord {
  id: number;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  totalSlots: number;
  openingTime: string;
  closingTime: string;
  status: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE';
}

interface ParkingSlotRecord {
  id: number;
  slotNumber: string;
  slotType: SlotType;
  status: SlotStatus;
  locationId: number;
}

interface ParkingRateRecord {
  id: number;
  vehicleType: SlotType;
  firstHourRate: number;
  hourlyRate: number;
  dailyRate: number;
  effectiveFrom: string;
  status: 'ACTIVE' | 'INACTIVE';
}

interface ReservationRecord {
  id: number;
  reservationCode: string;
  userId: number;
  vehicleId: number;
  parkingSlotId: number;
  startTime: string;
  endTime: string;
  status: ReservationStatus;
  estimatedAmount: number;
  createdAt: string;
}

interface ParkingSessionRecord {
  id: number;
  reservationId: number;
  entryTime: string;
  exitTime: string | null;
  duration: number | null; // minutes
  finalAmount: number | null;
  status: SessionStatus;
}

interface PaymentRecord {
  id: number;
  reservationId: number;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  transactionId: string;
  paymentDate: string;
}

const now = new Date();
const hoursFromNow = (h: number) => new Date(now.getTime() + h * 3600_000).toISOString();

const db = {
  users: [
    {
      id: 1,
      name: 'System Administrator',
      email: 'admin@smartparking.com',
      password: hashPassword('Admin@123'),
      phone: '9876543210',
      role: 'ADMIN' as Role,
      status: 'ACTIVE' as UserStatus,
      createdAt: hoursFromNow(-720),
      updatedAt: hoursFromNow(-24),
    },
    {
      id: 2,
      name: 'Arjun Sharma',
      email: 'arjun.sharma@example.com',
      password: hashPassword('User@1234'),
      phone: '9845012345',
      role: 'USER' as Role,
      status: 'ACTIVE' as UserStatus,
      createdAt: hoursFromNow(-500),
      updatedAt: hoursFromNow(-12),
    },
    {
      id: 3,
      name: 'Priya Nair',
      email: 'priya.nair@example.com',
      password: hashPassword('User@1234'),
      phone: '9820154321',
      role: 'USER' as Role,
      status: 'ACTIVE' as UserStatus,
      createdAt: hoursFromNow(-420),
      updatedAt: hoursFromNow(-10),
    },
    {
      id: 4,
      name: 'Rohan Deshmukh',
      email: 'rohan.deshmukh@example.com',
      password: hashPassword('User@1234'),
      phone: '9765432109',
      role: 'USER' as Role,
      status: 'ACTIVE' as UserStatus,
      createdAt: hoursFromNow(-350),
      updatedAt: hoursFromNow(-8),
    },
    {
      id: 5,
      name: 'Ananya Iyer',
      email: 'ananya.iyer@example.com',
      password: hashPassword('User@1234'),
      phone: '9900112233',
      role: 'USER' as Role,
      status: 'ACTIVE' as UserStatus,
      createdAt: hoursFromNow(-240),
      updatedAt: hoursFromNow(-5),
    },
    {
      id: 6,
      name: 'Vikram Malhotra',
      email: 'vikram.malhotra@example.com',
      password: hashPassword('User@1234'),
      phone: '9811223344',
      role: 'USER' as Role,
      status: 'ACTIVE' as UserStatus,
      createdAt: hoursFromNow(-180),
      updatedAt: hoursFromNow(-2),
    },
  ] as UserRecord[],

  parkingRates: [
    { id: 1, vehicleType: 'CAR' as SlotType, firstHourRate: 30, hourlyRate: 20, dailyRate: 350, effectiveFrom: '2026-01-01', status: 'ACTIVE' as const },
    { id: 2, vehicleType: 'BIKE' as SlotType, firstHourRate: 15, hourlyRate: 10, dailyRate: 150, effectiveFrom: '2026-01-01', status: 'ACTIVE' as const },
    { id: 3, vehicleType: 'EV' as SlotType, firstHourRate: 25, hourlyRate: 15, dailyRate: 280, effectiveFrom: '2026-01-01', status: 'ACTIVE' as const },
    { id: 4, vehicleType: 'DISABLED' as SlotType, firstHourRate: 10, hourlyRate: 10, dailyRate: 100, effectiveFrom: '2026-01-01', status: 'ACTIVE' as const },
  ] as ParkingRateRecord[],

  locations: [
    {
      id: 1,
      name: 'TechPark Nexus Plaza',
      address: '14 Outer Ring Road, Bellandur, Bengaluru, KA 560103',
      latitude: 12.9352,
      longitude: 77.6245,
      totalSlots: 12,
      openingTime: '06:00',
      closingTime: '23:30',
      status: 'ACTIVE' as const,
    },
    {
      id: 2,
      name: 'Metro Central Concourse',
      address: 'MG Road Metro Station, Gate 2, Bengaluru, KA 560001',
      latitude: 12.9756,
      longitude: 77.6066,
      totalSlots: 6,
      openingTime: '05:30',
      closingTime: '23:59',
      status: 'ACTIVE' as const,
    },
    {
      id: 3,
      name: 'Phoenix Marketcity Hub',
      address: 'Whitefield Main Road, Mahadevapura, Bengaluru, KA 560048',
      latitude: 12.9958,
      longitude: 77.6964,
      totalSlots: 6,
      openingTime: '08:00',
      closingTime: '23:00',
      status: 'ACTIVE' as const,
    },
  ] as ParkingLocationRecord[],

  slots: [
    // Location 1: TechPark Nexus Plaza (12 slots)
    { id: 1, slotNumber: 'A01', slotType: 'CAR' as SlotType, status: 'AVAILABLE' as SlotStatus, locationId: 1 },
    { id: 2, slotNumber: 'A02', slotType: 'CAR' as SlotType, status: 'OCCUPIED' as SlotStatus, locationId: 1 },
    { id: 3, slotNumber: 'A03', slotType: 'CAR' as SlotType, status: 'RESERVED' as SlotStatus, locationId: 1 },
    { id: 4, slotNumber: 'A04', slotType: 'CAR' as SlotType, status: 'AVAILABLE' as SlotStatus, locationId: 1 },
    { id: 5, slotNumber: 'A05', slotType: 'CAR' as SlotType, status: 'MAINTENANCE' as SlotStatus, locationId: 1 },
    { id: 6, slotNumber: 'E01', slotType: 'EV' as SlotType, status: 'AVAILABLE' as SlotStatus, locationId: 1 },
    { id: 7, slotNumber: 'E02', slotType: 'EV' as SlotType, status: 'OCCUPIED' as SlotStatus, locationId: 1 },
    { id: 8, slotNumber: 'E03', slotType: 'EV' as SlotType, status: 'AVAILABLE' as SlotStatus, locationId: 1 },
    { id: 9, slotNumber: 'B01', slotType: 'BIKE' as SlotType, status: 'AVAILABLE' as SlotStatus, locationId: 1 },
    { id: 10, slotNumber: 'B02', slotType: 'BIKE' as SlotType, status: 'RESERVED' as SlotStatus, locationId: 1 },
    { id: 11, slotNumber: 'B03', slotType: 'BIKE' as SlotType, status: 'AVAILABLE' as SlotStatus, locationId: 1 },
    { id: 12, slotNumber: 'D01', slotType: 'DISABLED' as SlotType, status: 'AVAILABLE' as SlotStatus, locationId: 1 },
    // Location 2: Metro Central Concourse (6 slots)
    { id: 13, slotNumber: 'A01', slotType: 'CAR' as SlotType, status: 'AVAILABLE' as SlotStatus, locationId: 2 },
    { id: 14, slotNumber: 'A02', slotType: 'CAR' as SlotType, status: 'OCCUPIED' as SlotStatus, locationId: 2 },
    { id: 15, slotNumber: 'E01', slotType: 'EV' as SlotType, status: 'AVAILABLE' as SlotStatus, locationId: 2 },
    { id: 16, slotNumber: 'E02', slotType: 'EV' as SlotType, status: 'AVAILABLE' as SlotStatus, locationId: 2 },
    { id: 17, slotNumber: 'B01', slotType: 'BIKE' as SlotType, status: 'AVAILABLE' as SlotStatus, locationId: 2 },
    { id: 18, slotNumber: 'B02', slotType: 'BIKE' as SlotType, status: 'MAINTENANCE' as SlotStatus, locationId: 2 },
    // Location 3: Phoenix Marketcity Hub (6 slots)
    { id: 19, slotNumber: 'A01', slotType: 'CAR' as SlotType, status: 'AVAILABLE' as SlotStatus, locationId: 3 },
    { id: 20, slotNumber: 'A02', slotType: 'CAR' as SlotType, status: 'RESERVED' as SlotStatus, locationId: 3 },
    { id: 21, slotNumber: 'A03', slotType: 'CAR' as SlotType, status: 'AVAILABLE' as SlotStatus, locationId: 3 },
    { id: 22, slotNumber: 'E01', slotType: 'EV' as SlotType, status: 'AVAILABLE' as SlotStatus, locationId: 3 },
    { id: 23, slotNumber: 'B01', slotType: 'BIKE' as SlotType, status: 'AVAILABLE' as SlotStatus, locationId: 3 },
    { id: 24, slotNumber: 'D01', slotType: 'DISABLED' as SlotType, status: 'AVAILABLE' as SlotStatus, locationId: 3 },
  ] as ParkingSlotRecord[],

  vehicles: [
    { id: 1, vehicleNumber: 'KA01AB1234', vehicleType: 'CAR' as SlotType, vehicleModel: 'Hyundai Creta SX', userId: 2, createdAt: hoursFromNow(-400) },
    { id: 2, vehicleNumber: 'KA05MJ8899', vehicleType: 'EV' as SlotType, vehicleModel: 'Tata Nexon EV Empowered', userId: 3, createdAt: hoursFromNow(-360) },
    { id: 3, vehicleNumber: 'MH12DE4567', vehicleType: 'BIKE' as SlotType, vehicleModel: 'Royal Enfield Classic 350', userId: 4, createdAt: hoursFromNow(-300) },
    { id: 4, vehicleNumber: 'KA03NP7721', vehicleType: 'CAR' as SlotType, vehicleModel: 'Honda City ZX', userId: 5, createdAt: hoursFromNow(-200) },
    { id: 5, vehicleNumber: 'DL09CA3344', vehicleType: 'CAR' as SlotType, vehicleModel: 'Maruti Suzuki Grand Vitara', userId: 6, createdAt: hoursFromNow(-150) },
    { id: 6, vehicleNumber: 'KA01EV4004', vehicleType: 'EV' as SlotType, vehicleModel: 'MG ZS EV Exclusive', userId: 2, createdAt: hoursFromNow(-100) },
  ] as VehicleRecord[],

  reservations: [
    {
      id: 1,
      reservationCode: 'RES-2026-8401',
      userId: 2,
      vehicleId: 1,
      parkingSlotId: 2,
      startTime: hoursFromNow(-1),
      endTime: hoursFromNow(2),
      status: 'ACTIVE' as ReservationStatus,
      estimatedAmount: 70,
      createdAt: hoursFromNow(-2),
    },
    {
      id: 2,
      reservationCode: 'RES-2026-8402',
      userId: 3,
      vehicleId: 2,
      parkingSlotId: 7,
      startTime: hoursFromNow(-0.75),
      endTime: hoursFromNow(2.25),
      status: 'ACTIVE' as ReservationStatus,
      estimatedAmount: 55,
      createdAt: hoursFromNow(-1.5),
    },
    {
      id: 3,
      reservationCode: 'RES-2026-8403',
      userId: 4,
      vehicleId: 3,
      parkingSlotId: 10,
      startTime: hoursFromNow(1),
      endTime: hoursFromNow(4),
      status: 'CONFIRMED' as ReservationStatus,
      estimatedAmount: 35,
      createdAt: hoursFromNow(-0.5),
    },
    {
      id: 4,
      reservationCode: 'RES-2026-8404',
      userId: 2,
      vehicleId: 1,
      parkingSlotId: 3,
      startTime: hoursFromNow(0.5),
      endTime: hoursFromNow(3.5),
      status: 'CONFIRMED' as ReservationStatus,
      estimatedAmount: 70,
      createdAt: hoursFromNow(-0.4),
    },
    {
      id: 5,
      reservationCode: 'RES-2026-8405',
      userId: 6,
      vehicleId: 5,
      parkingSlotId: 14,
      startTime: hoursFromNow(-1.5),
      endTime: hoursFromNow(1.5),
      status: 'ACTIVE' as ReservationStatus,
      estimatedAmount: 70,
      createdAt: hoursFromNow(-2),
    },
    {
      id: 6,
      reservationCode: 'RES-2026-8390',
      userId: 2,
      vehicleId: 1,
      parkingSlotId: 1,
      startTime: hoursFromNow(-26),
      endTime: hoursFromNow(-23),
      status: 'COMPLETED' as ReservationStatus,
      estimatedAmount: 70,
      createdAt: hoursFromNow(-27),
    },
    {
      id: 7,
      reservationCode: 'RES-2026-8395',
      userId: 5,
      vehicleId: 4,
      parkingSlotId: 20,
      startTime: hoursFromNow(2),
      endTime: hoursFromNow(4),
      status: 'CONFIRMED' as ReservationStatus,
      estimatedAmount: 50,
      createdAt: hoursFromNow(-0.25),
    },
  ] as ReservationRecord[],

  sessions: [
    { id: 1, reservationId: 1, entryTime: hoursFromNow(-0.9), exitTime: null, duration: null, finalAmount: null, status: 'STARTED' as SessionStatus },
    { id: 2, reservationId: 2, entryTime: hoursFromNow(-0.7), exitTime: null, duration: null, finalAmount: null, status: 'STARTED' as SessionStatus },
    { id: 3, reservationId: 5, entryTime: hoursFromNow(-1.4), exitTime: null, duration: null, finalAmount: null, status: 'STARTED' as SessionStatus },
    { id: 4, reservationId: 6, entryTime: hoursFromNow(-26), exitTime: hoursFromNow(-23), duration: 180, finalAmount: 70, status: 'COMPLETED' as SessionStatus },
  ] as ParkingSessionRecord[],

  payments: [
    { id: 1, reservationId: 6, amount: 70, paymentMethod: 'UPI' as PaymentMethod, paymentStatus: 'COMPLETED' as PaymentStatus, transactionId: 'TXN-UPI-99284102', paymentDate: hoursFromNow(-23) },
    { id: 2, reservationId: 1, amount: 70, paymentMethod: 'CARD' as PaymentMethod, paymentStatus: 'COMPLETED' as PaymentStatus, transactionId: 'TXN-CRD-99284519', paymentDate: hoursFromNow(-1) },
    { id: 3, reservationId: 2, amount: 55, paymentMethod: 'UPI' as PaymentMethod, paymentStatus: 'COMPLETED' as PaymentStatus, transactionId: 'TXN-UPI-99284788', paymentDate: hoursFromNow(-0.75) },
    { id: 4, reservationId: 5, amount: 70, paymentMethod: 'NET_BANKING' as PaymentMethod, paymentStatus: 'COMPLETED' as PaymentStatus, transactionId: 'TXN-NET-99285110', paymentDate: hoursFromNow(-1.5) },
  ] as PaymentRecord[],
};

// ============================================================================
// CORE PARKING SERVICE LOGIC (Fee Calculation & Validation)
// ============================================================================

/**
 * Dynamic Parking Fee Calculation (Section 9)
 * First hour = firstHourRate (e.g. CAR ₹30, BIKE ₹15, EV ₹25)
 * Additional hours = hourlyRate (e.g. CAR ₹20, BIKE ₹10, EV ₹15)
 * Example: 3 hours for CAR = 30 + 20 + 20 = ₹70
 */
function calculateParkingFee(vehicleType: SlotType, startIso: string, endIso: string): { hours: number; amount: number } {
  const startMs = new Date(startIso).getTime();
  const endMs = new Date(endIso).getTime();
  const diffMinutes = Math.max(1, Math.floor((endMs - startMs) / 60000));
  const billableHours = Math.max(1, Math.ceil(diffMinutes / 60));

  const rate = db.parkingRates.find((r) => r.vehicleType === vehicleType) || {
    firstHourRate: 30,
    hourlyRate: 20,
    dailyRate: 350,
  };

  const amount = rate.firstHourRate + Math.max(0, billableHours - 1) * rate.hourlyRate;
  return { hours: billableHours, amount };
}

function enrichReservation(res: ReservationRecord) {
  const user = db.users.find((u) => u.id === res.userId);
  const vehicle = db.vehicles.find((v) => v.id === res.vehicleId);
  const slot = db.slots.find((s) => s.id === res.parkingSlotId);
  const location = slot ? db.locations.find((l) => l.id === slot.locationId) : undefined;
  const session = db.sessions.find((s) => s.reservationId === res.id) || null;
  const payment = db.payments.find((p) => p.reservationId === res.id) || null;

  return {
    ...res,
    userName: user?.name || 'Unknown User',
    userEmail: user?.email || '',
    vehicleNumber: vehicle?.vehicleNumber || 'Unknown',
    vehicleType: vehicle?.vehicleType || 'CAR',
    vehicleModel: vehicle?.vehicleModel || '',
    slotNumber: slot?.slotNumber || 'N/A',
    slotType: slot?.slotType || 'CAR',
    locationId: location?.id || 0,
    locationName: location?.name || 'Unknown Location',
    locationAddress: location?.address || '',
    session,
    payment,
  };
}

// ============================================================================
// AUTHENTICATION & AUTHORIZATION MIDDLEWARE
// ============================================================================

interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return sendError(res, req, 401, 'Unauthorized', 'Missing or invalid Authorization Bearer token');
  }
  const token = authHeader.substring(7);
  const payload = verifyJwt(token);
  if (!payload) {
    return sendError(res, req, 401, 'Unauthorized', 'JWT token has expired or is invalid');
  }
  req.user = payload;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'ADMIN') {
      return sendError(res, req, 403, 'Forbidden', 'Access denied: ADMIN role required');
    }
    next();
  });
}

// ============================================================================
// 1. AUTHENTICATION REST APIs (/api/auth/**)
// ============================================================================

app.post('/api/auth/register', (req: Request, res: Response) => {
  const { name, email, password, phone } = req.body;

  if (!name || String(name).trim().length < 3) {
    return sendError(res, req, 400, 'Bad Request', 'Name is required and must be at least 3 characters');
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(String(email))) {
    return sendError(res, req, 400, 'Bad Request', 'Please provide a valid email address');
  }
  if (!password || String(password).length < 8) {
    return sendError(res, req, 400, 'Bad Request', 'Password is required and must be at least 8 characters');
  }
  const phoneClean = String(phone || '').replace(/[\s-]/g, '').replace(/^\+91/, '');
  if (!/^[6-9]\d{9}$/.test(phoneClean)) {
    return sendError(res, req, 400, 'Bad Request', 'Please provide a valid 10-digit Indian mobile number starting with 6-9');
  }

  const existing = db.users.find((u) => u.email.toLowerCase() === String(email).toLowerCase());
  if (existing) {
    return sendError(res, req, 409, 'Conflict', 'An account with this email already exists');
  }

  const newUser: UserRecord = {
    id: Math.max(0, ...db.users.map((u) => u.id)) + 1,
    name: String(name).trim(),
    email: String(email).toLowerCase().trim(),
    password: hashPassword(String(password)),
    phone: phoneClean,
    role: 'USER',
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.users.push(newUser);

  const token = signJwt({
    sub: newUser.email,
    userId: newUser.id,
    role: newUser.role,
    name: newUser.name,
  });

  const { password: _, ...userWithoutPassword } = newUser;
  return res.status(201).json({
    token,
    type: 'Bearer',
    user: userWithoutPassword,
  });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return sendError(res, req, 400, 'Bad Request', 'Email and password are required');
  }

  const user = db.users.find((u) => u.email.toLowerCase() === String(email).toLowerCase().trim());
  if (!user || !verifyPassword(String(password), user.password)) {
    return sendError(res, req, 401, 'Unauthorized', 'Invalid email or password credentials');
  }

  if (user.status !== 'ACTIVE') {
    return sendError(res, req, 403, 'Forbidden', `Account is currently ${user.status}`);
  }

  const token = signJwt({
    sub: user.email,
    userId: user.id,
    role: user.role,
    name: user.name,
  });

  const { password: _, ...userWithoutPassword } = user;
  return res.status(200).json({
    token,
    type: 'Bearer',
    user: userWithoutPassword,
  });
});

// ============================================================================
// 2. USER PROFILE REST APIs (/api/users/**)
// ============================================================================

app.get('/api/users/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = db.users.find((u) => u.id === req.user!.userId);
  if (!user) return sendError(res, req, 404, 'Not Found', 'User profile not found');
  const { password: _, ...safeUser } = user;
  return res.json(safeUser);
});

app.put('/api/users/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = db.users.find((u) => u.id === req.user!.userId);
  if (!user) return sendError(res, req, 404, 'Not Found', 'User profile not found');

  const { name, phone } = req.body;
  if (name !== undefined) {
    if (String(name).trim().length < 3) {
      return sendError(res, req, 400, 'Bad Request', 'Name must be at least 3 characters');
    }
    user.name = String(name).trim();
  }
  if (phone !== undefined) {
    const phoneClean = String(phone).replace(/[\s-]/g, '').replace(/^\+91/, '');
    if (!/^[6-9]\d{9}$/.test(phoneClean)) {
      return sendError(res, req, 400, 'Bad Request', 'Invalid Indian phone number format');
    }
    user.phone = phoneClean;
  }
  user.updatedAt = new Date().toISOString();
  const { password: _, ...safeUser } = user;
  return res.json(safeUser);
});

// ============================================================================
// 3. VEHICLE REST APIs (/api/vehicles/**)
// ============================================================================

const INDIAN_VEHICLE_REGEX = /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/;

app.get('/api/vehicles', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const vehicles = db.vehicles.filter((v) => v.userId === req.user!.userId);
  return res.json(vehicles);
});

app.post('/api/vehicles', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { vehicleNumber, vehicleType, vehicleModel } = req.body;
  const normalizedNum = String(vehicleNumber || '').toUpperCase().replace(/[\s-]/g, '');

  if (!INDIAN_VEHICLE_REGEX.test(normalizedNum)) {
    return sendError(
      res,
      req,
      400,
      'Bad Request',
      'Invalid Indian vehicle registration format (Expected format e.g. KA01AB1234 or MH12DE4567)'
    );
  }
  if (!['BIKE', 'CAR', 'EV', 'DISABLED'].includes(vehicleType)) {
    return sendError(res, req, 400, 'Bad Request', 'Vehicle type must be BIKE, CAR, EV, or DISABLED');
  }
  if (!vehicleModel || String(vehicleModel).trim().length < 2) {
    return sendError(res, req, 400, 'Bad Request', 'Vehicle model is required');
  }
  if (db.vehicles.some((v) => v.vehicleNumber === normalizedNum)) {
    return sendError(res, req, 409, 'Conflict', 'Vehicle with this registration number is already registered');
  }

  const newVehicle: VehicleRecord = {
    id: Math.max(0, ...db.vehicles.map((v) => v.id)) + 1,
    vehicleNumber: normalizedNum,
    vehicleType,
    vehicleModel: String(vehicleModel).trim(),
    userId: req.user!.userId,
    createdAt: new Date().toISOString(),
  };
  db.vehicles.push(newVehicle);
  return res.status(201).json(newVehicle);
});

app.put('/api/vehicles/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const vehicle = db.vehicles.find((v) => v.id === id);
  if (!vehicle) return sendError(res, req, 404, 'Not Found', 'Vehicle not found');
  if (vehicle.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
    return sendError(res, req, 403, 'Forbidden', 'You can only update your own vehicles');
  }

  const { vehicleNumber, vehicleType, vehicleModel } = req.body;
  if (vehicleNumber) {
    const normalizedNum = String(vehicleNumber).toUpperCase().replace(/[\s-]/g, '');
    if (!INDIAN_VEHICLE_REGEX.test(normalizedNum)) {
      return sendError(res, req, 400, 'Bad Request', 'Invalid Indian vehicle registration format');
    }
    vehicle.vehicleNumber = normalizedNum;
  }
  if (vehicleType && ['BIKE', 'CAR', 'EV', 'DISABLED'].includes(vehicleType)) {
    vehicle.vehicleType = vehicleType;
  }
  if (vehicleModel) {
    vehicle.vehicleModel = String(vehicleModel).trim();
  }
  return res.json(vehicle);
});

app.delete('/api/vehicles/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const index = db.vehicles.findIndex((v) => v.id === id);
  if (index === -1) return sendError(res, req, 404, 'Not Found', 'Vehicle not found');
  if (db.vehicles[index].userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
    return sendError(res, req, 403, 'Forbidden', 'You can only delete your own vehicles');
  }
  const hasActiveRes = db.reservations.some(
    (r) => r.vehicleId === id && ['CONFIRMED', 'ACTIVE'].includes(r.status)
  );
  if (hasActiveRes) {
    return sendError(res, req, 409, 'Conflict', 'Cannot delete vehicle with active or confirmed reservations');
  }
  db.vehicles.splice(index, 1);
  return res.status(200).json({ message: 'Vehicle deleted successfully' });
});

// ============================================================================
// 4. PARKING LOCATIONS, SLOTS & RATES REST APIs (/api/parking/**)
// ============================================================================

app.get('/api/parking/locations', (_req: Request, res: Response) => {
  const enriched = db.locations.map((loc) => {
    const slots = db.slots.filter((s) => s.locationId === loc.id);
    return {
      ...loc,
      totalSlots: slots.length,
      availableSlots: slots.filter((s) => s.status === 'AVAILABLE').length,
      occupiedSlots: slots.filter((s) => s.status === 'OCCUPIED').length,
      reservedSlots: slots.filter((s) => s.status === 'RESERVED').length,
      maintenanceSlots: slots.filter((s) => s.status === 'MAINTENANCE').length,
    };
  });
  return res.json(enriched);
});

app.get('/api/parking/locations/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const loc = db.locations.find((l) => l.id === id);
  if (!loc) return sendError(res, req, 404, 'Not Found', 'Parking location not found');
  const slots = db.slots.filter((s) => s.locationId === loc.id);
  return res.json({
    ...loc,
    totalSlots: slots.length,
    availableSlots: slots.filter((s) => s.status === 'AVAILABLE').length,
    occupiedSlots: slots.filter((s) => s.status === 'OCCUPIED').length,
    reservedSlots: slots.filter((s) => s.status === 'RESERVED').length,
    slots,
  });
});

app.get('/api/parking/slots', (req: Request, res: Response) => {
  const { locationId, slotType, status } = req.query;
  let slots = [...db.slots];
  if (locationId) slots = slots.filter((s) => s.locationId === Number(locationId));
  if (slotType) slots = slots.filter((s) => s.slotType === String(slotType));
  if (status) slots = slots.filter((s) => s.status === String(status));

  const enriched = slots.map((s) => {
    const loc = db.locations.find((l) => l.id === s.locationId);
    return {
      ...s,
      locationName: loc?.name || 'Unknown',
    };
  });
  return res.json(enriched);
});

app.get('/api/parking/slots/available', (req: Request, res: Response) => {
  const { locationId, slotType } = req.query;
  let slots = db.slots.filter((s) => s.status === 'AVAILABLE');
  if (locationId) slots = slots.filter((s) => s.locationId === Number(locationId));
  if (slotType) slots = slots.filter((s) => s.slotType === String(slotType));
  return res.json(slots);
});

app.get('/api/parking/rates', (_req: Request, res: Response) => {
  return res.json(db.parkingRates);
});

// ============================================================================
// 5. RESERVATIONS, CHECK-IN & CHECK-OUT REST APIs (/api/reservations/**)
// ============================================================================

app.post('/api/reservations/estimate', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { vehicleType, startTime, endTime } = req.body;
  if (!vehicleType || !startTime || !endTime) {
    return sendError(res, req, 400, 'Bad Request', 'vehicleType, startTime, and endTime are required');
  }
  const calc = calculateParkingFee(vehicleType as SlotType, startTime, endTime);
  return res.json(calc);
});

app.post('/api/reservations', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { parkingSlotId, vehicleId, startTime, endTime } = req.body;

  // 1. Check whether the slot exists
  const slot = db.slots.find((s) => s.id === Number(parkingSlotId));
  if (!slot) {
    return sendError(res, req, 404, 'Not Found', 'Selected parking slot does not exist');
  }

  // 2. Check whether the slot is AVAILABLE
  if (slot.status !== 'AVAILABLE') {
    return sendError(res, req, 409, 'Conflict', `Parking slot ${slot.slotNumber} is currently ${slot.status}`);
  }

  // 3. Validate vehicle exists and belongs to the authenticated user (Rule 3)
  const vehicle = db.vehicles.find((v) => v.id === Number(vehicleId));
  if (!vehicle) {
    return sendError(res, req, 404, 'Not Found', 'Selected vehicle does not exist');
  }
  if (vehicle.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
    return sendError(res, req, 403, 'Forbidden', 'Vehicle can only be associated with its registered owner');
  }

  // 4. Validate vehicle type against slot type
  if (vehicle.vehicleType !== slot.slotType) {
    return sendError(
      res,
      req,
      400,
      'Bad Request',
      `Vehicle type (${vehicle.vehicleType}) does not match parking slot type (${slot.slotType})`
    );
  }

  // 5. Validate time range
  const startMs = new Date(startTime).getTime();
  const endMs = new Date(endTime).getTime();
  if (isNaN(startMs) || isNaN(endMs)) {
    return sendError(res, req, 400, 'Bad Request', 'Invalid start or end time format');
  }
  if (startMs < Date.now() - 5 * 60 * 1000) {
    return sendError(res, req, 400, 'Bad Request', 'Reservation start time cannot be in the past');
  }
  if (endMs <= startMs) {
    return sendError(res, req, 400, 'Bad Request', 'Reservation end time must be after start time');
  }

  // 6. Check whether the requested time range conflicts with another reservation (Rule 2)
  const hasConflict = db.reservations.some((r) => {
    if (r.parkingSlotId !== slot.id) return false;
    if (!['PENDING', 'CONFIRMED', 'ACTIVE'].includes(r.status)) return false;
    const rStart = new Date(r.startTime).getTime();
    const rEnd = new Date(r.endTime).getTime();
    return startMs < rEnd && endMs > rStart;
  });

  if (hasConflict) {
    return sendError(
      res,
      req,
      409,
      'Conflict',
      `Slot ${slot.slotNumber} already has a conflicting reservation during the requested time window`
    );
  }

  // 7. Calculate estimated parking fee in backend service layer (Rule 12)
  const { amount: estimatedAmount } = calculateParkingFee(slot.slotType, startTime, endTime);

  // 8. Generate unique reservation code & create reservation
  const codeRandom = Math.floor(1000 + Math.random() * 9000);
  const newRes: ReservationRecord = {
    id: Math.max(0, ...db.reservations.map((r) => r.id)) + 1,
    reservationCode: `RES-2026-${codeRandom}`,
    userId: req.user!.userId,
    vehicleId: vehicle.id,
    parkingSlotId: slot.id,
    startTime: new Date(startMs).toISOString(),
    endTime: new Date(endMs).toISOString(),
    status: 'CONFIRMED',
    estimatedAmount,
    createdAt: new Date().toISOString(),
  };

  // 9. Update slot status to RESERVED
  slot.status = 'RESERVED';
  db.reservations.unshift(newRes);

  return res.status(201).json(enrichReservation(newRes));
});

app.get('/api/reservations', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const list =
    req.user!.role === 'ADMIN'
      ? db.reservations
      : db.reservations.filter((r) => r.userId === req.user!.userId);
  return res.json(list.map(enrichReservation));
});

app.get('/api/reservations/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const resRecord = db.reservations.find((r) => r.id === Number(req.params.id));
  if (!resRecord) return sendError(res, req, 404, 'Not Found', 'Reservation not found');
  if (resRecord.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
    return sendError(res, req, 403, 'Forbidden', 'You are not authorized to view this reservation');
  }
  return res.json(enrichReservation(resRecord));
});

app.put('/api/reservations/:id/cancel', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const resRecord = db.reservations.find((r) => r.id === Number(req.params.id));
  if (!resRecord) return sendError(res, req, 404, 'Not Found', 'Reservation not found');

  // Rule 4: A user cannot cancel another user's reservation
  if (resRecord.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
    return sendError(res, req, 403, 'Forbidden', 'You cannot cancel another user’s reservation');
  }

  // Rule 10: A completed reservation cannot be cancelled
  if (resRecord.status === 'COMPLETED') {
    return sendError(res, req, 400, 'Bad Request', 'A completed reservation cannot be cancelled');
  }
  if (resRecord.status === 'ACTIVE') {
    return sendError(res, req, 400, 'Bad Request', 'An active checked-in session cannot be cancelled; please check out instead');
  }
  if (resRecord.status === 'CANCELLED') {
    return sendError(res, req, 400, 'Bad Request', 'Reservation is already cancelled');
  }

  resRecord.status = 'CANCELLED';
  const slot = db.slots.find((s) => s.id === resRecord.parkingSlotId);
  if (slot && slot.status === 'RESERVED') {
    slot.status = 'AVAILABLE';
  }

  return res.json(enrichReservation(resRecord));
});

// CHECK-IN ENDPOINT (Section 10)
app.post('/api/reservations/:id/check-in', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const resRecord = db.reservations.find((r) => r.id === Number(req.params.id));
  if (!resRecord) return sendError(res, req, 404, 'Not Found', 'Reservation does not exist');

  if (resRecord.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
    return sendError(res, req, 403, 'Forbidden', 'Reservation does not belong to the current user');
  }
  if (resRecord.status !== 'CONFIRMED') {
    return sendError(res, req, 400, 'Bad Request', `Cannot check in: reservation status is ${resRecord.status}`);
  }

  // Rule 9: A reservation cannot be checked in after it has expired
  if (new Date(resRecord.endTime).getTime() < Date.now()) {
    resRecord.status = 'EXPIRED';
    const expiredSlot = db.slots.find((s) => s.id === resRecord.parkingSlotId);
    if (expiredSlot && expiredSlot.status === 'RESERVED') expiredSlot.status = 'AVAILABLE';
    return sendError(res, req, 400, 'Bad Request', 'Reservation has expired and cannot be checked in');
  }

  const slot = db.slots.find((s) => s.id === resRecord.parkingSlotId);
  if (!slot) return sendError(res, req, 404, 'Not Found', 'Assigned parking slot not found');

  // Transition states: Reservation -> ACTIVE, Slot -> OCCUPIED, ParkingSession -> STARTED
  resRecord.status = 'ACTIVE';
  slot.status = 'OCCUPIED';

  const newSession: ParkingSessionRecord = {
    id: Math.max(0, ...db.sessions.map((s) => s.id)) + 1,
    reservationId: resRecord.id,
    entryTime: new Date().toISOString(),
    exitTime: null,
    duration: null,
    finalAmount: null,
    status: 'STARTED',
  };
  db.sessions.push(newSession);

  return res.json(enrichReservation(resRecord));
});

// CHECK-OUT ENDPOINT (Section 10)
app.post('/api/reservations/:id/check-out', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const resRecord = db.reservations.find((r) => r.id === Number(req.params.id));
  if (!resRecord) return sendError(res, req, 404, 'Not Found', 'Reservation does not exist');

  if (resRecord.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
    return sendError(res, req, 403, 'Forbidden', 'Reservation does not belong to the current user');
  }
  if (resRecord.status !== 'ACTIVE') {
    return sendError(res, req, 400, 'Bad Request', 'Only ACTIVE checked-in reservations can be checked out');
  }

  const slot = db.slots.find((s) => s.id === resRecord.parkingSlotId);
  const session = db.sessions.find((s) => s.reservationId === resRecord.id);
  const exitIso = new Date().toISOString();
  const entryIso = session ? session.entryTime : resRecord.startTime;

  const durationMinutes = Math.max(
    1,
    Math.ceil((new Date(exitIso).getTime() - new Date(entryIso).getTime()) / 60000)
  );
  const { amount: calculatedAmount } = calculateParkingFee(
    slot?.slotType || 'CAR',
    entryIso,
    exitIso
  );
  const finalAmount = Math.max(resRecord.estimatedAmount, calculatedAmount);

  // Transition states: Reservation -> COMPLETED, Slot -> AVAILABLE (Rule 11), Session -> COMPLETED
  resRecord.status = 'COMPLETED';
  if (slot) slot.status = 'AVAILABLE';

  if (session) {
    session.exitTime = exitIso;
    session.duration = durationMinutes;
    session.finalAmount = finalAmount;
    session.status = 'COMPLETED';
  }

  return res.json(enrichReservation(resRecord));
});

// ============================================================================
// 6. PAYMENTS REST APIs (/api/payments/**)
// ============================================================================

app.post('/api/payments', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { reservationId, paymentMethod } = req.body;
  const resRecord = db.reservations.find((r) => r.id === Number(reservationId));
  if (!resRecord) return sendError(res, req, 404, 'Not Found', 'Reservation not found');

  if (resRecord.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
    return sendError(res, req, 403, 'Forbidden', 'Unauthorized payment attempt');
  }

  const existingPayment = db.payments.find(
    (p) => p.reservationId === resRecord.id && p.paymentStatus === 'COMPLETED'
  );
  if (existingPayment) {
    return sendError(res, req, 409, 'Conflict', 'Payment has already been completed for this reservation');
  }

  const session = db.sessions.find((s) => s.reservationId === resRecord.id);
  const amount = session?.finalAmount ?? resRecord.estimatedAmount;
  const method: PaymentMethod = ['UPI', 'CARD', 'NET_BANKING', 'WALLET', 'CASH'].includes(paymentMethod)
    ? paymentMethod
    : 'UPI';

  const newPayment: PaymentRecord = {
    id: Math.max(0, ...db.payments.map((p) => p.id)) + 1,
    reservationId: resRecord.id,
    amount,
    paymentMethod: method,
    paymentStatus: 'COMPLETED',
    transactionId: `TXN-${method.slice(0, 3)}-${Math.floor(10000000 + Math.random() * 90000000)}`,
    paymentDate: new Date().toISOString(),
  };

  db.payments.unshift(newPayment);
  return res.status(201).json(newPayment);
});

app.get('/api/payments/history', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const payments = db.payments
    .map((p) => {
      const reservation = db.reservations.find((r) => r.id === p.reservationId);
      const slot = reservation ? db.slots.find((s) => s.id === reservation.parkingSlotId) : undefined;
      const loc = slot ? db.locations.find((l) => l.id === slot.locationId) : undefined;
      const user = reservation ? db.users.find((u) => u.id === reservation.userId) : undefined;
      return {
        ...p,
        reservationCode: reservation?.reservationCode || 'N/A',
        userId: reservation?.userId || 0,
        userName: user?.name || 'Unknown',
        slotNumber: slot?.slotNumber || 'N/A',
        locationName: loc?.name || 'Unknown',
      };
    })
    .filter((p) => req.user!.role === 'ADMIN' || p.userId === req.user!.userId);

  return res.json(payments);
});

// ============================================================================
// 7. ADMIN MANAGEMENT & DASHBOARD REST APIs (/api/admin/**)
// ============================================================================

app.post('/api/admin/locations', requireAdmin, (req: Request, res: Response) => {
  const { name, address, latitude, longitude, openingTime, closingTime, status } = req.body;
  if (!name || !address) {
    return sendError(res, req, 400, 'Bad Request', 'Location name and address are required');
  }
  const newLoc: ParkingLocationRecord = {
    id: Math.max(0, ...db.locations.map((l) => l.id)) + 1,
    name: String(name).trim(),
    address: String(address).trim(),
    latitude: Number(latitude) || 12.9716,
    longitude: Number(longitude) || 77.5946,
    totalSlots: 0,
    openingTime: openingTime || '06:00',
    closingTime: closingTime || '23:00',
    status: status || 'ACTIVE',
  };
  db.locations.push(newLoc);
  return res.status(201).json(newLoc);
});

app.put('/api/admin/locations/:id', requireAdmin, (req: Request, res: Response) => {
  const loc = db.locations.find((l) => l.id === Number(req.params.id));
  if (!loc) return sendError(res, req, 404, 'Not Found', 'Location not found');
  const { name, address, latitude, longitude, openingTime, closingTime, status } = req.body;
  if (name) loc.name = String(name).trim();
  if (address) loc.address = String(address).trim();
  if (latitude !== undefined) loc.latitude = Number(latitude);
  if (longitude !== undefined) loc.longitude = Number(longitude);
  if (openingTime) loc.openingTime = openingTime;
  if (closingTime) loc.closingTime = closingTime;
  if (status) loc.status = status;
  return res.json(loc);
});

app.delete('/api/admin/locations/:id', requireAdmin, (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const idx = db.locations.findIndex((l) => l.id === id);
  if (idx === -1) return sendError(res, req, 404, 'Not Found', 'Location not found');
  db.slots = db.slots.filter((s) => s.locationId !== id);
  db.locations.splice(idx, 1);
  return res.json({ message: 'Location and associated slots deleted successfully' });
});

app.post('/api/admin/slots', requireAdmin, (req: Request, res: Response) => {
  const { slotNumber, slotType, status, locationId } = req.body;
  if (!slotNumber || !slotType || !locationId) {
    return sendError(res, req, 400, 'Bad Request', 'slotNumber, slotType, and locationId are required');
  }
  const exists = db.slots.some(
    (s) => s.locationId === Number(locationId) && s.slotNumber.toUpperCase() === String(slotNumber).toUpperCase().trim()
  );
  if (exists) {
    return sendError(res, req, 409, 'Conflict', `Slot ${slotNumber} already exists in this location`);
  }
  const newSlot: ParkingSlotRecord = {
    id: Math.max(0, ...db.slots.map((s) => s.id)) + 1,
    slotNumber: String(slotNumber).toUpperCase().trim(),
    slotType,
    status: status || 'AVAILABLE',
    locationId: Number(locationId),
  };
  db.slots.push(newSlot);
  return res.status(201).json(newSlot);
});

app.put('/api/admin/slots/:id', requireAdmin, (req: Request, res: Response) => {
  const slot = db.slots.find((s) => s.id === Number(req.params.id));
  if (!slot) return sendError(res, req, 404, 'Not Found', 'Parking slot not found');
  const { slotNumber, slotType, status } = req.body;
  if (slotNumber) slot.slotNumber = String(slotNumber).toUpperCase().trim();
  if (slotType) slot.slotType = slotType;
  if (status) slot.status = status;
  return res.json(slot);
});

app.delete('/api/admin/slots/:id', requireAdmin, (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const idx = db.slots.findIndex((s) => s.id === id);
  if (idx === -1) return sendError(res, req, 404, 'Not Found', 'Parking slot not found');
  db.slots.splice(idx, 1);
  return res.json({ message: 'Parking slot deleted successfully' });
});

app.put('/api/admin/rates/:id', requireAdmin, (req: Request, res: Response) => {
  const rate = db.parkingRates.find((r) => r.id === Number(req.params.id));
  if (!rate) return sendError(res, req, 404, 'Not Found', 'Parking rate record not found');
  const { firstHourRate, hourlyRate, dailyRate, status } = req.body;
  if (firstHourRate !== undefined) rate.firstHourRate = Number(firstHourRate);
  if (hourlyRate !== undefined) rate.hourlyRate = Number(hourlyRate);
  if (dailyRate !== undefined) rate.dailyRate = Number(dailyRate);
  if (status) rate.status = status;
  rate.effectiveFrom = new Date().toISOString().slice(0, 10);
  return res.json(rate);
});

app.get('/api/admin/users', requireAdmin, (_req: Request, res: Response) => {
  return res.json(
    db.users.map(({ password: _, ...u }) => ({
      ...u,
      vehicleCount: db.vehicles.filter((v) => v.userId === u.id).length,
      reservationCount: db.reservations.filter((r) => r.userId === u.id).length,
    }))
  );
});

app.put('/api/admin/users/:id/status', requireAdmin, (req: Request, res: Response) => {
  const user = db.users.find((u) => u.id === Number(req.params.id));
  if (!user) return sendError(res, req, 404, 'Not Found', 'User not found');
  const { status } = req.body;
  if (['ACTIVE', 'INACTIVE', 'SUSPENDED'].includes(status)) {
    user.status = status;
    user.updatedAt = new Date().toISOString();
  }
  const { password: _, ...safeUser } = user;
  return res.json(safeUser);
});

app.get('/api/admin/vehicles', requireAdmin, (_req: Request, res: Response) => {
  return res.json(
    db.vehicles.map((v) => {
      const owner = db.users.find((u) => u.id === v.userId);
      return {
        ...v,
        ownerName: owner?.name || 'Unknown',
        ownerEmail: owner?.email || '',
      };
    })
  );
});

app.get('/api/admin/reservations', requireAdmin, (_req: Request, res: Response) => {
  return res.json(db.reservations.map(enrichReservation));
});

app.put('/api/admin/reservations/:id/status', requireAdmin, (req: Request, res: Response) => {
  const resRecord = db.reservations.find((r) => r.id === Number(req.params.id));
  if (!resRecord) return sendError(res, req, 404, 'Not Found', 'Reservation not found');
  const { status } = req.body;
  if (['PENDING', 'CONFIRMED', 'ACTIVE', 'COMPLETED', 'CANCELLED', 'EXPIRED'].includes(status)) {
    resRecord.status = status;
    const slot = db.slots.find((s) => s.id === resRecord.parkingSlotId);
    if (slot) {
      if (status === 'ACTIVE') slot.status = 'OCCUPIED';
      else if (status === 'CONFIRMED') slot.status = 'RESERVED';
      else if (['COMPLETED', 'CANCELLED', 'EXPIRED'].includes(status)) slot.status = 'AVAILABLE';
    }
  }
  return res.json(enrichReservation(resRecord));
});

app.get('/api/admin/dashboard/statistics', requireAdmin, (_req: Request, res: Response) => {
  const totalUsers = db.users.filter((u) => u.role === 'USER').length;
  const totalSlots = db.slots.length;
  const availableSlots = db.slots.filter((s) => s.status === 'AVAILABLE').length;
  const occupiedSlots = db.slots.filter((s) => s.status === 'OCCUPIED').length;
  const reservedSlots = db.slots.filter((s) => s.status === 'RESERVED').length;
  const maintenanceSlots = db.slots.filter((s) => s.status === 'MAINTENANCE').length;
  const activeReservations = db.reservations.filter((r) => ['CONFIRMED', 'ACTIVE'].includes(r.status)).length;

  const completedPayments = db.payments.filter((p) => p.paymentStatus === 'COMPLETED');
  const todaysRevenue = completedPayments.reduce((sum, p) => sum + p.amount, 0);
  const monthlyRevenue = todaysRevenue + 14850; // Includes historical monthly baseline

  const vehicleDistribution = ['CAR', 'EV', 'BIKE', 'DISABLED'].map((type) => ({
    name: type,
    value: db.slots.filter((s) => s.slotType === type).length,
  }));

  const reservationsPerDay = [
    { day: 'Mon', count: 14 },
    { day: 'Tue', count: 19 },
    { day: 'Wed', count: 17 },
    { day: 'Thu', count: 23 },
    { day: 'Fri', count: 28 },
    { day: 'Sat', count: 34 },
    { day: 'Sun', count: db.reservations.length + 18 },
  ];

  return res.json({
    totalUsers,
    totalSlots,
    availableSlots,
    occupiedSlots,
    reservedSlots,
    maintenanceSlots,
    activeReservations,
    todaysRevenue,
    monthlyRevenue,
    vehicleDistribution,
    reservationsPerDay,
  });
});

app.get('/api/admin/dashboard/revenue', requireAdmin, (_req: Request, res: Response) => {
  const completedPayments = db.payments.filter((p) => p.paymentStatus === 'COMPLETED');
  const currentTotal = completedPayments.reduce((sum, p) => sum + p.amount, 0);

  const dailyRevenue = [
    { date: '20 Sep', revenue: 1840, transactions: 26 },
    { date: '21 Sep', revenue: 2190, transactions: 31 },
    { date: '22 Sep', revenue: 1950, transactions: 28 },
    { date: '23 Sep', revenue: 2480, transactions: 35 },
    { date: '24 Sep', revenue: 2720, transactions: 39 },
    { date: '25 Sep', revenue: 3110, transactions: 44 },
    { date: 'Today', revenue: currentTotal + 1250, transactions: completedPayments.length + 16 },
  ];

  return res.json({
    todaysRevenue: currentTotal,
    weeklyRevenue: dailyRevenue.reduce((s, d) => s + d.revenue, 0),
    monthlyRevenue: currentTotal + 14850,
    dailyRevenue,
  });
});

app.get('/api/admin/dashboard/occupancy', requireAdmin, (_req: Request, res: Response) => {
  const byLocation = db.locations.map((loc) => {
    const slots = db.slots.filter((s) => s.locationId === loc.id);
    return {
      locationName: loc.name,
      AVAILABLE: slots.filter((s) => s.status === 'AVAILABLE').length,
      RESERVED: slots.filter((s) => s.status === 'RESERVED').length,
      OCCUPIED: slots.filter((s) => s.status === 'OCCUPIED').length,
      MAINTENANCE: slots.filter((s) => s.status === 'MAINTENANCE').length,
    };
  });

  return res.json({
    byLocation,
    summary: [
      { status: 'AVAILABLE', count: db.slots.filter((s) => s.status === 'AVAILABLE').length },
      { status: 'RESERVED', count: db.slots.filter((s) => s.status === 'RESERVED').length },
      { status: 'OCCUPIED', count: db.slots.filter((s) => s.status === 'OCCUPIED').length },
      { status: 'MAINTENANCE', count: db.slots.filter((s) => s.status === 'MAINTENANCE').length },
    ],
  });
});

// ============================================================================
// 8. JAVA SPRING BOOT PHASE 1–3 BLUEPRINT EXPLORER API
// ============================================================================

app.get('/api/java-blueprint/files', (_req: Request, res: Response) => {
  const filesToRead = [
    // PHASE 1: Backend Project & Database Configuration
    {
      path: 'smart-parking-backend/pom.xml',
      title: 'pom.xml',
      phase: 1,
      language: 'xml',
      description: 'Maven project descriptor with Spring Boot 3.3.4, Spring Data JPA, Spring Security, JJWT 0.12.6, MySQL Connector/J, Bean Validation, and OpenAPI Swagger UI.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/SmartParkingApplication.java',
      title: 'SmartParkingApplication.java',
      phase: 1,
      language: 'java',
      description: 'Main Spring Boot entry point annotated with @SpringBootApplication and @EnableJpaAuditing.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/config/CorsConfig.java',
      title: 'CorsConfig.java',
      phase: 1,
      language: 'java',
      description: 'Global CORS configuration allowing React + Vite frontend origins and Authorization headers.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/config/OpenApiConfig.java',
      title: 'OpenApiConfig.java',
      phase: 1,
      language: 'java',
      description: 'Swagger / OpenAPI 3 configuration with Bearer JWT authentication security scheme.',
    },
    {
      path: 'smart-parking-backend/src/main/resources/application.properties',
      title: 'application.properties',
      phase: 1,
      language: 'properties',
      description: 'Externalized Spring Boot configuration using DB_URL, DB_USERNAME, DB_PASSWORD, and JWT_SECRET environment variables.',
    },
    {
      path: 'smart-parking-backend/src/main/resources/schema.sql',
      title: 'schema.sql',
      phase: 1,
      language: 'sql',
      description: 'MySQL 8 relational schema defining all 8 core tables, foreign keys, check constraints, and composite indexes.',
    },
    {
      path: 'smart-parking-backend/src/main/resources/data.sql',
      title: 'data.sql',
      phase: 1,
      language: 'sql',
      description: 'Database seed script creating default Admin (admin@smartparking.com / Admin@123), 5 users, 3 locations, 24 parking slots, 5 vehicles, and sample reservations.',
    },

    // PHASE 2: JPA Entities, Enums & Relationships
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/entity/User.java',
      title: 'User.java',
      phase: 2,
      language: 'java',
      description: 'User JPA Entity mapped to users table with @OneToMany relationships to Vehicle and Reservation.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/entity/Vehicle.java',
      title: 'Vehicle.java',
      phase: 2,
      language: 'java',
      description: 'Vehicle JPA Entity mapped to vehicles table with @ManyToOne relationship to User and @OneToMany to Reservation.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/entity/ParkingLocation.java',
      title: 'ParkingLocation.java',
      phase: 2,
      language: 'java',
      description: 'ParkingLocation JPA Entity mapped to parking_locations table with @OneToMany relationship to ParkingSlot.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/entity/ParkingSlot.java',
      title: 'ParkingSlot.java',
      phase: 2,
      language: 'java',
      description: 'ParkingSlot JPA Entity mapped to parking_slots table with composite unique constraint (location_id, slot_number).',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/entity/ParkingRate.java',
      title: 'ParkingRate.java',
      phase: 2,
      language: 'java',
      description: 'ParkingRate JPA Entity storing dynamic firstHourRate, hourlyRate, and dailyRate per SlotType.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/entity/Reservation.java',
      title: 'Reservation.java',
      phase: 2,
      language: 'java',
      description: 'Reservation JPA Entity linking User, Vehicle, ParkingSlot, ParkingSession (@OneToOne), and Payment (@OneToOne).',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/entity/ParkingSession.java',
      title: 'ParkingSession.java',
      phase: 2,
      language: 'java',
      description: 'ParkingSession JPA Entity tracking physical gate check-in entryTime, check-out exitTime, duration, and finalAmount.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/entity/Payment.java',
      title: 'Payment.java',
      phase: 2,
      language: 'java',
      description: 'Payment JPA Entity storing transactionId, amount, paymentMethod, and paymentStatus.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/entity/Role.java',
      title: 'Role.java (Enum)',
      phase: 2,
      language: 'java',
      description: 'RBAC Role enum (USER, ADMIN).',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/entity/SlotType.java',
      title: 'SlotType.java (Enum)',
      phase: 2,
      language: 'java',
      description: 'Slot and vehicle type enum (BIKE, CAR, EV, DISABLED).',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/entity/SlotStatus.java',
      title: 'SlotStatus.java (Enum)',
      phase: 2,
      language: 'java',
      description: 'Parking slot operational status enum (AVAILABLE, RESERVED, OCCUPIED, MAINTENANCE).',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/entity/ReservationStatus.java',
      title: 'ReservationStatus.java (Enum)',
      phase: 2,
      language: 'java',
      description: 'Reservation lifecycle status enum (PENDING, CONFIRMED, ACTIVE, COMPLETED, CANCELLED, EXPIRED).',
    },

    // PHASE 3: Spring Data JPA Repositories
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/repository/UserRepository.java',
      title: 'UserRepository.java',
      phase: 3,
      language: 'java',
      description: 'Spring Data JPA Repository for User lookup by email and role counting.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/repository/VehicleRepository.java',
      title: 'VehicleRepository.java',
      phase: 3,
      language: 'java',
      description: 'Spring Data JPA Repository for owner-scoped Vehicle queries and registration uniqueness checks.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/repository/ParkingLocationRepository.java',
      title: 'ParkingLocationRepository.java',
      phase: 3,
      language: 'java',
      description: 'Spring Data JPA Repository for active ParkingLocation retrieval.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/repository/ParkingSlotRepository.java',
      title: 'ParkingSlotRepository.java',
      phase: 3,
      language: 'java',
      description: 'Spring Data JPA Repository for filtering slots by location, type, and availability status.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/repository/ParkingRateRepository.java',
      title: 'ParkingRateRepository.java',
      phase: 3,
      language: 'java',
      description: 'Spring Data JPA Repository for fetching dynamic pricing rates by SlotType.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/repository/ReservationRepository.java',
      title: 'ReservationRepository.java',
      phase: 3,
      language: 'java',
      description: 'Spring Data JPA Repository with custom @Query existsConflictingReservation to prevent double booking.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/repository/ParkingSessionRepository.java',
      title: 'ParkingSessionRepository.java',
      phase: 3,
      language: 'java',
      description: 'Spring Data JPA Repository for check-in/check-out ParkingSession tracking.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/repository/PaymentRepository.java',
      title: 'PaymentRepository.java',
      phase: 3,
      language: 'java',
      description: 'Spring Data JPA Repository with custom @Query calculateRevenueBetween for Admin financial analytics.',
    },

    // PHASE 4: DTOs, Mappers, Services & Core Parking Business Logic
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/dto/AuthDtos.java',
      title: 'AuthDtos.java',
      phase: 4,
      language: 'java',
      description: 'Bean Validation DTOs for LoginRequest, RegisterRequest, UserDto, and AuthResponse.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/dto/ParkingDtos.java',
      title: 'ParkingDtos.java',
      phase: 4,
      language: 'java',
      description: 'Bean Validation DTOs for VehicleDto, FeeEstimateRequest, CreateReservationRequest, and ReservationResponseDto.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/mapper/EntityMapper.java',
      title: 'EntityMapper.java',
      phase: 4,
      language: 'java',
      description: 'Component mapping JPA Entities to clean API Response DTOs without exposing password hashes.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/service/ParkingFeeService.java',
      title: 'ParkingFeeService.java',
      phase: 4,
      language: 'java',
      description: 'Dynamic Parking Fee Calculation Service (firstHourRate + additionalHours * hourlyRate).',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/service/ReservationService.java',
      title: 'ReservationService.java',
      phase: 4,
      language: 'java',
      description: 'Transactional Reservation Service enforcing all 12 business rules, conflict checks, Check-In, and Check-Out.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/service/PaymentService.java',
      title: 'PaymentService.java',
      phase: 4,
      language: 'java',
      description: 'Payment Processing Service generating unique transaction IDs and storing payment records.',
    },

    // PHASE 5: Authentication & JWT Security
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/security/JwtTokenProvider.java',
      title: 'JwtTokenProvider.java',
      phase: 5,
      language: 'java',
      description: 'JWT Token Provider signing and verifying HMAC-SHA256 tokens with userId and role claims.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/security/JwtAuthenticationFilter.java',
      title: 'JwtAuthenticationFilter.java',
      phase: 5,
      language: 'java',
      description: 'OncePerRequestFilter validating Authorization Bearer tokens and populating SecurityContextHolder.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/security/SecurityConfig.java',
      title: 'SecurityConfig.java',
      phase: 5,
      language: 'java',
      description: 'Spring Security 6 FilterChain with BCryptPasswordEncoder and ROLE_USER / ROLE_ADMIN authorization.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/service/AuthService.java',
      title: 'AuthService.java',
      phase: 5,
      language: 'java',
      description: 'Authentication Service hashing passwords with BCrypt and issuing JWT tokens on login/register.',
    },

    // PHASE 6: REST Controllers & OpenAPI Docs
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/controller/AuthController.java',
      title: 'AuthController.java',
      phase: 6,
      language: 'java',
      description: 'REST Controller for POST /api/auth/register and POST /api/auth/login.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/controller/ParkingController.java',
      title: 'ParkingController.java',
      phase: 6,
      language: 'java',
      description: 'REST Controller for /api/parking/locations, /api/parking/slots, /api/parking/rates, and /api/vehicles.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/controller/ReservationController.java',
      title: 'ReservationController.java',
      phase: 6,
      language: 'java',
      description: 'REST Controller for reservation creation, fee estimation, check-in, check-out, cancellation, and payments.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/controller/AdminController.java',
      title: 'AdminController.java',
      phase: 6,
      language: 'java',
      description: 'RBAC-protected @PreAuthorize("hasRole(\'ADMIN\')") controller for Admin Console & Analytics.',
    },

    // PHASE 7: React + Vite Frontend Architecture
    {
      path: 'src/App.tsx',
      title: 'App.tsx',
      phase: 7,
      language: 'tsx',
      description: 'Main application shell with role-based navigation, Live Deck, Auth view, User Portal, and Admin Console.',
    },
    {
      path: 'src/components/ParkingSlotMap.tsx',
      title: 'ParkingSlotMap.tsx',
      phase: 7,
      language: 'tsx',
      description: 'Interactive visual parking bay grid displaying Car, EV, Bike, and Accessible zones with real-time status colors.',
    },

    // PHASE 8: Frontend-to-Backend API Integration
    {
      path: 'src/services/api.ts',
      title: 'api.ts',
      phase: 8,
      language: 'typescript',
      description: 'Typed REST API service layer attaching Bearer JWT tokens and communicating exclusively with /api/** endpoints.',
    },
    {
      path: 'src/context/AuthContext.tsx',
      title: 'AuthContext.tsx',
      phase: 8,
      language: 'tsx',
      description: 'React Context managing JWT persistence, user session hydration, login, registration, and logout.',
    },

    // PHASE 9: User & Admin Analytics Dashboards
    {
      path: 'src/pages/UserPortal.tsx',
      title: 'UserPortal.tsx',
      phase: 9,
      language: 'tsx',
      description: 'Complete User Portal for slot search, fee estimation, reservation booking, gate check-in/out, and receipts.',
    },
    {
      path: 'src/pages/AdminPortal.tsx',
      title: 'AdminPortal.tsx',
      phase: 9,
      language: 'tsx',
      description: 'Complete Admin Console with Recharts revenue/occupancy analytics, slot CRUD, rate editor, and user management.',
    },

    // PHASE 10: JUnit 5 & Mockito Testing Suite
    {
      path: 'smart-parking-backend/src/test/java/com/smartparking/service/ParkingFeeServiceTest.java',
      title: 'ParkingFeeServiceTest.java',
      phase: 10,
      language: 'java',
      description: 'JUnit 5 + Mockito unit tests verifying dynamic first-hour and additional-hour fee calculation.',
    },
    {
      path: 'smart-parking-backend/src/test/java/com/smartparking/service/ReservationServiceTest.java',
      title: 'ReservationServiceTest.java',
      phase: 10,
      language: 'java',
      description: 'JUnit 5 + Mockito unit tests verifying maintenance slot blocking and unauthorized cancellation prevention.',
    },

    // PHASE 11: Global Error Handling & Hardening
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/exception/GlobalExceptionHandler.java',
      title: 'GlobalExceptionHandler.java',
      phase: 11,
      language: 'java',
      description: '@RestControllerAdvice returning standardized JSON error payloads for 400, 404, 409, and 500 exceptions.',
    },
    {
      path: 'smart-parking-backend/src/main/java/com/smartparking/exception/ConflictException.java',
      title: 'ConflictException.java',
      phase: 11,
      language: 'java',
      description: 'Domain exception mapped to HTTP 409 Conflict for double-booking and duplicate vehicle registrations.',
    },

    // PHASE 12: Final UI Polish & Documentation
    {
      path: 'smart-parking-backend/README.md',
      title: 'README.md',
      phase: 12,
      language: 'markdown',
      description: 'Comprehensive academic & engineering project documentation, architecture overview, and local execution guide.',
    },
  ];

  const loaded = filesToRead.map((item) => {
    const absPath = path.resolve(process.cwd(), item.path);
    let content = '';
    try {
      content = fs.readFileSync(absPath, 'utf-8');
    } catch {
      content = '// File not found';
    }
    return { ...item, content };
  });

  return res.json(loaded);
});

// ============================================================================
// VITE DEV SERVER / STATIC PROD ASSETS MOUNTING
// ============================================================================

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Parking Management System running on http://localhost:${PORT}`);
  });
}

startServer();
