import React from 'react';
import { ParkingSlot, SlotType } from '../services/api';
import { ArrowDown, Car, Zap, Bike, Accessibility, CheckCircle2, Clock, Ban, Wrench } from 'lucide-react';

interface ParkingSlotMapProps {
  slots: ParkingSlot[];
  selectedSlotId?: number | null;
  onSelectSlot?: (slot: ParkingSlot) => void;
  interactive?: boolean;
}

const ZONES: { type: SlotType; label: string; rateHint: string; icon: React.ReactNode }[] = [
  { type: 'CAR', label: 'Car Area', rateHint: '₹30 first hr · ₹20/addl hr', icon: <Car className="w-4 h-4" /> },
  { type: 'EV', label: 'EV Charging Area', rateHint: '₹25 first hr · ₹15/addl hr', icon: <Zap className="w-4 h-4" /> },
  { type: 'BIKE', label: 'Two-Wheeler (Bike) Area', rateHint: '₹15 first hr · ₹10/addl hr', icon: <Bike className="w-4 h-4" /> },
  { type: 'DISABLED', label: 'Accessible / Disabled Area', rateHint: '₹10 first hr · ₹10/addl hr', icon: <Accessibility className="w-4 h-4" /> },
];

export const ParkingSlotMap: React.FC<ParkingSlotMapProps> = ({
  slots,
  selectedSlotId,
  onSelectSlot,
  interactive = true,
}) => {
  const getSlotStyles = (slot: ParkingSlot, isSelected: boolean) => {
    if (isSelected) {
      return {
        card: 'border-2 border-emerald-700 bg-emerald-100 text-emerald-950 ring-2 ring-emerald-600/30 cursor-pointer',
        statusText: 'Selected',
        icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />,
      };
    }

    switch (slot.status) {
      case 'AVAILABLE':
        return {
          card: 'border border-emerald-300 bg-emerald-50/80 text-emerald-950 hover:bg-emerald-100/80 hover:border-emerald-500 cursor-pointer transition-colors',
          statusText: 'Available',
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
        };
      case 'RESERVED':
        return {
          card: 'border border-amber-300 bg-amber-50/90 text-amber-950 cursor-not-allowed opacity-90',
          statusText: 'Reserved',
          icon: <Clock className="w-3.5 h-3.5 text-amber-600" />,
        };
      case 'OCCUPIED':
        return {
          card: 'border border-red-300 bg-red-50/90 text-red-950 cursor-not-allowed opacity-90',
          statusText: 'Occupied',
          icon: <Ban className="w-3.5 h-3.5 text-red-600" />,
        };
      case 'MAINTENANCE':
      default:
        return {
          card: 'border border-slate-300 bg-slate-100 text-slate-600 cursor-not-allowed opacity-75',
          statusText: 'Maintenance',
          icon: <Wrench className="w-3.5 h-3.5 text-slate-500" />,
        };
    }
  };

  return (
    <div className="border border-slate-200 bg-white rounded-xl p-6">
      {/* Legend & Gate Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-slate-200">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Live Parking Deck Layout</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {interactive
              ? 'Click any green Available bay to configure your reservation.'
              : 'Real-time spatial telemetry across all parking bays.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" />
            <span>Available ({slots.filter((s) => s.status === 'AVAILABLE').length})</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-amber-500 inline-block" />
            <span>Reserved ({slots.filter((s) => s.status === 'RESERVED').length})</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-red-500 inline-block" />
            <span>Occupied ({slots.filter((s) => s.status === 'OCCUPIED').length})</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-slate-400 inline-block" />
            <span>Maintenance ({slots.filter((s) => s.status === 'MAINTENANCE').length})</span>
          </span>
        </div>
      </div>

      {/* ENTRY INDICATOR */}
      <div className="flex flex-col items-center justify-center mb-6">
        <div className="px-4 py-1.5 bg-slate-900 text-white text-xs font-mono tracking-wider rounded-md flex items-center gap-2">
          <span>ENTRY GATE</span>
          <ArrowDown className="w-3.5 h-3.5 text-emerald-400" />
        </div>
        <div className="h-4 w-px bg-slate-300" />
      </div>

      {/* ZONES */}
      <div className="space-y-6">
        {ZONES.map((zone) => {
          const zoneSlots = slots.filter((s) => s.slotType === zone.type);
          if (zoneSlots.length === 0) return null;

          return (
            <div key={zone.type} className="border border-slate-200 rounded-lg p-4 bg-slate-50/50">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-slate-200/80">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  {zone.icon}
                  <span>{zone.label}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-xs font-normal text-slate-500 tabular-nums">
                    {zoneSlots.filter((s) => s.status === 'AVAILABLE').length} of {zoneSlots.length} open
                  </span>
                </div>
                <span className="text-xs text-slate-500 font-mono tabular-nums">{zone.rateHint}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {zoneSlots.map((slot) => {
                  const isSelected = selectedSlotId === slot.id;
                  const style = getSlotStyles(slot, isSelected);
                  const canClick = interactive && slot.status === 'AVAILABLE' && onSelectSlot;

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!canClick}
                      onClick={() => canClick && onSelectSlot(slot)}
                      className={`p-3 rounded-lg text-left flex flex-col justify-between min-h-[84px] ${style.card}`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="font-mono text-sm font-semibold tracking-tight tabular-nums">
                          [ {slot.slotNumber} ]
                        </span>
                        {style.icon}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs">
                        <span className="font-medium">{style.statusText}</span>
                        <span className="text-[11px] opacity-75 font-mono">{slot.slotType}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* EXIT INDICATOR */}
      <div className="flex flex-col items-center justify-center mt-6">
        <div className="h-4 w-px bg-slate-300" />
        <div className="px-4 py-1.5 bg-slate-800 text-white text-xs font-mono tracking-wider rounded-md flex items-center gap-2">
          <ArrowDown className="w-3.5 h-3.5 text-amber-400" />
          <span>EXIT GATE</span>
        </div>
      </div>
    </div>
  );
};
