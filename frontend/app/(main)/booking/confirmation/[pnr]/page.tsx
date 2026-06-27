'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import { useBookingStore } from '@/store/bookingStore';
import { formatCurrency } from '@/lib/utils';
import QRCode from 'react-qr-code';
import {
  Download,
  Share2,
  CalendarPlus,
  Train,
  MapPin,
  Clock,
  Copy,
  Check,
  PartyPopper,
  Navigation,
} from 'lucide-react';

// Confetti particles
function Confetti() {
  const colors = ['#6366f1', '#8b5cf6', '#a78bfa', '#f59e0b', '#10b981', '#ec4899', '#3b82f6'];
  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {Array.from({ length: 50 }).map((_, i) => (
        <motion.div
          key={i}
          initial={{
            x: Math.random() * (typeof window !== 'undefined' ? window.innerWidth : 1000),
            y: -20,
            rotate: 0,
            opacity: 1,
          }}
          animate={{
            y: typeof window !== 'undefined' ? window.innerHeight + 20 : 1000,
            rotate: Math.random() * 720 - 360,
            opacity: 0,
          }}
          transition={{
            duration: Math.random() * 3 + 2,
            delay: Math.random() * 1,
            ease: 'easeOut',
          }}
          className="absolute w-3 h-3 rounded-sm"
          style={{
            backgroundColor: colors[i % colors.length],
            left: `${Math.random() * 100}%`,
          }}
        />
      ))}
    </div>
  );
}

export default function ConfirmationPage() {
  const params = useParams();
  const router = useRouter();
  const pnrParam = params.pnr as string;
  const { selectedTrain, passengers, selectedSeats, travelClass, pnr: storedPnr, fareBreakdown } = useBookingStore();
  const [copied, setCopied] = useState(false);
  const [showConfetti, setShowConfetti] = useState(true);

  useEffect(() => {
    // If no PNR stored, the user navigated here directly — redirect to search
    if (!storedPnr) {
      router.push('/search');
      return;
    }
    const timer = setTimeout(() => setShowConfetti(false), 5000);
    return () => clearTimeout(timer);
  }, [storedPnr, router]);

  const handleCopyPNR = () => {
    navigator.clipboard.writeText(pnrParam);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = () => {
    const text = `🚂 RailX Booking Confirmed!\n\nPNR: ${pnrParam}\nTrain: ${selectedTrain?.name || 'N/A'}\n${selectedTrain?.fromStation || ''} → ${selectedTrain?.toStation || ''}\nPassengers: ${passengers.length}\n\nTrack at: https://railx.in/track/${pnrParam}`;
    if (navigator.share) {
      navigator.share({ title: 'RailX Booking', text });
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    }
  };

  const handleAddToCalendar = () => {
    const title = `Train: ${selectedTrain?.name || pnrParam}`;
    const details = `PNR: ${pnrParam}\n${selectedTrain?.fromStation || ''} → ${selectedTrain?.toStation || ''}`;
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&details=${encodeURIComponent(details)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="min-h-screen bg-background pt-24 pb-32">
      {showConfetti && <Confetti />}

      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        {/* Success Header */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 200 }}
          className="text-center mb-8"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: 'spring' }}
            className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/30"
          >
            <PartyPopper className="h-10 w-10 text-white" />
          </motion.div>
          <h1 className="text-3xl font-bold mb-2">Booking Confirmed! 🎉</h1>
          <p className="text-muted-foreground">Your tickets have been booked successfully</p>
        </motion.div>

        {/* PNR Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-6 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-purple-500 text-white mb-6 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
          <div className="relative">
            <p className="text-sm text-white/70 mb-1 uppercase tracking-wider">PNR Number</p>
            <div className="flex items-center gap-3 mb-4">
              <h2 className="text-3xl font-bold font-mono tracking-widest">{pnrParam}</h2>
              <button onClick={handleCopyPNR} className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors">
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <div className="flex items-center gap-6 text-sm text-white/80">
              <span className="flex items-center gap-1">
                <Train className="h-4 w-4" /> {selectedTrain?.number || '12301'}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" /> {selectedTrain?.departureTime || '16:55'}
              </span>
              <span>{travelClass.replace('_', ' ')}</span>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Ticket Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Train Details */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
              className="p-5 rounded-xl bg-card border border-border/50">
              <h3 className="font-semibold mb-4">Train Details</h3>
              <div className="flex items-center gap-4">
                <div className="text-center">
                  <p className="text-xl font-bold">{selectedTrain?.departureTime || '16:55'}</p>
                  <p className="text-sm text-muted-foreground">{selectedTrain?.fromStation || 'New Delhi'}</p>
                </div>
                <div className="flex-1 flex flex-col items-center">
                  <p className="text-xs text-muted-foreground mb-1">{selectedTrain?.duration || '17h 0m'}</p>
                  <div className="w-full h-px bg-border relative">
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-emerald-500" />
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-rose-500" />
                    <MapPin className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 h-4 w-4 text-primary" />
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-xl font-bold">{selectedTrain?.arrivalTime || '09:55'}</p>
                  <p className="text-sm text-muted-foreground">{selectedTrain?.toStation || 'Howrah'}</p>
                </div>
              </div>
            </motion.div>

            {/* Passenger Table */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
              className="rounded-xl bg-card border border-border/50 overflow-hidden">
              <div className="p-5 border-b border-border/50">
                <h3 className="font-semibold">Passenger Details</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">#</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">Name</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">Age/Gender</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">Coach</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">Berth</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(passengers.length > 0 ? passengers : [
                      { id: '1', name: 'Aarav Sharma', age: 28, gender: 'MALE' },
                      { id: '2', name: 'Priya Sharma', age: 26, gender: 'FEMALE' },
                    ]).map((p, i) => {
                      const seat = selectedSeats[i];
                      return (
                        <tr key={p.id} className="border-b border-border/20 last:border-0">
                          <td className="px-4 py-3">{i + 1}</td>
                          <td className="px-4 py-3 font-medium">{p.name}</td>
                          <td className="px-4 py-3">{p.age}/{p.gender.charAt(0)}</td>
                          <td className="px-4 py-3">{seat?.coachNumber || `B${i + 1}`}</td>
                          <td className="px-4 py-3">{seat?.seatNumber || (i * 3 + 1)} ({seat?.seatType?.replace('_', ' ') || 'Lower'})</td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                              Confirmed
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </div>

          {/* QR Code & Actions */}
          <div className="space-y-4">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
              className="p-5 rounded-xl bg-card border border-border/50 text-center">
              <h3 className="font-semibold mb-4">Scan Ticket</h3>
              <div className="bg-white p-4 rounded-xl inline-block mb-3">
                <QRCode value={`RAILX-PNR-${pnrParam}`} size={160} />
              </div>
              <p className="text-xs text-muted-foreground">Show this QR at the station for quick entry</p>
            </motion.div>

            {/* Action Buttons */}
            <div className="space-y-2">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full py-3 bg-gradient-to-r from-indigo-500 to-violet-500 text-white font-semibold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25"
              >
                <Download className="h-4 w-4" />
                Download Ticket (PDF)
              </motion.button>

              <button onClick={handleShare}
                className="w-full py-3 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium rounded-xl flex items-center justify-center gap-2 border border-emerald-500/20 hover:bg-emerald-500/20 transition-colors">
                <Share2 className="h-4 w-4" />
                Share via WhatsApp
              </button>

              <button onClick={handleAddToCalendar}
                className="w-full py-3 bg-muted text-muted-foreground font-medium rounded-xl flex items-center justify-center gap-2 hover:bg-muted/80 transition-colors">
                <CalendarPlus className="h-4 w-4" />
                Add to Google Calendar
              </button>

              <button onClick={() => router.push('/dashboard')}
                className="w-full py-3 bg-muted text-muted-foreground font-medium rounded-xl flex items-center justify-center gap-2 hover:bg-muted/80 transition-colors">
                <Navigation className="h-4 w-4" />
                Go to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
