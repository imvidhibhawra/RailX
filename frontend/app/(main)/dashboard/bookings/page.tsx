'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { formatCurrency } from '@/lib/utils';
import {
  Search,
  Ticket,
  Calendar,
  Download,
  X,
  RefreshCw,
  Train,
  ChevronRight,
  Clock,
  AlertCircle,
} from 'lucide-react';

type TabType = 'upcoming' | 'completed' | 'cancelled';

const mockBookings = {
  upcoming: [
    { id: '1', pnr: 'RXAB12CD34', trainName: 'Rajdhani Express', trainNumber: '12301', from: 'New Delhi', to: 'Howrah', date: '2026-06-15', departure: '16:55', arrival: '09:55', status: 'CONFIRMED', class: 'AC 3 Tier', passengers: 2, totalAmount: 3850 },
    { id: '2', pnr: 'RX98EF76GH', trainName: 'Shatabdi Express', trainNumber: '12002', from: 'New Delhi', to: 'Bhopal', date: '2026-06-22', departure: '06:15', arrival: '15:45', status: 'CONFIRMED', class: 'Chair Car', passengers: 1, totalAmount: 1650 },
  ],
  completed: [
    { id: '3', pnr: 'RXMN45OP67', trainName: 'Tamil Nadu Express', trainNumber: '12621', from: 'New Delhi', to: 'Chennai', date: '2026-05-20', departure: '22:30', arrival: '08:30', status: 'COMPLETED', class: 'AC 2 Tier', passengers: 3, totalAmount: 8900 },
    { id: '4', pnr: 'RXQR89ST01', trainName: 'Duronto Express', trainNumber: '12259', from: 'New Delhi', to: 'Kolkata', date: '2026-05-10', departure: '20:05', arrival: '10:05', status: 'COMPLETED', class: 'AC 3 Tier', passengers: 2, totalAmount: 4200 },
  ],
  cancelled: [
    { id: '5', pnr: 'RXUV23WX45', trainName: 'Karnataka Express', trainNumber: '12627', from: 'New Delhi', to: 'Bangalore', date: '2026-05-05', departure: '21:30', arrival: '06:40', status: 'CANCELLED', class: 'Sleeper', passengers: 1, totalAmount: 980 },
  ],
};

export default function BookingsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>('upcoming');
  const [pnrSearch, setPnrSearch] = useState('');
  const [showCancelModal, setShowCancelModal] = useState<string | null>(null);

  const tabs: { key: TabType; label: string; count: number }[] = [
    { key: 'upcoming', label: 'Upcoming', count: mockBookings.upcoming.length },
    { key: 'completed', label: 'Completed', count: mockBookings.completed.length },
    { key: 'cancelled', label: 'Cancelled', count: mockBookings.cancelled.length },
  ];

  const filteredBookings = mockBookings[activeTab].filter(
    (b) => !pnrSearch || b.pnr.toLowerCase().includes(pnrSearch.toLowerCase())
  );

  const statusColors: Record<string, string> = {
    CONFIRMED: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    COMPLETED: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    CANCELLED: 'bg-red-500/10 text-red-600 dark:text-red-400',
    WAITLISTED: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  };

  return (
    <div className="min-h-screen bg-background pt-24 pb-32">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-bold mb-6">My Bookings</h1>
        </motion.div>

        {/* PNR Search */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              value={pnrSearch}
              onChange={(e) => setPnrSearch(e.target.value)}
              placeholder="Search by PNR number..."
              className="w-full pl-11 pr-4 py-3 bg-card border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            />
          </div>
        </motion.div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                activeTab === tab.key
                  ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-lg'
                  : 'bg-muted hover:bg-muted/80 text-muted-foreground'
              }`}
            >
              {tab.label}
              <span className="ml-2 px-1.5 py-0.5 rounded-full text-xs bg-white/20">
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Booking Cards */}
        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
            className="space-y-4">
            {filteredBookings.length === 0 ? (
              <div className="text-center py-16">
                <Ticket className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
                <h3 className="text-lg font-semibold mb-2">No bookings found</h3>
                <p className="text-muted-foreground text-sm mb-4">
                  {pnrSearch ? 'No bookings match your search.' : `You don't have any ${activeTab} bookings.`}
                </p>
                <button onClick={() => router.push('/')}
                  className="px-6 py-2.5 bg-gradient-to-r from-indigo-500 to-violet-500 text-white font-medium rounded-xl text-sm">
                  Book a Train
                </button>
              </div>
            ) : (
              filteredBookings.map((booking, i) => (
                <motion.div
                  key={booking.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="p-5 rounded-xl bg-card border border-border/50 hover:border-primary/20 transition-all"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-semibold">{booking.trainName}</p>
                      <p className="text-sm text-muted-foreground">
                        {booking.trainNumber} • {booking.class} • {booking.passengers} passenger(s)
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[booking.status] || ''}`}>
                      {booking.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 mb-4">
                    <div>
                      <p className="font-bold">{booking.departure}</p>
                      <p className="text-xs text-muted-foreground">{booking.from}</p>
                    </div>
                    <div className="flex-1 flex items-center">
                      <div className="w-2 h-2 rounded-full bg-emerald-500" />
                      <div className="flex-1 h-px bg-border mx-2 border-dashed" />
                      <Train className="h-4 w-4 text-primary" />
                      <div className="flex-1 h-px bg-border mx-2 border-dashed" />
                      <div className="w-2 h-2 rounded-full bg-rose-500" />
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{booking.arrival}</p>
                      <p className="text-xs text-muted-foreground">{booking.to}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-border/30">
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1 font-mono">
                        <Ticket className="h-3 w-3" /> {booking.pnr}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" /> {booking.date}
                      </span>
                      <span className="font-medium text-foreground">
                        {formatCurrency(booking.totalAmount)}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      {activeTab === 'upcoming' && (
                        <button onClick={() => setShowCancelModal(booking.id)}
                          className="px-3 py-1.5 text-xs text-red-500 hover:bg-red-500/10 rounded-lg transition-colors">
                          Cancel
                        </button>
                      )}
                      <button className="px-3 py-1.5 text-xs text-primary hover:bg-primary/10 rounded-lg transition-colors flex items-center gap-1">
                        <Download className="h-3 w-3" /> Download
                      </button>
                      {activeTab === 'completed' && (
                        <button onClick={() => router.push('/')}
                          className="px-3 py-1.5 text-xs text-primary hover:bg-primary/10 rounded-lg transition-colors flex items-center gap-1">
                          <RefreshCw className="h-3 w-3" /> Rebook
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </motion.div>
        </AnimatePresence>

        {/* Cancel Modal */}
        <AnimatePresence>
          {showCancelModal && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={() => setShowCancelModal(null)}>
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                className="bg-card rounded-2xl p-6 max-w-md w-full shadow-2xl border border-border/50"
                onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-10 w-10 rounded-full bg-red-500/10 flex items-center justify-center">
                    <AlertCircle className="h-5 w-5 text-red-500" />
                  </div>
                  <h3 className="text-lg font-bold">Cancel Booking?</h3>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  Are you sure you want to cancel this booking? Your refund will be processed based on the cancellation policy.
                </p>
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 mb-6">
                  <p className="text-sm text-amber-700 dark:text-amber-400">
                    <strong>Estimated refund:</strong> ₹2,850 (after ₹120 cancellation charge)
                  </p>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setShowCancelModal(null)}
                    className="flex-1 py-2.5 bg-muted text-muted-foreground font-medium rounded-xl">
                    Keep Booking
                  </button>
                  <button onClick={() => setShowCancelModal(null)}
                    className="flex-1 py-2.5 bg-red-500 text-white font-medium rounded-xl">
                    Cancel Ticket
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
