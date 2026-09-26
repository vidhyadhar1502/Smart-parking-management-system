import React, { useEffect, useState } from 'react';
import {
  ParkingLocation,
  ParkingSlot,
  ParkingRate,
  User,
  Vehicle,
  Reservation,
  SlotType,
  SlotStatus,
  ReservationStatus,
  adminApi,
  parkingApi,
} from '../services/api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  LayoutDashboard,
  MapPin,
  Grid,
  IndianRupee,
  CalendarCheck,
  Users,
  FileBarChart,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

export type AdminTab =
  | 'analytics'
  | 'locations'
  | 'slots'
  | 'pricing'
  | 'reservations'
  | 'users'
  | 'reports';

interface AdminPortalProps {
  activeTab: AdminTab;
  setActiveTab: (tab: AdminTab) => void;
}

const CHART_COLORS = ['#0f172a', '#16a34a', '#d97706', '#dc2626'];

export const AdminPortal: React.FC<AdminPortalProps> = ({ activeTab, setActiveTab }) => {
  const [stats, setStats] = useState<any>(null);
  const [revenueData, setRevenueData] = useState<any>(null);
  const [occupancyData, setOccupancyData] = useState<any>(null);
  const [locations, setLocations] = useState<ParkingLocation[]>([]);
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [rates, setRates] = useState<ParkingRate[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);

  // New Location Form
  const [locName, setLocName] = useState('');
  const [locAddress, setLocAddress] = useState('');
  const [locOpening, setLocOpening] = useState('06:00');
  const [locClosing, setLocClosing] = useState('23:00');

  // New Slot Form
  const [slotNumber, setSlotNumber] = useState('');
  const [slotType, setSlotType] = useState<SlotType>('CAR');
  const [slotLocationId, setSlotLocationId] = useState<number>(1);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const notify = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  const loadAdminData = async () => {
    try {
      const [st, rev, occ, locs, slts, rts, usrs, vehs, resv] = await Promise.all([
        adminApi.getStatistics(),
        adminApi.getRevenue(),
        adminApi.getOccupancy(),
        parkingApi.getLocations(),
        parkingApi.getSlots(),
        parkingApi.getRates(),
        adminApi.getUsers(),
        adminApi.getVehicles(),
        adminApi.getReservations(),
      ]);
      setStats(st);
      setRevenueData(rev);
      setOccupancyData(occ);
      setLocations(locs);
      setSlots(slts);
      setRates(rts);
      setUsers(usrs);
      setVehicles(vehs);
      setReservations(resv);
    } catch (err: any) {
      notify('error', err.message || 'Failed to load admin console');
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.createLocation({
        name: locName,
        address: locAddress,
        openingTime: locOpening,
        closingTime: locClosing,
        latitude: 12.9716,
        longitude: 77.5946,
        status: 'ACTIVE',
      });
      setLocName('');
      setLocAddress('');
      notify('success', 'New parking location created.');
      await loadAdminData();
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleDeleteLocation = async (id: number) => {
    try {
      await adminApi.deleteLocation(id);
      notify('success', 'Parking location deleted.');
      await loadAdminData();
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.createSlot({
        slotNumber,
        slotType,
        status: 'AVAILABLE',
        locationId: slotLocationId,
      });
      setSlotNumber('');
      notify('success', `Parking slot ${slotNumber.toUpperCase()} added.`);
      await loadAdminData();
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleUpdateSlotStatus = async (id: number, status: SlotStatus) => {
    try {
      await adminApi.updateSlot(id, { status });
      notify('success', `Slot status updated to ${status}.`);
      await loadAdminData();
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleDeleteSlot = async (id: number) => {
    try {
      await adminApi.deleteSlot(id);
      notify('success', 'Slot deleted.');
      await loadAdminData();
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleUpdateRate = async (rate: ParkingRate, field: 'firstHourRate' | 'hourlyRate' | 'dailyRate', val: number) => {
    try {
      await adminApi.updateRate(rate.id, { [field]: val });
      notify('success', `Updated ${rate.vehicleType} pricing rate.`);
      await loadAdminData();
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  const handleUpdateReservationStatus = async (id: number, status: ReservationStatus) => {
    try {
      await adminApi.updateReservationStatus(id, status);
      notify('success', `Reservation status changed to ${status}.`);
      await loadAdminData();
    } catch (err: any) {
      notify('error', err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Admin Sub-Nav */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'analytics', label: 'Analytics & Revenue', icon: <LayoutDashboard className="w-4 h-4" /> },
            { id: 'locations', label: 'Locations', icon: <MapPin className="w-4 h-4" /> },
            { id: 'slots', label: 'Slot Management', icon: <Grid className="w-4 h-4" /> },
            { id: 'pricing', label: 'Dynamic Pricing', icon: <IndianRupee className="w-4 h-4" /> },
            { id: 'reservations', label: 'All Reservations', icon: <CalendarCheck className="w-4 h-4" /> },
            { id: 'users', label: 'Users & Vehicles', icon: <Users className="w-4 h-4" /> },
            { id: 'reports', label: 'System Reports', icon: <FileBarChart className="w-4 h-4" /> },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as AdminTab)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                activeTab === item.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        <span className="text-xs font-mono text-slate-500 px-2">ROLE: ADMIN</span>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <XCircle className="w-4 h-4 text-red-600" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* ===================================================================
          1. ADMIN ANALYTICS & REVENUE DASHBOARD (Recharts)
         =================================================================== */}
      {activeTab === 'analytics' && stats && (
        <div className="space-y-6">
          {/* 7 Required KPI Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Total Users</div>
              <div className="text-xl font-bold text-slate-900 font-mono tabular-nums mt-1">{stats.totalUsers}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Total Slots</div>
              <div className="text-xl font-bold text-slate-900 font-mono tabular-nums mt-1">{stats.totalSlots}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Available Slots</div>
              <div className="text-xl font-bold text-emerald-700 font-mono tabular-nums mt-1">
                {stats.availableSlots}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Occupied Slots</div>
              <div className="text-xl font-bold text-red-600 font-mono tabular-nums mt-1">{stats.occupiedSlots}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Active Bookings</div>
              <div className="text-xl font-bold text-amber-600 font-mono tabular-nums mt-1">
                {stats.activeReservations}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Today's Revenue</div>
              <div className="text-xl font-bold text-slate-900 font-mono tabular-nums mt-1">
                ₹{stats.todaysRevenue}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Monthly Revenue</div>
              <div className="text-xl font-bold text-slate-900 font-mono tabular-nums mt-1">
                ₹{stats.monthlyRevenue}
              </div>
            </div>
          </div>

          {/* 4 Recharts Analytics Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chart 1: Parking Occupancy by Location */}
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-1">Parking Occupancy by Location</h3>
              <p className="text-xs text-slate-500 mb-4">Available vs Reserved vs Occupied bays across hubs</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={occupancyData?.byLocation || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="locationName" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="AVAILABLE" fill="#16a34a" name="Available" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="RESERVED" fill="#d97706" name="Reserved" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="OCCUPIED" fill="#dc2626" name="Occupied" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 2: Daily Revenue Trend */}
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-1">7-Day Revenue Telemetry (₹)</h3>
              <p className="text-xs text-slate-500 mb-4">Daily collected parking fees across all payment channels</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueData?.dailyRevenue || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#0f172a"
                      fill="#cbd5e1"
                      name="Revenue (₹)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 3: Reservations Per Day */}
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-1">Reservations Per Day</h3>
              <p className="text-xs text-slate-500 mb-4">Booking volume distribution across the current week</p>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.reservationsPerDay || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0f172a" name="Reservations" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 4: Vehicle / Slot Type Distribution */}
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-1">Vehicle Bay Type Distribution</h3>
              <p className="text-xs text-slate-500 mb-4">Proportion of CAR, EV, BIKE, and DISABLED bays</p>
              <div className="h-60 flex items-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.vehicleDistribution || []}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {(stats.vehicleDistribution || []).map((_: any, index: number) => (
                        <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          2. PARKING LOCATION MANAGEMENT
         =================================================================== */}
      {activeTab === 'locations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-slate-900">Add Parking Location</h3>
            <form onSubmit={handleAddLocation} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Facility Name</label>
                <input
                  type="text"
                  value={locName}
                  onChange={(e) => setLocName(e.target.value)}
                  placeholder="e.g. CyberPark Tower B"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Street Address</label>
                <input
                  type="text"
                  value={locAddress}
                  onChange={(e) => setLocAddress(e.target.value)}
                  placeholder="e.g. Electronic City Phase 1, Bengaluru"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Opening Time</label>
                  <input
                    type="time"
                    value={locOpening}
                    onChange={(e) => setLocOpening(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Closing Time</label>
                  <input
                    type="time"
                    value={locClosing}
                    onChange={(e) => setLocClosing(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 inline-flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Create Location</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-4">Managed Parking Locations</h3>
            <div className="divide-y divide-slate-200">
              {locations.map((loc) => (
                <div key={loc.id} className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{loc.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{loc.address}</div>
                    <div className="text-xs font-mono text-slate-600 mt-1 tabular-nums">
                      Total Bays: {loc.totalSlots} · Available: {loc.availableSlots} · Occupied: {loc.occupiedSlots} · Hours: {loc.openingTime}–{loc.closingTime}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteLocation(loc.id)}
                    className="px-3 py-1.5 text-xs text-red-700 border border-red-200 rounded-lg hover:bg-red-50 inline-flex items-center gap-1 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          3. PARKING SLOT MANAGEMENT
         =================================================================== */}
      {activeTab === 'slots' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-slate-900">Add Parking Slot</h3>
            <form onSubmit={handleAddSlot} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
                <select
                  value={slotLocationId}
                  onChange={(e) => setSlotLocationId(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Slot Number</label>
                <input
                  type="text"
                  value={slotNumber}
                  onChange={(e) => setSlotNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. A06, E04, B05"
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Slot Type</label>
                <select
                  value={slotType}
                  onChange={(e) => setSlotType(e.target.value as SlotType)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="CAR">CAR</option>
                  <option value="EV">EV</option>
                  <option value="BIKE">BIKE</option>
                  <option value="DISABLED">DISABLED</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 inline-flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Create Slot</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-4">
              All Parking Slots ({slots.length})
            </h3>
            <div className="overflow-x-auto max-h-[520px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4">Bay</th>
                    <th className="py-2.5 px-4">Location</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Current Status</th>
                    <th className="py-2.5 pl-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {slots.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-4 font-mono font-bold text-slate-900">[ {s.slotNumber} ]</td>
                      <td className="py-2.5 px-4 text-slate-700">{s.locationName}</td>
                      <td className="py-2.5 px-4 font-mono">{s.slotType}</td>
                      <td className="py-2.5 px-4">
                        <select
                          value={s.status}
                          onChange={(e) => handleUpdateSlotStatus(s.id, e.target.value as SlotStatus)}
                          className="px-2 py-1 text-xs font-mono border border-slate-300 rounded bg-white"
                        >
                          <option value="AVAILABLE">AVAILABLE</option>
                          <option value="RESERVED">RESERVED</option>
                          <option value="OCCUPIED">OCCUPIED</option>
                          <option value="MAINTENANCE">MAINTENANCE</option>
                        </select>
                      </td>
                      <td className="py-2.5 pl-4 text-right">
                        <button
                          onClick={() => handleDeleteSlot(s.id)}
                          className="text-red-600 hover:underline text-xs"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          4. DYNAMIC PRICING RATE MANAGEMENT
         =================================================================== */}
      {activeTab === 'pricing' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900">Dynamic Parking Fee Configuration</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-5">
            Formula enforced by backend service: <code className="font-mono">Total = FirstHourRate + (Hours - 1) × AdditionalHourlyRate</code>
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {rates.map((rate) => (
              <div key={rate.id} className="border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="font-mono text-sm font-bold text-slate-900">{rate.vehicleType}</span>
                  <span className="text-[11px] font-mono text-emerald-700">{rate.status}</span>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">First Hour Rate (₹)</label>
                  <input
                    type="number"
                    defaultValue={rate.firstHourRate}
                    onBlur={(e) => handleUpdateRate(rate, 'firstHourRate', Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Additional Hour Rate (₹)</label>
                  <input
                    type="number"
                    defaultValue={rate.hourlyRate}
                    onBlur={(e) => handleUpdateRate(rate, 'hourlyRate', Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Daily Cap Rate (₹)</label>
                  <input
                    type="number"
                    defaultValue={rate.dailyRate}
                    onBlur={(e) => handleUpdateRate(rate, 'dailyRate', Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="text-[11px] text-slate-400 font-mono pt-1">
                  3-hr sample: ₹{rate.firstHourRate + 2 * rate.hourlyRate}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================
          5. ALL RESERVATIONS MANAGEMENT
         =================================================================== */}
      {activeTab === 'reservations' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900 mb-4">All System Reservations</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4">Code</th>
                  <th className="py-2.5 px-4">User</th>
                  <th className="py-2.5 px-4">Vehicle</th>
                  <th className="py-2.5 px-4">Location & Bay</th>
                  <th className="py-2.5 px-4 text-right">Fee</th>
                  <th className="py-2.5 pl-4">Manage Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {reservations.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 font-mono font-semibold text-slate-900">{r.reservationCode}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{r.userName}</div>
                      <div className="text-slate-500">{r.userEmail}</div>
                    </td>
                    <td className="py-3 px-4 font-mono">{r.vehicleNumber}</td>
                    <td className="py-3 px-4">
                      {r.locationName} · <span className="font-mono">[ {r.slotNumber} ]</span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                      ₹{r.estimatedAmount.toFixed(2)}
                    </td>
                    <td className="py-3 pl-4">
                      <select
                        value={r.status}
                        onChange={(e) => handleUpdateReservationStatus(r.id, e.target.value as ReservationStatus)}
                        className="px-2.5 py-1 text-xs font-mono border border-slate-300 rounded bg-white"
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="CONFIRMED">CONFIRMED</option>
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="COMPLETED">COMPLETED</option>
                        <option value="CANCELLED">CANCELLED</option>
                        <option value="EXPIRED">EXPIRED</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================
          6. USERS & VEHICLES DIRECTORY
         =================================================================== */}
      {activeTab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-4">Registered Users ({users.length})</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Name & Email</th>
                    <th className="py-2 px-3">Phone</th>
                    <th className="py-2 px-3">Role</th>
                    <th className="py-2 pl-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-slate-900">{u.name}</div>
                        <div className="text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-2.5 px-3 font-mono">{u.phone}</td>
                      <td className="py-2.5 px-3 font-mono">{u.role}</td>
                      <td className="py-2.5 pl-3 font-mono text-emerald-700">{u.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-4">All Registered Vehicles ({vehicles.length})</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Registration</th>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3">Model</th>
                    <th className="py-2 pl-3">Owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {vehicles.map((v) => (
                    <tr key={v.id}>
                      <td className="py-2.5 pr-3 font-mono font-bold text-slate-900">{v.vehicleNumber}</td>
                      <td className="py-2.5 px-3 font-mono">{v.vehicleType}</td>
                      <td className="py-2.5 px-3">{v.vehicleModel}</td>
                      <td className="py-2.5 pl-3 text-slate-600">{v.ownerName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          7. SYSTEM AUDIT & COMPLIANCE REPORTS
         =================================================================== */}
      {activeTab === 'reports' && stats && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900">Operational Summary & Audit Report</h3>
          <p className="text-xs text-slate-500">
            Real-time operational metrics aggregated across all parking locations.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 border border-slate-200 rounded-lg">
              <div className="text-xs text-slate-500">Overall Utilization Rate</div>
              <div className="text-2xl font-bold font-mono tabular-nums mt-1">
                {Math.round(((stats.occupiedSlots + stats.reservedSlots) / Math.max(1, stats.totalSlots)) * 100)}%
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {stats.occupiedSlots} Occupied + {stats.reservedSlots} Reserved of {stats.totalSlots} total slots
              </div>
            </div>
            <div className="p-4 border border-slate-200 rounded-lg">
              <div className="text-xs text-slate-500">Completed Sessions Revenue</div>
              <div className="text-2xl font-bold font-mono tabular-nums mt-1">₹{stats.todaysRevenue.toFixed(2)}</div>
              <div className="text-xs text-slate-500 mt-1">Verified backend fee calculations</div>
            </div>
            <div className="p-4 border border-slate-200 rounded-lg">
              <div className="text-xs text-slate-500">Maintenance Bays</div>
              <div className="text-2xl font-bold font-mono tabular-nums mt-1">{stats.maintenanceSlots}</div>
              <div className="text-xs text-slate-500 mt-1">Temporarily offline from user reservations</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
