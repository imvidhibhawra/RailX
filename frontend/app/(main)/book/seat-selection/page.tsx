'use client';

import { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useBookingStore } from '@/store/bookingStore';
import {
  ChevronLeft,
  ChevronRight,
  Info,
  RotateCcw,
} from 'lucide-react';

type SeatStatus = 'available' | 'booked' | 'selected' | 'ladies' | 'senior';

interface SeatData {
  id: string;
  number: number;
  type: string;
  status: SeatStatus;
}

const seatColors: Record<SeatStatus, string> = {
  available: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/30 cursor-pointer',
  booked: 'bg-red-500/20 border-red-500/30 text-red-400 cursor-not-allowed opacity-60',
  selected: 'bg-indigo-500 border-indigo-400 text-white shadow-lg shadow-indigo-500/30',
  ladies: 'bg-pink-500/20 border-pink-500/40 text-pink-600 dark:text-pink-400 hover:bg-pink-500/30 cursor-pointer',
  senior: 'bg-purple-500/20 border-purple-500/40 text-purple-600 dark:text-purple-400 hover:bg-purple-500/30 cursor-pointer',
};

const seatLabels: Record<string, string> = {
  LOWER: 'LB',
  MIDDLE: 'MB',
  UPPER: 'UB',
  SIDE_LOWER: 'SL',
  SIDE_UPPER: 'SU',
  WINDOW: 'W',
  AISLE: 'A',
  MIDDLE_SEAT: 'M',
};

// Generate mock seats for a coach
function generateCoachSeats(coachType: string, coachNumber: string): SeatData[] {
  const totalSeats = coachType === 'SL' ? 72 : coachType === 'FIRST_AC' ? 24 : 64;
  const seats: SeatData[] = [];

  for (let i = 1; i <= totalSeats; i++) {
    let type: string;
    let status: SeatStatus;

    // Determine seat type
    if (coachType === 'SL' || coachType === 'THIRD_AC' || coachType === 'SECOND_AC') {
      const pos = i % 8;
      switch (pos) {
        case 1: case 4: type = 'LOWER'; break;
        case 2: case 5: type = 'MIDDLE'; break;
        case 3: case 6: type = 'UPPER'; break;
        case 7: type = 'SIDE_LOWER'; break;
        case 0: type = 'SIDE_UPPER'; break;
        default: type = 'LOWER';
      }
    } else if (coachType === 'FIRST_AC') {
      type = (i % 4 <= 2 && i % 4 > 0) ? 'LOWER' : 'UPPER';
    } else {
      const pos = i % 5;
      switch (pos) {
        case 1: case 0: type = 'WINDOW'; break;
        case 2: case 4: type = 'AISLE'; break;
        default: type = 'MIDDLE_SEAT';
      }
    }

    // Random status (weighted) — use deterministic seed based on seat position
    const pseudoRand = ((i * 7 + coachNumber.charCodeAt(0) * 13) % 100) / 100;
    if (i <= 6 && type === 'LOWER') {
      status = 'ladies';
    } else if (i >= totalSeats - 3 && type === 'LOWER') {
      status = 'senior';
    } else if (pseudoRand < 0.35) {
      status = 'booked';
    } else {
      status = 'available';
    }

    seats.push({
      id: `${coachNumber}-${i}`,
      number: i,
      type,
      status,
    });
  }
  return seats;
}

const coaches = [
  { number: 'B1', type: 'THIRD_AC', label: 'B1 - AC 3 Tier' },
  { number: 'B2', type: 'THIRD_AC', label: 'B2 - AC 3 Tier' },
  { number: 'B3', type: 'THIRD_AC', label: 'B3 - AC 3 Tier' },
  { number: 'A1', type: 'SECOND_AC', label: 'A1 - AC 2 Tier' },
  { number: 'A2', type: 'SECOND_AC', label: 'A2 - AC 2 Tier' },
  { number: 'H1', type: 'FIRST_AC', label: 'H1 - First AC' },
  { number: 'S1', type: 'SL', label: 'S1 - Sleeper' },
  { number: 'S2', type: 'SL', label: 'S2 - Sleeper' },
];

export default function SeatSelectionPage() {
  const router = useRouter();
  const { passengers, selectedSeats, selectSeat, deselectSeat, setSelectedSeats, setStep, selectedTrain } = useBookingStore();
  const [currentCoachIndex, setCurrentCoachIndex] = useState(0);
  const currentCoach = coaches[currentCoachIndex];

  useEffect(() => {
    if (!selectedTrain) {
      router.push('/search');
      return;
    }
    if (passengers.length === 0) {
      router.push('/book/passengers');
    }
  }, [selectedTrain, passengers.length, router]);

  const coachSeats = useMemo(
    () => generateCoachSeats(currentCoach.type, currentCoach.number),
    [currentCoach.type, currentCoach.number]
  );

  const seatsByCompartment = useMemo(() => {
    const compartments: SeatData[][] = [];
    const seatsPerGroup = currentCoach.type === 'FIRST_AC' ? 4 : 8;
    for (let i = 0; i < coachSeats.length; i += seatsPerGroup) {
      compartments.push(coachSeats.slice(i, i + seatsPerGroup));
    }
    return compartments;
  }, [coachSeats, currentCoach.type]);

  const handleSeatClick = (seat: SeatData) => {
    if (seat.status === 'booked') return;

    const isSelected = selectedSeats.some((s) => s.seatId === seat.id);
    if (isSelected) {
      deselectSeat(seat.id);
    } else {
      if (selectedSeats.length >= passengers.length) return;
      selectSeat({
        seatId: seat.id,
        coachNumber: currentCoach.number,
        seatNumber: seat.number,
        seatType: seat.type,
        passengerId: passengers[selectedSeats.length]?.id || '',
      });
    }
  };

  const getSeatDisplayStatus = (seat: SeatData): SeatStatus => {
    if (selectedSeats.some((s) => s.seatId === seat.id)) return 'selected';
    return seat.status;
  };

  const handleAutoAssign = () => {
    setSelectedSeats([]);
    const available = coachSeats.filter((s) => s.status !== 'booked');
    const autoSelected = available.slice(0, passengers.length);
    autoSelected.forEach((seat, i) => {
      selectSeat({
        seatId: seat.id,
        coachNumber: currentCoach.number,
        seatNumber: seat.number,
        seatType: seat.type,
        passengerId: passengers[i]?.id || '',
      });
    });
  };

  const handleNext = () => {
    setStep(3);
    router.push('/book/review');
  };

  return (
    <div className="min-h-screen bg-background pt-24 pb-32">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {['Passengers', 'Seat Selection', 'Review', 'Payment'].map((step, i) => (
              <div key={step} className="flex items-center">
                <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold transition-all ${
                  i + 1 <= 2
                    ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-500/25'
                    : 'bg-muted text-muted-foreground'
                }`}>
                  {i + 1 < 2 ? '✓' : i + 1}
                </div>
                <span className={`ml-2 text-sm hidden sm:block ${i + 1 <= 2 ? 'font-semibold' : 'text-muted-foreground'}`}>
                  {step}
                </span>
                {i < 3 && <div className={`w-8 sm:w-16 lg:w-24 h-0.5 mx-2 ${i < 2 ? 'bg-indigo-500' : 'bg-muted'}`} />}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Seat Map */}
          <div className="lg:col-span-3">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-2xl font-bold">Select Your Seats</h1>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleAutoAssign}
                className="px-4 py-2 bg-muted text-sm font-medium rounded-lg hover:bg-muted/80 transition-colors flex items-center gap-2"
              >
                <RotateCcw className="h-4 w-4" />
                Auto-Assign
              </motion.button>
            </div>

            {/* Coach Navigator */}
            <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
              <button
                onClick={() => setCurrentCoachIndex(Math.max(0, currentCoachIndex - 1))}
                disabled={currentCoachIndex === 0}
                className="p-2 rounded-lg bg-muted hover:bg-muted/80 disabled:opacity-40 transition-colors flex-shrink-0"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {coaches.map((coach, i) => (
                <button
                  key={coach.number}
                  onClick={() => setCurrentCoachIndex(i)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all flex-shrink-0 ${
                    i === currentCoachIndex
                      ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-lg'
                      : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                  }`}
                >
                  {coach.number}
                </button>
              ))}
              <button
                onClick={() => setCurrentCoachIndex(Math.min(coaches.length - 1, currentCoachIndex + 1))}
                disabled={currentCoachIndex === coaches.length - 1}
                className="p-2 rounded-lg bg-muted hover:bg-muted/80 disabled:opacity-40 transition-colors flex-shrink-0"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-4 mb-6 p-3 rounded-xl bg-muted/50">
              {[
                { status: 'available' as SeatStatus, label: 'Available' },
                { status: 'booked' as SeatStatus, label: 'Booked' },
                { status: 'selected' as SeatStatus, label: 'Selected' },
                { status: 'ladies' as SeatStatus, label: 'Ladies' },
                { status: 'senior' as SeatStatus, label: 'Senior' },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2 text-xs">
                  <div className={`w-5 h-5 rounded border ${seatColors[item.status]} flex items-center justify-center text-[8px]`}>
                    {item.status === 'selected' ? '✓' : ''}
                  </div>
                  <span className="text-muted-foreground">{item.label}</span>
                </div>
              ))}
            </div>

            {/* Coach Layout */}
            <motion.div
              key={currentCoach.number}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
              className="p-6 rounded-2xl bg-card border border-border/50 overflow-x-auto"
            >
              <div className="text-center text-sm font-semibold text-muted-foreground mb-4">
                {currentCoach.label} — {coachSeats.length} berths
              </div>

              <div className="space-y-3 min-w-[300px]">
                {seatsByCompartment.map((compartment, ci) => (
                  <div key={ci} className="flex items-center gap-1">
                    <div className="text-[10px] text-muted-foreground w-6 text-right mr-1">{ci + 1}</div>
                    <div className="flex-1 flex flex-wrap gap-1.5">
                      {compartment.map((seat) => {
                        const displayStatus = getSeatDisplayStatus(seat);
                        return (
                          <motion.button
                            key={seat.id}
                            whileHover={seat.status !== 'booked' ? { scale: 1.1 } : undefined}
                            whileTap={seat.status !== 'booked' ? { scale: 0.9 } : undefined}
                            onClick={() => handleSeatClick(seat)}
                            disabled={seat.status === 'booked'}
                            className={`w-10 h-10 rounded-lg border text-[10px] font-semibold flex flex-col items-center justify-center transition-all ${seatColors[displayStatus]}`}
                            title={`Seat ${seat.number} - ${seat.type}`}
                          >
                            <span>{seat.number}</span>
                            <span className="text-[8px] opacity-70">{seatLabels[seat.type] || seat.type.charAt(0)}</span>
                          </motion.button>
                        );
                      })}
                    </div>
                    {ci < seatsByCompartment.length - 1 && (
                      <div className="w-full h-px bg-border/30 mt-1" />
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Selected Seats */}
            <div className="p-4 rounded-xl bg-card border border-border/50">
              <h3 className="font-semibold mb-3 text-sm">Selected Seats ({selectedSeats.length}/{passengers.length})</h3>
              {selectedSeats.length === 0 ? (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Info className="h-3 w-3" />
                  Click on seats to select
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedSeats.map((seat, i) => (
                    <div key={seat.seatId} className="flex items-center justify-between p-2 rounded-lg bg-muted/50 text-sm">
                      <div>
                        <span className="font-medium">{passengers[i]?.name || 'Passenger'}</span>
                        <p className="text-xs text-muted-foreground">
                          Coach {seat.coachNumber} • Seat {seat.seatNumber} • {seat.seatType.replace('_', ' ')}
                        </p>
                      </div>
                      <button
                        onClick={() => deselectSeat(seat.seatId)}
                        className="text-red-400 hover:text-red-500 text-xs"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Navigation */}
            <div className="space-y-3">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleNext}
                disabled={selectedSeats.length === 0}
                className="w-full py-3 bg-gradient-to-r from-indigo-500 to-violet-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continue to Review
                <ChevronRight className="h-5 w-5" />
              </motion.button>
              <button
                onClick={() => { setStep(1); router.push('/book/passengers'); }}
                className="w-full py-3 bg-muted text-muted-foreground font-medium rounded-xl flex items-center justify-center gap-2 hover:bg-muted/80 transition-colors"
              >
                <ChevronLeft className="h-5 w-5" />
                Back
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
