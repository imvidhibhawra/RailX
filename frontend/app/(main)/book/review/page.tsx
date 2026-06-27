'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useBookingStore } from '@/store/bookingStore';
import { formatCurrency } from '@/lib/utils';
import {
  ChevronLeft,
  ChevronRight,
  Shield,
  UtensilsCrossed,
  Tag,
  AlertCircle,
  Check,
  Edit,
  Receipt,
  Info,
} from 'lucide-react';

const classBasePrice: Record<string, number> = {
  SL: 450,
  THIRD_AC: 1250,
  SECOND_AC: 1850,
  FIRST_AC: 3200,
  CC: 750,
  EC: 2000,
};

export default function ReviewPage() {
  const router = useRouter();
  const {
    selectedTrain,
    passengers,
    selectedSeats,
    travelClass,
    travelInsurance,
    setTravelInsurance,
    mealPreference,
    setMealPreference,
    promoCode,
    setPromoCode,
    promoDiscount,
    setPromoDiscount,
    setFareBreakdown,
    setStep,
  } = useBookingStore();

  const [promoInput, setPromoInput] = useState(promoCode);
  const [promoError, setPromoError] = useState('');
  const [promoApplied, setPromoApplied] = useState(!!promoCode);

  // Redirect guards
  useEffect(() => {
    if (!selectedTrain) {
      router.push('/search');
      return;
    }
    if (passengers.length === 0) {
      router.push('/book/passengers');
      return;
    }
    if (selectedSeats.length === 0) {
      router.push('/book/seat-selection');
    }
  }, [selectedTrain, passengers.length, selectedSeats.length, router]);

  // Fare calculation per the spec
  const baseFare = passengers.length * (classBasePrice[travelClass] || 1250);
  const reservationCharge = passengers.length * 40;
  const gst = Math.round(baseFare * 0.05);
  const convenienceFee = 25;
  const insuranceAmount = travelInsurance ? passengers.length * 35 : 0;
  const discount = promoDiscount;
  const totalFare = baseFare + reservationCharge + gst + convenienceFee + insuranceAmount - discount;

  // Store fareBreakdown whenever it changes
  useEffect(() => {
    setFareBreakdown({
      baseFare,
      reservationCharge,
      gst,
      convenienceFee,
      insuranceAmount,
      discount,
      totalFare,
    });
  }, [baseFare, reservationCharge, gst, convenienceFee, insuranceAmount, discount, totalFare, setFareBreakdown]);

  const handleApplyPromo = () => {
    if (!promoInput.trim()) {
      setPromoError('Enter a promo code');
      return;
    }
    const upper = promoInput.toUpperCase();
    const subtotal = baseFare + reservationCharge + gst + convenienceFee + insuranceAmount;

    if (upper === 'RAILX10') {
      const discountAmount = Math.round(subtotal * 0.10);
      setPromoCode(upper);
      setPromoDiscount(discountAmount);
      setPromoApplied(true);
      setPromoError('');
    } else if (upper === 'FIRST15') {
      const discountAmount = Math.round(subtotal * 0.15);
      setPromoCode(upper);
      setPromoDiscount(discountAmount);
      setPromoApplied(true);
      setPromoError('');
    } else {
      setPromoError('Invalid promo code');
    }
  };

  const handleProceedToPayment = () => {
    setStep(4);
    router.push('/book/payment');
  };

  return (
    <div className="min-h-screen bg-background pt-24 pb-32">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {['Passengers', 'Seats', 'Review', 'Payment'].map((step, i) => (
              <div key={step} className="flex items-center">
                <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold transition-all ${
                  i + 1 <= 3 ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-500/25' : 'bg-muted text-muted-foreground'
                }`}>
                  {i + 1 < 3 ? '✓' : i + 1}
                </div>
                <span className={`ml-2 text-sm hidden sm:block ${i + 1 <= 3 ? 'font-semibold' : 'text-muted-foreground'}`}>
                  {step}
                </span>
                {i < 3 && <div className={`w-8 sm:w-16 lg:w-24 h-0.5 mx-2 ${i < 3 ? 'bg-indigo-500' : 'bg-muted'}`} />}
              </div>
            ))}
          </div>
        </div>

        <h1 className="text-2xl font-bold mb-6">Review Your Booking</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Train Details */}
            {selectedTrain && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-5 rounded-xl bg-card border border-border/50">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-lg">{selectedTrain.name}</h3>
                    <p className="text-sm text-muted-foreground">{selectedTrain.number} • {selectedTrain.type}</p>
                  </div>
                  <button onClick={() => { setStep(1); router.push('/search'); }} className="text-xs text-primary hover:underline flex items-center gap-1">
                    <Edit className="h-3 w-3" /> Change
                  </button>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <p className="text-xl font-bold">{selectedTrain.departureTime}</p>
                    <p className="text-xs text-muted-foreground">{selectedTrain.fromStation}</p>
                  </div>
                  <div className="flex-1 flex flex-col items-center">
                    <p className="text-xs text-muted-foreground mb-1">{selectedTrain.duration}</p>
                    <div className="w-full h-px bg-border relative">
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-emerald-500" />
                      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-rose-500" />
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-xl font-bold">{selectedTrain.arrivalTime}</p>
                    <p className="text-xs text-muted-foreground">{selectedTrain.toStation}</p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Passengers & Seats */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="p-5 rounded-xl bg-card border border-border/50">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Passengers & Seats</h3>
                <button onClick={() => { setStep(1); router.push('/book/passengers'); }} className="text-xs text-primary hover:underline flex items-center gap-1">
                  <Edit className="h-3 w-3" /> Edit
                </button>
              </div>
              <div className="space-y-3">
                {passengers.map((p, i) => {
                  const seat = selectedSeats[i];
                  return (
                    <div key={p.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white text-xs font-bold">
                          {i + 1}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{p.name}</p>
                          <p className="text-xs text-muted-foreground">{p.age} yrs • {p.gender} • {p.berthPreference.replace('_', ' ')}</p>
                        </div>
                      </div>
                      {seat && (
                        <div className="text-right">
                          <p className="text-sm font-medium">Coach {seat.coachNumber}</p>
                          <p className="text-xs text-muted-foreground">Seat {seat.seatNumber} • {seat.seatType.replace('_', ' ')}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </motion.div>

            {/* Meal Preference */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="p-5 rounded-xl bg-card border border-border/50">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <UtensilsCrossed className="h-4 w-4 text-primary" />
                Meal Preference
              </h3>
              <div className="flex flex-wrap gap-3">
                {['None', 'Veg', 'Non-Veg', 'Jain'].map((meal) => (
                  <button
                    key={meal}
                    onClick={() => setMealPreference(meal === 'None' ? '' : meal)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      (meal === 'None' && !mealPreference) || mealPreference === meal
                        ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-md'
                        : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                    }`}
                  >
                    {meal === 'Veg' && '🥗 '}
                    {meal === 'Non-Veg' && '🍗 '}
                    {meal === 'Jain' && '🥬 '}
                    {meal}
                  </button>
                ))}
              </div>
            </motion.div>

            {/* Travel Insurance */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="p-5 rounded-xl bg-card border border-border/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Shield className="h-5 w-5 text-emerald-500" />
                  <div>
                    <h3 className="font-semibold">Travel Insurance</h3>
                    <p className="text-sm text-muted-foreground">₹35 per passenger • Covers delays, cancellations & accidents</p>
                  </div>
                </div>
                <button
                  onClick={() => setTravelInsurance(!travelInsurance)}
                  className={`relative w-12 h-6 rounded-full transition-colors ${
                    travelInsurance ? 'bg-emerald-500' : 'bg-muted'
                  }`}
                >
                  <motion.div
                    animate={{ x: travelInsurance ? 24 : 2 }}
                    className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm"
                  />
                </button>
              </div>
            </motion.div>

            {/* Promo Code */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="p-5 rounded-xl bg-card border border-border/50">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Tag className="h-4 w-4 text-primary" />
                Promo Code
              </h3>
              {promoApplied ? (
                <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-500" />
                    <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                      {promoCode} applied — You save {formatCurrency(promoDiscount)}
                    </span>
                  </div>
                  <button onClick={() => { setPromoApplied(false); setPromoCode(''); setPromoDiscount(0); setPromoInput(''); }}
                    className="text-xs text-red-500 hover:underline">Remove</button>
                </div>
              ) : (
                <div>
                  <div className="flex gap-2">
                    <input
                      value={promoInput}
                      onChange={(e) => { setPromoInput(e.target.value); setPromoError(''); }}
                      placeholder="Enter promo code"
                      className="flex-1 px-4 py-2.5 bg-background border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleApplyPromo}
                      className="px-6 py-2.5 bg-primary text-primary-foreground font-medium rounded-xl text-sm"
                    >
                      Apply
                    </motion.button>
                  </div>
                  {promoError && (
                    <p className="text-xs text-red-500 mt-2 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" /> {promoError}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                    <Info className="h-3 w-3" /> Try: RAILX10 (10% off), FIRST15 (15% off)
                  </p>
                </div>
              )}
            </motion.div>

            {/* Cancellation Policy */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="p-5 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <h3 className="font-semibold mb-2 text-amber-700 dark:text-amber-400">Cancellation Policy</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• 48+ hours before: Full refund minus ₹60 per passenger</li>
                <li>• 12-48 hours before: 50% refund</li>
                <li>• Less than 12 hours: No refund (chart prepared)</li>
              </ul>
            </motion.div>
          </div>

          {/* Fare Breakdown Sidebar */}
          <div>
            <div className="sticky top-24 space-y-4">
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="p-5 rounded-xl bg-card border border-border/50">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-primary" />
                  Fare Breakdown
                </h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Base Fare ({passengers.length} × {formatCurrency(classBasePrice[travelClass] || 1250)})</span>
                    <span>{formatCurrency(baseFare)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Reservation Charge</span>
                    <span>{formatCurrency(reservationCharge)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">GST (5%)</span>
                    <span>{formatCurrency(gst)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Convenience Fee</span>
                    <span>{formatCurrency(convenienceFee)}</span>
                  </div>
                  {insuranceAmount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Travel Insurance</span>
                      <span>{formatCurrency(insuranceAmount)}</span>
                    </div>
                  )}
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>Promo Discount</span>
                      <span>-{formatCurrency(discount)}</span>
                    </div>
                  )}
                  <div className="border-t border-border pt-3 flex justify-between font-bold text-base">
                    <span>Total</span>
                    <span className="text-primary">{formatCurrency(totalFare)}</span>
                  </div>
                </div>
              </motion.div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleProceedToPayment}
                className="w-full py-3.5 bg-gradient-to-r from-indigo-500 to-violet-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2"
              >
                Proceed to Payment
                <ChevronRight className="h-5 w-5" />
              </motion.button>

              <button
                onClick={() => { setStep(2); router.push('/book/seat-selection'); }}
                className="w-full py-3 bg-muted text-muted-foreground font-medium rounded-xl flex items-center justify-center gap-2 hover:bg-muted/80 transition-colors"
              >
                <ChevronLeft className="h-5 w-5" /> Back
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
