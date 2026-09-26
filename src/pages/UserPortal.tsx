import React, { useEffect, useState } from 'react';
import {
  ParkingLocation,
  ParkingSlot,
  ParkingRate,
  Vehicle,
  Reservation,
  Payment,
  SlotType,
  PaymentMethod,
  parkingApi,
  vehicleApi,
  reservationApi,
  paymentApi,
  userApi,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ParkingSlotMap } from '../components/ParkingSlotMap';
import {
  MapPin,
  Car,
  CalendarClock,
  CreditCard,
  User as UserIcon,
  CheckCircle2,
  XCircle,
  LogIn,
  LogOut,
  Plus,
  Trash2,
  Receipt,
  Search,
} from 'lucide-react';

export type UserTab =
  | 'dashboard'
  | 'locations'
  | 'reservations'
  | 'vehicles'
  | 'payments'
  | 'profile';

interface UserPortalProps {
  activeTab: UserTab;
  setActiveTab: (tab: UserTab) => void;
}

export const UserPortal: React.FC<UserPortalProps> = ({ activeTab, setActiveTab }) => {
  const { user, refreshProfile } = useAuth();

  const [locations, setLocations] = useState<ParkingLocation[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState<number>(1);
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [rates, setRates] = useState<ParkingRate[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  // Filters
  const [slotTypeFilter, setSlotTypeFilter] = useState<string>('ALL');
  const [slotSearch, setSlotSearch] = useState<string>('');

  // Reservation Flow State
  const [selectedSlot, setSelectedSlot] = useState<ParkingSlot | null>(null);
  const [selectedVehicleId, setSelectedVehicleId] = useState<number>(0);
  const [startTime, setStartTime] = useState<string>(() => {
    const d = new Date(Date.now() + 15 * 60000);
    return d.toISOString().slice(0, 16);
  });
  const [endTime, setEndTime] = useState<string>(() => {
    const d = new Date(Date.now() + 195 * 60000); // +3 hours
    return d.toISOString().slice(0, 16);
  });
  const [estimatedFee, setEstimatedFee] = useState<{ hours: number; amount: number } | null>(null);
  const [confirmationReceipt, setConfirmationReceipt] = useState<Reservation | null>(null);

  // Payment Modal State
  const [payingReservation, setPayingReservation] = useState<Reservation | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');

  // New Vehicle Form
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleType, setVehicleType] = useState<SlotType>('CAR');
  const [vehicleModel, setVehicleModel] = useState('');

  // Profile Form
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');

  // Feedback Banner
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const showMessage = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 5000);
  };

  const loadAllData = async () => {
    try {
      const [locData, slotData, rateData, vehData, resData, payData] = await Promise.all([
        parkingApi.getLocations(),
        parkingApi.getSlots({ locationId: selectedLocationId }),
        parkingApi.getRates(),
        vehicleApi.getAll(),
        reservationApi.getAll(),
        paymentApi.getHistory(),
      ]);
      setLocations(locData);
      setSlots(slotData);
      setRates(rateData);
      setVehicles(vehData);
      setReservations(resData);
      setPayments(payData);
      if (vehData.length > 0 && !selectedVehicleId) {
        setSelectedVehicleId(vehData[0].id);
      }
    } catch (err: any) {
      showMessage('error', err.message || 'Failed to load parking data');
    }
  };

  useEffect(() => {
    loadAllData();
  }, [selectedLocationId]);

  useEffect(() => {
    if (user) {
      setProfileName(user.name);
      setProfilePhone(user.phone);
    }
  }, [user]);

  // Estimate fee via Backend Service API whenever slot or time changes
  useEffect(() => {
    if (!selectedSlot || !startTime || !endTime) {
      setEstimatedFee(null);
      return;
    }
    reservationApi
      .estimateFee({
        vehicleType: selectedSlot.slotType,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
      })
      .then(setEstimatedFee)
      .catch(() => setEstimatedFee(null));
  }, [selectedSlot, startTime, endTime]);

  const handleSelectSlot = (slot: ParkingSlot) => {
    setSelectedSlot(slot);
    const matchingVehicle = vehicles.find((v) => v.vehicleType === slot.slotType);
    if (matchingVehicle) {
      setSelectedVehicleId(matchingVehicle.id);
    }
  };

  const handleCreateReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) return;
    if (!selectedVehicleId) {
      showMessage('error', 'Please register and select a matching vehicle first.');
      return;
    }
    setBusy(true);
    try {
      const created = await reservationApi.create({
        parkingSlotId: selectedSlot.id,
        vehicleId: selectedVehicleId,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
      });
      setSelectedSlot(null);
      setConfirmationReceipt(created);
      showMessage('success', `Reservation ${created.reservationCode} confirmed for slot ${created.slotNumber}`);
      await loadAllData();
    } catch (err: any) {
      showMessage('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCheckIn = async (id: number) => {
    setBusy(true);
    try {
      const updated = await reservationApi.checkIn(id);
      showMessage('success', `Checked in to Slot ${updated.slotNumber}. Session is now ACTIVE.`);
      await loadAllData();
    } catch (err: any) {
      showMessage('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCheckOut = async (id: number) => {
    setBusy(true);
    try {
      const updated = await reservationApi.checkOut(id);
      showMessage(
        'success',
        `Checked out from Slot ${updated.slotNumber}. Final calculated fee: ₹${updated.session?.finalAmount ?? updated.estimatedAmount}`
      );
      await loadAllData();
      if (!updated.payment) {
        setPayingReservation(updated);
      }
    } catch (err: any) {
      showMessage('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCancelReservation = async (id: number) => {
    setBusy(true);
    try {
      const updated = await reservationApi.cancel(id);
      showMessage('success', `Reservation ${updated.reservationCode} has been cancelled.`);
      await loadAllData();
    } catch (err: any) {
      showMessage('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSimulatedPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingReservation) return;
    setBusy(true);
    try {
      const pay = await paymentApi.create({
        reservationId: payingReservation.id,
        paymentMethod,
      });
      setPayingReservation(null);
      showMessage('success', `Payment of ₹${pay.amount} completed via ${pay.paymentMethod} (${pay.transactionId})`);
      await loadAllData();
    } catch (err: any) {
      showMessage('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const created = await vehicleApi.create({
        vehicleNumber,
        vehicleType,
        vehicleModel,
      });
      setVehicleNumber('');
      setVehicleModel('');
      setSelectedVehicleId(created.id);
      showMessage('success', `Vehicle ${created.vehicleNumber} added successfully.`);
      await loadAllData();
    } catch (err: any) {
      showMessage('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteVehicle = async (id: number) => {
    setBusy(true);
    try {
      await vehicleApi.remove(id);
      showMessage('success', 'Vehicle removed from your account.');
      await loadAllData();
    } catch (err: any) {
      showMessage('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await userApi.updateProfile({ name: profileName, phone: profilePhone });
      await refreshProfile();
      showMessage('success', 'Profile details updated.');
    } catch (err: any) {
      showMessage('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const filteredSlots = slots.filter((s) => {
    const matchesType = slotTypeFilter === 'ALL' || s.slotType === slotTypeFilter;
    const matchesQuery =
      !slotSearch ||
      s.slotNumber.toLowerCase().includes(slotSearch.toLowerCase()) ||
      s.slotType.toLowerCase().includes(slotSearch.toLowerCase());
    return matchesType && matchesQuery;
  });

  const currentLocation = locations.find((l) => l.id === selectedLocationId) || locations[0];
  const activeReservations = reservations.filter((r) => ['CONFIRMED', 'ACTIVE'].includes(r.status));
  const totalSpent = payments
    .filter((p) => p.paymentStatus === 'COMPLETED')
    .reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-6">
      {/* Sub-navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'dashboard', label: 'User Dashboard', icon: <MapPin className="w-4 h-4" /> },
            { id: 'locations', label: 'Find & Reserve Slot', icon: <Search className="w-4 h-4" /> },
            { id: 'reservations', label: 'My Reservations & Check-In', icon: <CalendarClock className="w-4 h-4" /> },
            { id: 'vehicles', label: 'My Vehicles', icon: <Car className="w-4 h-4" /> },
            { id: 'payments', label: 'Payment History', icon: <CreditCard className="w-4 h-4" /> },
            { id: 'profile', label: 'Profile', icon: <UserIcon className="w-4 h-4" /> },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as UserTab)}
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

        <div className="text-xs text-slate-500 font-mono tabular-nums px-2">
          Signed in as {user?.name} · {vehicles.length} Registered Vehicle(s)
        </div>
      </div>

      {/* Feedback Notification */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-xs underline ml-4">
            Dismiss
          </button>
        </div>
      )}

      {/* ===================================================================
          1. USER DASHBOARD
         =================================================================== */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Metric Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">Available Slots ({currentLocation?.name})</div>
              <div className="text-2xl font-bold text-emerald-700 font-mono tabular-nums mt-1">
                {slots.filter((s) => s.status === 'AVAILABLE').length} / {slots.length}
              </div>
              <div className="text-xs text-slate-500 mt-1">Ready for instant booking</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">Active / Upcoming Bookings</div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
                {activeReservations.length}
              </div>
              <div className="text-xs text-slate-500 mt-1">Confirmed or Checked-in</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">Registered Vehicles</div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
                {vehicles.length}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {vehicles.map((v) => v.vehicleNumber).join(' · ') || 'None added yet'}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">Total Parking Spend</div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
                ₹{totalSpent.toFixed(2)}
              </div>
              <div className="text-xs text-slate-500 mt-1">{payments.length} completed payments</div>
            </div>
          </div>

          {/* Active Reservations Quick Action Panel */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Active & Upcoming Reservations</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Perform real-time gate Check-In, Check-Out, or simulated UPI/Card payment.
                </p>
              </div>
              <button
                onClick={() => setActiveTab('locations')}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-medium rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                + Reserve Parking Slot
              </button>
            </div>

            {activeReservations.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-slate-200 rounded-lg">
                <p className="text-sm text-slate-600">You have no active or upcoming reservations.</p>
                <button
                  onClick={() => setActiveTab('locations')}
                  className="mt-3 px-4 py-2 bg-emerald-700 text-white text-xs font-medium rounded-lg hover:bg-emerald-800 transition-colors"
                >
                  Browse Available Parking Slots
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2.5 pr-4 font-medium">Booking Code</th>
                      <th className="py-2.5 px-4 font-medium">Location & Slot</th>
                      <th className="py-2.5 px-4 font-medium">Vehicle</th>
                      <th className="py-2.5 px-4 font-medium">Window</th>
                      <th className="py-2.5 px-4 font-medium text-right">Fee</th>
                      <th className="py-2.5 px-4 font-medium">Status</th>
                      <th className="py-2.5 pl-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {activeReservations.map((res) => (
                      <tr key={res.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-4 font-mono font-semibold text-slate-900 tabular-nums">
                          {res.reservationCode}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">{res.locationName}</div>
                          <div className="text-slate-500 font-mono">
                            Slot [ {res.slotNumber} ] · {res.slotType}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-700">
                          {res.vehicleNumber} · {res.vehicleModel}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600 tabular-nums">
                          <div>{new Date(res.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                          <div className="text-slate-400">
                            to {new Date(res.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          ₹{res.estimatedAmount.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 font-mono font-medium text-slate-800">{res.status}</td>
                        <td className="py-3 pl-4 text-right space-x-2 whitespace-nowrap">
                          {res.status === 'CONFIRMED' && (
                            <>
                              <button
                                disabled={busy}
                                onClick={() => handleCheckIn(res.id)}
                                className="px-3 py-1.5 bg-emerald-700 text-white rounded-md hover:bg-emerald-800 transition-colors inline-flex items-center gap-1"
                              >
                                <LogIn className="w-3.5 h-3.5" />
                                <span>Check In</span>
                              </button>
                              <button
                                disabled={busy}
                                onClick={() => handleCancelReservation(res.id)}
                                className="px-3 py-1.5 border border-slate-300 text-slate-700 rounded-md hover:bg-slate-100 transition-colors"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                          {res.status === 'ACTIVE' && (
                            <button
                              disabled={busy}
                              onClick={() => handleCheckOut(res.id)}
                              className="px-3 py-1.5 bg-amber-600 text-white rounded-md hover:bg-amber-700 transition-colors inline-flex items-center gap-1"
                            >
                              <LogOut className="w-3.5 h-3.5" />
                              <span>Check Out</span>
                            </button>
                          )}
                          {!res.payment && (
                            <button
                              onClick={() => setPayingReservation(res)}
                              className="px-3 py-1.5 bg-slate-900 text-white rounded-md hover:bg-slate-800 transition-colors"
                            >
                              Pay Now
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Interactive Slot Map directly on Dashboard */}
          <ParkingSlotMap
            slots={slots}
            selectedSlotId={selectedSlot?.id}
            onSelectSlot={(slot) => {
              handleSelectSlot(slot);
              setActiveTab('locations');
            }}
          />
        </div>
      )}

      {/* ===================================================================
          2. FIND & RESERVE PARKING SLOTS (Locations + Visual Map + Booking)
         =================================================================== */}
      {activeTab === 'locations' && (
        <div className="space-y-6">
          {/* Location Selector Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {locations.map((loc) => {
              const isSelected = loc.id === selectedLocationId;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => {
                    setSelectedLocationId(loc.id);
                    setSelectedSlot(null);
                  }}
                  className={`p-5 rounded-xl border text-left transition-colors ${
                    isSelected
                      ? 'border-slate-900 bg-white ring-2 ring-slate-900/10'
                      : 'border-slate-200 bg-white hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{loc.name}</h3>
                    <span className="font-mono text-xs text-emerald-700 font-semibold tabular-nums">
                      {loc.availableSlots} Open
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-1">{loc.address}</p>
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 font-mono tabular-nums">
                    <span>Hours: {loc.openingTime}–{loc.closingTime}</span>
                    <span>Total: {loc.totalSlots} bays</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Search & Filter Controls */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {['ALL', 'CAR', 'EV', 'BIKE', 'DISABLED'].map((type) => (
                <button
                  key={type}
                  onClick={() => setSlotTypeFilter(type)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    slotTypeFilter === type
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {type === 'ALL' ? 'All Bays' : type}
                </button>
              ))}
            </div>

            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={slotSearch}
                onChange={(e) => setSlotSearch(e.target.value)}
                placeholder="Filter by bay number (e.g. A01, E01)..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {/* Main Grid: Slot Map + Reservation Form Drawer */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8">
              <ParkingSlotMap
                slots={filteredSlots}
                selectedSlotId={selectedSlot?.id}
                onSelectSlot={handleSelectSlot}
              />
            </div>

            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <h3 className="text-base font-semibold text-slate-900">Reserve Parking Slot</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dynamic fees are calculated by the backend service layer.
                </p>

                {!selectedSlot ? (
                  <div className="mt-6 py-10 px-4 text-center border border-dashed border-slate-200 rounded-lg bg-slate-50">
                    <p className="text-xs text-slate-600">
                      Click any green <span className="font-semibold text-emerald-700">Available</span> slot on the parking deck map to begin your reservation.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleCreateReservation} className="mt-4 space-y-4">
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Selected Location</span>
                        <span className="font-semibold text-slate-900">{currentLocation?.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Selected Bay</span>
                        <span className="font-mono font-bold text-emerald-700">
                          [ {selectedSlot.slotNumber} ] · {selectedSlot.slotType}
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Select Registered Vehicle ({selectedSlot.slotType})
                      </label>
                      <select
                        value={selectedVehicleId}
                        onChange={(e) => setSelectedVehicleId(Number(e.target.value))}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-slate-900"
                        required
                      >
                        <option value={0}>-- Choose Vehicle --</option>
                        {vehicles.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.vehicleNumber} — {v.vehicleModel} ({v.vehicleType})
                          </option>
                        ))}
                      </select>
                      {vehicles.filter((v) => v.vehicleType === selectedSlot.slotType).length === 0 && (
                        <p className="text-[11px] text-amber-700 mt-1">
                          Note: Slot requires a {selectedSlot.slotType} vehicle.{' '}
                          <button
                            type="button"
                            onClick={() => setActiveTab('vehicles')}
                            className="underline font-medium"
                          >
                            Add a {selectedSlot.slotType} vehicle here
                          </button>
                          .
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Start Date & Time</label>
                      <input
                        type="datetime-local"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">End Date & Time</label>
                      <input
                        type="datetime-local"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                        required
                      />
                    </div>

                    {estimatedFee && (
                      <div className="p-3.5 rounded-lg bg-emerald-50/80 border border-emerald-200 text-xs space-y-1">
                        <div className="flex justify-between text-emerald-900">
                          <span>Billable Duration</span>
                          <span className="font-mono font-semibold tabular-nums">{estimatedFee.hours} hour(s)</span>
                        </div>
                        <div className="flex justify-between text-emerald-950 text-sm font-bold pt-1 border-t border-emerald-200/80">
                          <span>Estimated Fee</span>
                          <span className="font-mono tabular-nums">₹{estimatedFee.amount.toFixed(2)}</span>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="submit"
                        disabled={busy}
                        className="flex-1 py-2.5 px-4 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors"
                      >
                        {busy ? 'Reserving...' : 'Confirm Reservation'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedSlot(null)}
                        className="py-2.5 px-3 border border-slate-300 text-slate-700 text-xs rounded-lg hover:bg-slate-100"
                      >
                        Clear
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Rate Card Table */}
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h4 className="text-xs font-semibold text-slate-900 mb-3">Official Parking Tariff</h4>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1.5 text-left font-medium">Type</th>
                      <th className="py-1.5 text-right font-medium">1st Hr</th>
                      <th className="py-1.5 text-right font-medium">Addl Hr</th>
                      <th className="py-1.5 text-right font-medium">Daily Max</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {rates.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 font-semibold text-slate-800">{r.vehicleType}</td>
                        <td className="py-2 text-right">₹{r.firstHourRate}</td>
                        <td className="py-2 text-right">₹{r.hourlyRate}</td>
                        <td className="py-2 text-right text-slate-500">₹{r.dailyRate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          3. MY RESERVATIONS & PARKING HISTORY
         =================================================================== */}
      {activeTab === 'reservations' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Reservations & Parking Session History</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage reservations, gate check-ins, check-outs, and view session durations.
              </p>
            </div>
            <button
              onClick={() => setActiveTab('locations')}
              className="px-4 py-2 bg-slate-900 text-white text-xs font-medium rounded-lg hover:bg-slate-800 transition-colors"
            >
              + New Reservation
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-3 pr-4 font-medium">Reservation Code</th>
                  <th className="py-3 px-4 font-medium">Location & Slot</th>
                  <th className="py-3 px-4 font-medium">Vehicle</th>
                  <th className="py-3 px-4 font-medium">Scheduled Time</th>
                  <th className="py-3 px-4 font-medium">Session Log</th>
                  <th className="py-3 px-4 font-medium text-right">Amount</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 pl-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {reservations.map((res) => (
                  <tr key={res.id} className="hover:bg-slate-50">
                    <td className="py-3.5 pr-4 font-mono font-semibold text-slate-900 tabular-nums">
                      {res.reservationCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900">{res.locationName}</div>
                      <div className="text-slate-500 font-mono">
                        [ {res.slotNumber} ] · {res.slotType}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <div>{res.vehicleNumber}</div>
                      <div className="text-slate-500">{res.vehicleModel}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600 tabular-nums">
                      <div>Start: {new Date(res.startTime).toLocaleString()}</div>
                      <div>End: {new Date(res.endTime).toLocaleString()}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600 tabular-nums">
                      {res.session ? (
                        <div>
                          <div>In: {new Date(res.session.entryTime).toLocaleTimeString()}</div>
                          {res.session.exitTime ? (
                            <div className="text-emerald-700">
                              Out: {new Date(res.session.exitTime).toLocaleTimeString()} ({res.session.duration}m)
                            </div>
                          ) : (
                            <div className="text-amber-700">Parked in bay</div>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">Not checked in</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      ₹{(res.session?.finalAmount ?? res.estimatedAmount).toFixed(2)}
                      <div className="text-[11px] font-normal text-slate-500">
                        {res.payment ? `Paid (${res.payment.paymentMethod})` : 'Unpaid'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-800">{res.status}</td>
                    <td className="py-3.5 pl-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => setConfirmationReceipt(res)}
                        className="px-2.5 py-1.5 border border-slate-300 rounded-md text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span>Receipt</span>
                      </button>
                      {res.status === 'CONFIRMED' && (
                        <>
                          <button
                            onClick={() => handleCheckIn(res.id)}
                            className="px-2.5 py-1.5 bg-emerald-700 text-white rounded-md hover:bg-emerald-800"
                          >
                            Check In
                          </button>
                          <button
                            onClick={() => handleCancelReservation(res.id)}
                            className="px-2.5 py-1.5 border border-red-300 text-red-700 rounded-md hover:bg-red-50"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {res.status === 'ACTIVE' && (
                        <button
                          onClick={() => handleCheckOut(res.id)}
                          className="px-2.5 py-1.5 bg-amber-600 text-white rounded-md hover:bg-amber-700"
                        >
                          Check Out
                        </button>
                      )}
                      {!res.payment && res.status !== 'CANCELLED' && (
                        <button
                          onClick={() => setPayingReservation(res)}
                          className="px-2.5 py-1.5 bg-slate-900 text-white rounded-md hover:bg-slate-800"
                        >
                          Pay
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================
          4. VEHICLE MANAGEMENT
         =================================================================== */}
      {activeTab === 'vehicles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-slate-900">Register New Vehicle</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Validated against standard Indian RTO registration format (e.g., KA01AB1234).
            </p>
            <form onSubmit={handleAddVehicle} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Vehicle Registration Number
                </label>
                <input
                  type="text"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. KA01AB1234 or MH12DE4567"
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Vehicle Type</label>
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value as SlotType)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-slate-900"
                >
                  <option value="CAR">CAR (Four-Wheeler)</option>
                  <option value="EV">EV (Electric Vehicle)</option>
                  <option value="BIKE">BIKE (Two-Wheeler)</option>
                  <option value="DISABLED">DISABLED (Accessible Vehicle)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Make & Model</label>
                <input
                  type="text"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  placeholder="e.g. Tata Nexon EV / Hyundai Creta"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Register Vehicle</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-4">My Registered Vehicles</h3>
            {vehicles.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">No vehicles registered yet.</p>
            ) : (
              <div className="divide-y divide-slate-200">
                {vehicles.map((v) => (
                  <div key={v.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-mono text-sm font-bold text-slate-900">{v.vehicleNumber}</div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {v.vehicleModel} · Type: <span className="font-mono font-semibold">{v.vehicleType}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteVehicle(v.id)}
                      className="px-3 py-1.5 text-xs text-red-700 border border-red-200 rounded-lg hover:bg-red-50 inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================
          5. PAYMENT HISTORY
         =================================================================== */}
      {activeTab === 'payments' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900 mb-1">Payment Transactions</h3>
          <p className="text-xs text-slate-500 mb-5">
            Complete audit trail of parking fee payments and transaction references.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-3 pr-4 font-medium">Transaction ID</th>
                  <th className="py-3 px-4 font-medium">Reservation Code</th>
                  <th className="py-3 px-4 font-medium">Location & Bay</th>
                  <th className="py-3 px-4 font-medium">Method</th>
                  <th className="py-3 px-4 font-medium">Timestamp</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 pl-4 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 font-semibold text-slate-900">{p.transactionId}</td>
                    <td className="py-3 px-4 text-slate-700">{p.reservationCode}</td>
                    <td className="py-3 px-4 font-sans text-slate-700">
                      {p.locationName} · <span className="font-mono">[ {p.slotNumber} ]</span>
                    </td>
                    <td className="py-3 px-4">{p.paymentMethod}</td>
                    <td className="py-3 px-4 text-slate-500">{new Date(p.paymentDate).toLocaleString()}</td>
                    <td className="py-3 px-4 text-emerald-700 font-semibold">{p.paymentStatus}</td>
                    <td className="py-3 pl-4 text-right font-bold text-slate-900">₹{p.amount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================
          6. USER PROFILE
         =================================================================== */}
      {activeTab === 'profile' && (
        <div className="max-w-xl bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900">Account Profile</h3>
          <p className="text-xs text-slate-500 mt-0.5">Manage your contact details and account settings.</p>
          <form onSubmit={handleUpdateProfile} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email Address (Read-only)</label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-100 text-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Indian Mobile Number</label>
              <input
                type="text"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                required
              />
            </div>
            <div className="pt-2">
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ===================================================================
          MODAL: BOOKING CONFIRMATION RECEIPT
         =================================================================== */}
      {confirmationReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-xs font-mono text-emerald-700 font-semibold">BOOKING CONFIRMATION</div>
                <h4 className="text-base font-bold text-slate-900 font-mono mt-0.5">
                  {confirmationReceipt.reservationCode}
                </h4>
              </div>
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Customer</span>
                <span className="font-medium text-slate-900">{confirmationReceipt.userName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Location</span>
                <span className="font-medium text-slate-900">{confirmationReceipt.locationName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Assigned Bay</span>
                <span className="font-mono font-bold text-slate-900">
                  [ {confirmationReceipt.slotNumber} ] ({confirmationReceipt.slotType})
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Vehicle</span>
                <span className="font-mono text-slate-900">{confirmationReceipt.vehicleNumber}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Check-In Window</span>
                <span className="font-mono text-slate-800">
                  {new Date(confirmationReceipt.startTime).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Check-Out Window</span>
                <span className="font-mono text-slate-800">
                  {new Date(confirmationReceipt.endTime).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-2 text-sm font-bold text-slate-900">
                <span>Calculated Fee</span>
                <span className="font-mono tabular-nums">
                  ₹{(confirmationReceipt.session?.finalAmount ?? confirmationReceipt.estimatedAmount).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              {!confirmationReceipt.payment && (
                <button
                  onClick={() => {
                    const target = confirmationReceipt;
                    setConfirmationReceipt(null);
                    setPayingReservation(target);
                  }}
                  className="px-4 py-2 bg-emerald-700 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800"
                >
                  Proceed to Payment
                </button>
              )}
              <button
                onClick={() => setConfirmationReceipt(null)}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800"
              >
                Close Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          MODAL: SIMULATED PAYMENT GATEWAY
         =================================================================== */}
      {payingReservation && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSimulatedPayment}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="border-b border-slate-200 pb-3">
              <div className="text-xs font-mono text-slate-500">SIMULATED PAYMENT GATEWAY</div>
              <h4 className="text-base font-bold text-slate-900 mt-0.5">
                Pay for Booking {payingReservation.reservationCode}
              </h4>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Location & Slot</span>
                <span className="font-medium text-slate-900">
                  {payingReservation.locationName} · [ {payingReservation.slotNumber} ]
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-slate-900 pt-1">
                <span>Payable Amount</span>
                <span className="font-mono tabular-nums">
                  ₹{(payingReservation.session?.finalAmount ?? payingReservation.estimatedAmount).toFixed(2)}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">Select Payment Method</label>
              <div className="grid grid-cols-2 gap-2">
                {(['UPI', 'CARD', 'NET_BANKING', 'WALLET'] as PaymentMethod[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`py-2.5 px-3 rounded-lg border text-xs font-mono font-medium text-left ${
                      paymentMethod === m
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPayingReservation(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 text-xs rounded-lg hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 bg-emerald-700 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800"
              >
                {busy ? 'Processing...' : 'Complete Simulated Payment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
