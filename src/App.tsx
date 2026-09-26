/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ParkingLocation, ParkingSlot, ParkingRate, parkingApi } from './services/api';
import { ParkingSlotMap } from './components/ParkingSlotMap';
import { JavaPhaseExplorer } from './components/JavaPhaseExplorer';
import { UserPortal, UserTab } from './pages/UserPortal';
import { AdminPortal, AdminTab } from './pages/AdminPortal';
import { LogOut, Shield, UserCheck, Code2, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';

type MainView = 'landing' | 'auth' | 'user' | 'admin' | 'phase1';

const SmartParkingShell: React.FC = () => {
  const { user, login, register, logout } = useAuth();

  const [view, setView] = useState<MainView>('landing');
  const [userTab, setUserTab] = useState<UserTab>('dashboard');
  const [adminTab, setAdminTab] = useState<AdminTab>('analytics');

  // Public overview state
  const [locations, setLocations] = useState<ParkingLocation[]>([]);
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [rates, setRates] = useState<ParkingRate[]>([]);
  const [selectedLocId, setSelectedLocId] = useState<number>(1);

  // Auth form state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('arjun.sharma@example.com');
  const [password, setPassword] = useState('User@1234');
  const [phone, setPhone] = useState('9845012345');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    Promise.all([
      parkingApi.getLocations(),
      parkingApi.getSlots({ locationId: selectedLocId }),
      parkingApi.getRates(),
    ])
      .then(([locs, slts, rts]) => {
        setLocations(locs);
        setSlots(slts);
        setRates(rts);
      })
      .catch(() => {});
  }, [selectedLocId, view]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      if (authMode === 'login') {
        const loggedIn = await login(email, password);
        setView(loggedIn.role === 'ADMIN' ? 'admin' : 'user');
      } else {
        const registered = await register({ name, email, password, phone });
        setView(registered.role === 'ADMIN' ? 'admin' : 'user');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Authentication failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail: string, demoPass: string) => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const loggedIn = await login(demoEmail, demoPass);
      setView(loggedIn.role === 'ADMIN' ? 'admin' : 'user');
    } catch (err: any) {
      setAuthError(err.message);
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* =====================================================================
          TOP BAR CONTRACT: 3 Zones (Brand Wordmark — 4 Nav Links — Actions)
         ===================================================================== */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => setView('landing')}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap"
        >
          SmartParking
        </button>

        {/* Zone 2: 4 Clean Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => setView('landing')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap ${
              view === 'landing' ? 'text-slate-900 underline underline-offset-8 decoration-2' : ''
            }`}
          >
            Live Deck
          </button>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                setAuthMode('login');
                setView('auth');
              } else {
                setView('user');
              }
            }}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap ${
              view === 'user' ? 'text-slate-900 underline underline-offset-8 decoration-2' : ''
            }`}
          >
            User Portal
          </button>
          <button
            type="button"
            onClick={() => {
              if (user?.role === 'ADMIN') {
                setView('admin');
              } else {
                setEmail('admin@smartparking.com');
                setPassword('Admin@123');
                setAuthMode('login');
                setView('auth');
              }
            }}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap ${
              view === 'admin' ? 'text-slate-900 underline underline-offset-8 decoration-2' : ''
            }`}
          >
            Admin Console
          </button>
          <button
            type="button"
            onClick={() => setView('phase1')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap ${
              view === 'phase1' ? 'text-slate-900 underline underline-offset-8 decoration-2' : ''
            }`}
          >
            Spring Boot Code (P1–P12)
          </button>
        </nav>

        {/* Zone 3: 1-2 Primary Actions */}
        <div className="flex items-center gap-3">
          {!user ? (
            <>
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('arjun.sharma@example.com', 'User@1234')}
                className="hidden sm:inline-flex px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                Demo User
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setView('auth');
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Sign In
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setView(user.role === 'ADMIN' ? 'admin' : 'user')}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                {user.role === 'ADMIN' ? 'Admin Dashboard' : 'My Dashboard'}
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setView('landing');
                }}
                className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* =====================================================================
          MAIN VIEWPORT CONTAINER
         ===================================================================== */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* 1. LANDING / LIVE DECK OVERVIEW */}
        {view === 'landing' && (
          <div className="space-y-8">
            {/* Hero Section */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-2xl space-y-3">
                <div className="text-xs font-mono text-emerald-700 font-semibold">
                  Smart Parking Management System · Full-Stack Academic & Production Suite
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  Real-Time Slot Reservation, Dynamic Fee Calculation & Gate Check-In
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Reserve verified CAR, EV, BIKE, and Accessible parking bays across multi-location hubs with automated conflict detection, dynamic hourly billing, and role-based Admin analytics.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleQuickDemoLogin('arjun.sharma@example.com', 'User@1234')}
                    className="px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Launch as User (Arjun Sharma)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDemoLogin('admin@smartparking.com', 'Admin@123')}
                    className="px-4 py-2.5 bg-emerald-700 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <Shield className="w-4 h-4" />
                    <span>Launch Admin Console</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('phase1')}
                    className="px-4 py-2.5 border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-100 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <Code2 className="w-4 h-4" />
                    <span>Inspect Phase 1 Java Spring Boot Files</span>
                  </button>
                </div>
              </div>

              {/* Dynamic Rate Summary Box */}
              <div className="lg:w-80 border border-slate-200 rounded-xl p-5 bg-slate-50 shrink-0">
                <div className="text-xs font-semibold text-slate-900 mb-2">
                  Backend Dynamic Pricing Formula
                </div>
                <div className="space-y-2 text-xs font-mono tabular-nums">
                  {rates.map((r) => (
                    <div key={r.id} className="flex items-center justify-between py-1 border-b border-slate-200/80">
                      <span className="font-semibold text-slate-800">{r.vehicleType}</span>
                      <span className="text-slate-600">
                        ₹{r.firstHourRate} 1st hr · +₹{r.hourlyRate}/hr
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 text-[11px] text-slate-500">
                  Example: 3 hours for CAR = ₹30 + ₹20 + ₹20 = ₹70.00
                </div>
              </div>
            </div>

            {/* Location Selector Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {locations.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => setSelectedLocId(loc.id)}
                  className={`p-5 rounded-xl border text-left transition-colors bg-white ${
                    selectedLocId === loc.id
                      ? 'border-slate-900 ring-2 ring-slate-900/10'
                      : 'border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">{loc.name}</span>
                    <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                      {loc.availableSlots} / {loc.totalSlots} Available
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-1">{loc.address}</p>
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-mono text-slate-500 tabular-nums">
                    <span>Occupied: {loc.occupiedSlots}</span>
                    <span>Reserved: {loc.reservedSlots}</span>
                    <span>{loc.openingTime}–{loc.closingTime}</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Interactive Live Parking Deck Map */}
            <ParkingSlotMap
              slots={slots}
              onSelectSlot={() => {
                if (user) {
                  setUserTab('locations');
                  setView('user');
                } else {
                  setAuthMode('login');
                  setView('auth');
                }
              }}
            />
          </div>
        )}

        {/* 2. LOGIN & REGISTRATION VIEW */}
        {view === 'auth' && (
          <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
            <div>
              <div className="text-xs font-mono text-slate-500">JWT AUTHENTICATION & RBAC</div>
              <h2 className="text-xl font-bold text-slate-900 mt-1">
                {authMode === 'login' ? 'Sign In to SmartParking' : 'Create User Account'}
              </h2>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError(null);
                }}
                className={`py-2 text-xs font-medium rounded-md transition-colors ${
                  authMode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError(null);
                }}
                className={`py-2 text-xs font-medium rounded-md transition-colors ${
                  authMode === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Register
              </button>
            </div>

            {authError && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Full Name (min 3 characters)
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Siddharth Rao"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Password (min 8 characters)
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                  required
                />
              </div>

              {authMode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Indian Mobile Number (10 digits)
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9845012345"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                    required
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-2.5 px-4 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-2"
              >
                <span>{authBusy ? 'Authenticating...' : authMode === 'login' ? 'Sign In' : 'Register Account'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Seeded Credentials Helper */}
            <div className="pt-4 border-t border-slate-200 space-y-2">
              <div className="text-xs font-semibold text-slate-700">Seeded Database Accounts (One-Click Fill)</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('admin@smartparking.com', 'Admin@123')}
                  className="p-2.5 text-left border border-slate-200 rounded-lg hover:bg-slate-50 text-xs"
                >
                  <div className="font-semibold text-slate-900">Admin Account</div>
                  <div className="font-mono text-[11px] text-slate-500 truncate">admin@smartparking.com</div>
                  <div className="font-mono text-[11px] text-emerald-700">Pass: Admin@123</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('arjun.sharma@example.com', 'User@1234')}
                  className="p-2.5 text-left border border-slate-200 rounded-lg hover:bg-slate-50 text-xs"
                >
                  <div className="font-semibold text-slate-900">User Account</div>
                  <div className="font-mono text-[11px] text-slate-500 truncate">arjun.sharma@example.com</div>
                  <div className="font-mono text-[11px] text-emerald-700">Pass: User@1234</div>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 3. PROTECTED USER PORTAL */}
        {view === 'user' && (
          user ? (
            <UserPortal activeTab={userTab} setActiveTab={setUserTab} />
          ) : (
            <div className="text-center py-12 bg-white border border-slate-200 rounded-xl">
              <p className="text-sm text-slate-600 mb-3">Please sign in to access the User Portal.</p>
              <button
                onClick={() => setView('auth')}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-medium rounded-lg"
              >
                Go to Sign In
              </button>
            </div>
          )
        )}

        {/* 4. PROTECTED ADMIN PORTAL */}
        {view === 'admin' && (
          user?.role === 'ADMIN' ? (
            <AdminPortal activeTab={adminTab} setActiveTab={setAdminTab} />
          ) : (
            <div className="max-w-lg mx-auto text-center py-12 px-6 bg-white border border-slate-200 rounded-xl space-y-3">
              <div className="text-xs font-mono text-red-600 font-semibold">HTTP 403 FORBIDDEN · RBAC PROTECTED</div>
              <h3 className="text-base font-bold text-slate-900">Administrator Privileges Required</h3>
              <p className="text-xs text-slate-600">
                Only authenticated users with the <code className="font-mono">ADMIN</code> role can access{' '}
                <code className="font-mono">/api/admin/**</code> endpoints and the Admin Console.
              </p>
              <button
                onClick={() => handleQuickDemoLogin('admin@smartparking.com', 'Admin@123')}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800"
              >
                Sign In as Default Admin (admin@smartparking.com)
              </button>
            </div>
          )
        )}

        {/* 5. PHASE 1 SPRING BOOT CODE & DATABASE EXPLORER */}
        {view === 'phase1' && <JavaPhaseExplorer />}
      </main>

      {/* Quiet Academic Footer */}
      <footer className="bg-white border-t border-slate-200 px-6 py-4 mt-12">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div>Smart Parking Management System · Java 17, Spring Boot 3.3.4, MySQL 8.0, React + Vite</div>
          <div className="flex items-center gap-4">
            <button onClick={() => setView('landing')} className="hover:text-slate-900">
              Live Deck
            </button>
            <button onClick={() => setView('phase1')} className="hover:text-slate-900">
              Phase 1 Blueprint
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <SmartParkingShell />
    </AuthProvider>
  );
}
