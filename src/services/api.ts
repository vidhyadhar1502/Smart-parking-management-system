export type Role = 'USER' | 'ADMIN';
export type SlotType = 'BIKE' | 'CAR' | 'EV' | 'DISABLED';
export type SlotStatus = 'AVAILABLE' | 'RESERVED' | 'OCCUPIED' | 'MAINTENANCE';
export type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED';
export type PaymentMethod = 'UPI' | 'CARD' | 'NET_BANKING' | 'WALLET' | 'CASH';

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: Role;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  createdAt: string;
  updatedAt: string;
  vehicleCount?: number;
  reservationCount?: number;
}

export interface Vehicle {
  id: number;
  vehicleNumber: string;
  vehicleType: SlotType;
  vehicleModel: string;
  userId: number;
  createdAt: string;
  ownerName?: string;
  ownerEmail?: string;
}

export interface ParkingLocation {
  id: number;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  totalSlots: number;
  availableSlots?: number;
  occupiedSlots?: number;
  reservedSlots?: number;
  maintenanceSlots?: number;
  openingTime: string;
  closingTime: string;
  status: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE';
}

export interface ParkingSlot {
  id: number;
  slotNumber: string;
  slotType: SlotType;
  status: SlotStatus;
  locationId: number;
  locationName?: string;
}

export interface ParkingRate {
  id: number;
  vehicleType: SlotType;
  firstHourRate: number;
  hourlyRate: number;
  dailyRate: number;
  effectiveFrom: string;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface ParkingSession {
  id: number;
  reservationId: number;
  entryTime: string;
  exitTime: string | null;
  duration: number | null;
  finalAmount: number | null;
  status: 'STARTED' | 'COMPLETED';
}

export interface Payment {
  id: number;
  reservationId: number;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  transactionId: string;
  paymentDate: string;
  reservationCode?: string;
  userName?: string;
  slotNumber?: string;
  locationName?: string;
}

export interface Reservation {
  id: number;
  reservationCode: string;
  userId: number;
  userName: string;
  userEmail: string;
  vehicleId: number;
  vehicleNumber: string;
  vehicleType: SlotType;
  vehicleModel: string;
  parkingSlotId: number;
  slotNumber: string;
  slotType: SlotType;
  locationId: number;
  locationName: string;
  locationAddress: string;
  startTime: string;
  endTime: string;
  status: ReservationStatus;
  estimatedAmount: number;
  createdAt: string;
  session: ParkingSession | null;
  payment: Payment | null;
}

export interface JavaBlueprintFile {
  path: string;
  title: string;
  phase?: number;
  language: string;
  description: string;
  content: string;
}

function getPrimaryApiBase(): string {
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  if (!envUrl || typeof window === 'undefined') {
    return '/api';
  }
  const isBrowserLocal =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  // If running in cloud preview (e.g., *.run.app) and env points to localhost, always use relative '/api'
  if (!isBrowserLocal && (envUrl.includes('localhost') || envUrl.includes('127.0.0.1'))) {
    return '/api';
  }
  const trimmed = envUrl.replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

const API_BASE = getPrimaryApiBase();

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('smartparking_jwt');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (networkError) {
    // Fallback to same-origin '/api' if custom VITE_API_BASE_URL is unreachable
    if (API_BASE !== '/api') {
      response = await fetch(`/api${endpoint}`, {
        ...options,
        headers,
      });
    } else {
      throw networkError;
    }
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const errorMessage =
      data?.message || data?.error || `Request failed with HTTP status ${response.status}`;
    throw new Error(errorMessage);
  }
  return data as T;
}

export const authApi = {
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (payload: { name: string; email: string; password: string; phone: string }) =>
    request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const userApi = {
  getProfile: () => request<User>('/users/profile'),
  updateProfile: (payload: { name: string; phone: string }) =>
    request<User>('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};

export const vehicleApi = {
  getAll: () => request<Vehicle[]>('/vehicles'),
  create: (payload: { vehicleNumber: string; vehicleType: SlotType; vehicleModel: string }) =>
    request<Vehicle>('/vehicles', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: Partial<Vehicle>) =>
    request<Vehicle>(`/vehicles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) =>
    request<{ message: string }>(`/vehicles/${id}`, {
      method: 'DELETE',
    }),
};

export const parkingApi = {
  getLocations: () => request<ParkingLocation[]>('/parking/locations'),
  getLocationById: (id: number) =>
    request<ParkingLocation & { slots: ParkingSlot[] }>(`/parking/locations/${id}`),
  getSlots: (params?: { locationId?: number; slotType?: string; status?: string }) => {
    const search = new URLSearchParams();
    if (params?.locationId) search.set('locationId', String(params.locationId));
    if (params?.slotType) search.set('slotType', params.slotType);
    if (params?.status) search.set('status', params.status);
    const qs = search.toString();
    return request<ParkingSlot[]>(`/parking/slots${qs ? `?${qs}` : ''}`);
  },
  getRates: () => request<ParkingRate[]>('/parking/rates'),
};

export const reservationApi = {
  estimateFee: (payload: { vehicleType: SlotType; startTime: string; endTime: string }) =>
    request<{ hours: number; amount: number }>('/reservations/estimate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  create: (payload: {
    parkingSlotId: number;
    vehicleId: number;
    startTime: string;
    endTime: string;
  }) =>
    request<Reservation>('/reservations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAll: () => request<Reservation[]>('/reservations'),
  getById: (id: number) => request<Reservation>(`/reservations/${id}`),
  cancel: (id: number) =>
    request<Reservation>(`/reservations/${id}/cancel`, {
      method: 'PUT',
    }),
  checkIn: (id: number) =>
    request<Reservation>(`/reservations/${id}/check-in`, {
      method: 'POST',
    }),
  checkOut: (id: number) =>
    request<Reservation>(`/reservations/${id}/check-out`, {
      method: 'POST',
    }),
};

export const paymentApi = {
  create: (payload: { reservationId: number; paymentMethod: PaymentMethod }) =>
    request<Payment>('/payments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getHistory: () => request<Payment[]>('/payments/history'),
};

export const adminApi = {
  getStatistics: () =>
    request<{
      totalUsers: number;
      totalSlots: number;
      availableSlots: number;
      occupiedSlots: number;
      reservedSlots: number;
      maintenanceSlots: number;
      activeReservations: number;
      todaysRevenue: number;
      monthlyRevenue: number;
      vehicleDistribution: { name: string; value: number }[];
      reservationsPerDay: { day: string; count: number }[];
    }>('/admin/dashboard/statistics'),
  getRevenue: () =>
    request<{
      todaysRevenue: number;
      weeklyRevenue: number;
      monthlyRevenue: number;
      dailyRevenue: { date: string; revenue: number; transactions: number }[];
    }>('/admin/dashboard/revenue'),
  getOccupancy: () =>
    request<{
      byLocation: {
        locationName: string;
        AVAILABLE: number;
        RESERVED: number;
        OCCUPIED: number;
        MAINTENANCE: number;
      }[];
      summary: { status: string; count: number }[];
    }>('/admin/dashboard/occupancy'),
  createLocation: (payload: Partial<ParkingLocation>) =>
    request<ParkingLocation>('/admin/locations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateLocation: (id: number, payload: Partial<ParkingLocation>) =>
    request<ParkingLocation>(`/admin/locations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteLocation: (id: number) =>
    request<{ message: string }>(`/admin/locations/${id}`, {
      method: 'DELETE',
    }),
  createSlot: (payload: {
    slotNumber: string;
    slotType: SlotType;
    status: SlotStatus;
    locationId: number;
  }) =>
    request<ParkingSlot>('/admin/slots', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateSlot: (id: number, payload: Partial<ParkingSlot>) =>
    request<ParkingSlot>(`/admin/slots/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteSlot: (id: number) =>
    request<{ message: string }>(`/admin/slots/${id}`, {
      method: 'DELETE',
    }),
  updateRate: (id: number, payload: Partial<ParkingRate>) =>
    request<ParkingRate>(`/admin/rates/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  getUsers: () => request<User[]>('/admin/users'),
  updateUserStatus: (id: number, status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED') =>
    request<User>(`/admin/users/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),
  getVehicles: () => request<Vehicle[]>('/admin/vehicles'),
  getReservations: () => request<Reservation[]>('/admin/reservations'),
  updateReservationStatus: (id: number, status: ReservationStatus) =>
    request<Reservation>(`/admin/reservations/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),
};

export const javaBlueprintApi = {
  getFiles: () => request<JavaBlueprintFile[]>('/java-blueprint/files'),
};
