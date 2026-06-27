'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useBookingStore } from '@/store/bookingStore';
import { formatCurrency } from '@/lib/utils';
import {
  CreditCard,
  Smartphone,
  Building2,
  Wallet,
  Clock,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Shield,
  ChevronLeft,
} from 'lucide-react';

const paymentMethods = [
  { id: 'upi', label: 'UPI', icon: Smartphone, description: 'Google Pay, PhonePe, Paytm' },
  { id: 'card', label: 'Credit/Debit Card', icon: CreditCard, description: 'Visa, Mastercard, RuPay' },
  { id: 'netbanking', label: 'Net Banking', icon: Building2, description: 'All major banks' },
  { id: 'wallet', label: 'Wallet', icon: Wallet, description: 'Paytm, Mobikwik, Amazon Pay' },
];

const banks = [
  'State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank',
  'Punjab National Bank', 'Bank of Baroda', 'Kotak Mahindra', 'Yes Bank',
  'IndusInd Bank', 'Federal Bank', 'IDBI Bank', 'Canara Bank',
];

function generatePNR(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'RX';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export default function PaymentPage() {
  const router = useRouter();
  const { passengers, selectedTrain, selectedSeats, travelClass, fareBreakdown, setPnr } = useBookingStore();
  const [selectedMethod, setSelectedMethod] = useState('upi');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success' | 'failed'>('idle');
  const [attempts, setAttempts] = useState(0);
  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes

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
      return;
    }
    if (!fareBreakdown) {
      router.push('/book/review');
    }
  }, [selectedTrain, passengers.length, selectedSeats.length, fareBreakdown, router]);

  const totalFare = fareBreakdown?.totalFare ?? 0;

  // Countdown timer
  useEffect(() => {
    if (timeLeft <= 0) {
      setPaymentStatus('failed');
      return;
    }
    if (paymentStatus === 'success') return;
    const timer = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft, paymentStatus]);

  const formatTimer = useCallback((seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, []);

  const handlePayment = async () => {
    if (attempts >= 3) {
      setPaymentStatus('failed');
      return;
    }
    setIsProcessing(true);
    setPaymentStatus('processing');

    // Simulate payment processing (2-3 seconds)
    const delay = 2000 + Math.floor(Math.random() * 1000);
    await new Promise((resolve) => setTimeout(resolve, delay));

    // Always succeed in this mock (no random failures)
    setPaymentStatus('success');
    const pnr = generatePNR();
    setPnr(pnr);
    setIsProcessing(false);
    setTimeout(() => router.push(`/booking/confirmation/${pnr}`), 2000);
  };

  if (paymentStatus === 'success') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200 }}
          className="text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: 'spring' }}
            className="w-20 h-20 mx-auto mb-6 rounded-full bg-emerald-500 flex items-center justify-center"
          >
            <CheckCircle className="h-10 w-10 text-white" />
          </motion.div>
          <h2 className="text-2xl font-bold mb-2">Payment Successful!</h2>
          <p className="text-muted-foreground">Redirecting to your booking confirmation...</p>
          <div className="mt-4 w-8 h-8 mx-auto">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
              className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full"
            />
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-24 pb-32">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {['Passengers', 'Seats', 'Review', 'Payment'].map((step, i) => (
              <div key={step} className="flex items-center">
                <div className="flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-500/25">
                  {i + 1 < 4 ? '✓' : i + 1}
                </div>
                <span className="ml-2 text-sm hidden sm:block font-semibold">{step}</span>
                {i < 3 && <div className="w-8 sm:w-16 lg:w-24 h-0.5 mx-2 bg-indigo-500" />}
              </div>
            ))}
          </div>
        </div>

        {/* Timer */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`mb-6 p-4 rounded-xl flex items-center justify-between ${
            timeLeft <= 120
              ? 'bg-red-500/10 border border-red-500/30'
              : 'bg-amber-500/10 border border-amber-500/30'
          }`}
        >
          <div className="flex items-center gap-2">
            {timeLeft <= 120 ? (
              <AlertTriangle className="h-5 w-5 text-red-500" />
            ) : (
              <Clock className="h-5 w-5 text-amber-500" />
            )}
            <span className="text-sm font-medium">
              {timeLeft <= 0
                ? 'Session expired! Please start a new booking.'
                : timeLeft <= 120
                ? 'Hurry! Your seats will be released soon.'
                : 'Complete payment before seats are released.'}
            </span>
          </div>
          <span className={`text-lg font-bold font-mono ${timeLeft <= 120 ? 'text-red-500 animate-pulse' : 'text-amber-600 dark:text-amber-400'}`}>
            {formatTimer(Math.max(0, timeLeft))}
          </span>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <h1 className="text-2xl font-bold">Payment</h1>

            {/* Payment Methods */}
            <div className="space-y-3">
              {paymentMethods.map((method) => (
                <motion.button
                  key={method.id}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => setSelectedMethod(method.id)}
                  className={`w-full p-4 rounded-xl border text-left transition-all flex items-center gap-4 ${
                    selectedMethod === method.id
                      ? 'border-primary/50 bg-primary/5 shadow-md'
                      : 'border-border/50 bg-card hover:border-primary/20'
                  }`}
                >
                  <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                    selectedMethod === method.id ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                  }`}>
                    <method.icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{method.label}</p>
                    <p className="text-xs text-muted-foreground">{method.description}</p>
                  </div>
                  <div className={`w-5 h-5 rounded-full border-2 ${
                    selectedMethod === method.id ? 'border-primary bg-primary' : 'border-border'
                  } flex items-center justify-center`}>
                    {selectedMethod === method.id && (
                      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-2 h-2 rounded-full bg-white" />
                    )}
                  </div>
                </motion.button>
              ))}
            </div>

            {/* UPI Section */}
            {selectedMethod === 'upi' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="p-5 rounded-xl bg-card border border-border/50">
                <h3 className="font-semibold mb-4">Enter UPI ID</h3>
                <div className="flex gap-2">
                  <input
                    placeholder="yourname@upi"
                    className="flex-1 px-4 py-2.5 bg-background border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  <button className="px-4 py-2.5 bg-muted text-sm font-medium rounded-xl hover:bg-muted/80">Verify</button>
                </div>
                <p className="text-xs text-muted-foreground mt-3">Or pay using UPI apps: GPay, PhonePe, Paytm, BHIM</p>
              </motion.div>
            )}

            {/* Net Banking Section */}
            {selectedMethod === 'netbanking' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="p-5 rounded-xl bg-card border border-border/50">
                <h3 className="font-semibold mb-4">Select Your Bank</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {banks.map((bank) => (
                    <button key={bank} className="p-3 text-sm rounded-lg border border-border/50 hover:border-primary/30 hover:bg-primary/5 transition-all text-left truncate">
                      {bank}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Card Section */}
            {selectedMethod === 'card' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="p-5 rounded-xl bg-card border border-border/50 space-y-4">
                <h3 className="font-semibold">Card Details</h3>
                <input placeholder="Card Number" className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
                <div className="grid grid-cols-2 gap-3">
                  <input placeholder="MM/YY" className="px-4 py-2.5 bg-background border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
                  <input placeholder="CVV" type="password" className="px-4 py-2.5 bg-background border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
                </div>
                <input placeholder="Card Holder Name" className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
              </motion.div>
            )}

            {/* Failed State */}
            {paymentStatus === 'failed' && attempts < 3 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-500" />
                  <span className="text-sm font-medium text-red-600 dark:text-red-400">
                    Payment failed. {3 - attempts} attempt(s) remaining.
                  </span>
                </div>
                <button
                  onClick={handlePayment}
                  className="px-4 py-2 bg-red-500 text-white text-sm font-medium rounded-lg flex items-center gap-1"
                >
                  <RefreshCw className="h-3 w-3" /> Retry
                </button>
              </motion.div>
            )}
          </div>

          {/* Order Summary Sidebar */}
          <div>
            <div className="sticky top-24 space-y-4">
              <div className="p-5 rounded-xl bg-card border border-border/50">
                <h3 className="font-semibold mb-4">Order Summary</h3>
                {selectedTrain && (
                  <div className="mb-4 pb-4 border-b border-border/30">
                    <p className="text-sm font-medium">{selectedTrain.name}</p>
                    <p className="text-xs text-muted-foreground">{selectedTrain.number} • {selectedTrain.fromStation} → {selectedTrain.toStation}</p>
                  </div>
                )}
                <div className="text-sm space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Passengers</span>
                    <span>{passengers.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Class</span>
                    <span>{travelClass.replace('_', ' ')}</span>
                  </div>
                </div>
                <div className="border-t border-border pt-3 mt-3 flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span className="text-primary">{formatCurrency(totalFare)}</span>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handlePayment}
                disabled={isProcessing || timeLeft <= 0 || attempts >= 3}
                className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-semibold rounded-xl shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <>
                    <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                      className="w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Shield className="h-5 w-5" />
                    Pay {formatCurrency(totalFare)}
                  </>
                )}
              </motion.button>

              <button
                onClick={() => router.push('/book/review')}
                className="w-full py-3 bg-muted text-muted-foreground font-medium rounded-xl flex items-center justify-center gap-2"
              >
                <ChevronLeft className="h-5 w-5" /> Back to Review
              </button>

              <div className="text-center">
                <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                  <Shield className="h-3 w-3" />
                  Secured by Razorpay • 256-bit SSL encryption
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
