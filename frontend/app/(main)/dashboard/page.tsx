'use client';

import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { formatCurrency } from '@/lib/utils';
import {
  Train,
  Ticket,
  TrendingUp,
  Award,
  Calendar,
  ArrowRight,
  Star,
  Clock,
  MapPin,
  BarChart3,
  Sparkles,
  RefreshCw,
} from 'lucide-react';

// Mock dashboard data
const upcomingTrips = [
  {
    id: '1', pnr: 'RXAB12CD34', trainName: 'Rajdhani Express', trainNumber: '12301',
    from: 'New Delhi', to: 'Howrah', date: '2026-06-15', departure: '16:55',
    arrival: '09:55', status: 'CONFIRMED', class: 'AC 3 Tier',
  },
  {
    id: '2', pnr: 'RX98EF76GH', trainName: 'Shatabdi Express', trainNumber: '12002',
    from: 'New Delhi', to: 'Bhopal', date: '2026-06-22', departure: '06:15',
    arrival: '15:45', status: 'CONFIRMED', class: 'Chair Car',
  },
];

const recentActivity = [
  { id: 1, text: 'Booked Rajdhani Express to Howrah', time: '2 hours ago', icon: Ticket },
  { id: 2, text: 'Earned 250 loyalty points', time: '2 hours ago', icon: Star },
  { id: 3, text: 'Profile updated successfully', time: '1 day ago', icon: RefreshCw },
  { id: 4, text: 'Completed trip to Chennai', time: '3 days ago', icon: Train },
];

const spendingData = [
  { month: 'Jan', amount: 4500 },
  { month: 'Feb', amount: 3200 },
  { month: 'Mar', amount: 7800 },
  { month: 'Apr', amount: 2100 },
  { month: 'May', amount: 5600 },
  { month: 'Jun', amount: 4200 },
];
const maxSpend = Math.max(...spendingData.map((d) => d.amount));

const recommendations = [
  { from: 'Delhi', to: 'Mumbai', price: 1250, train: 'Rajdhani Express' },
  { from: 'Delhi', to: 'Jaipur', price: 450, train: 'Shatabdi Express' },
  { from: 'Delhi', to: 'Agra', price: 350, train: 'Gatimaan Express' },
];

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuthStore();

  const loyaltyPoints = user?.loyaltyPoints || 2500;
  const tier = user?.tier || 'GOLD';
  const tierColors: Record<string, string> = {
    SILVER: 'from-gray-400 to-gray-600',
    GOLD: 'from-yellow-400 to-amber-600',
    PLATINUM: 'from-violet-400 to-purple-600',
  };

  const stats = [
    { label: 'Total Bookings', value: '24', icon: Ticket, color: 'from-blue-500 to-indigo-600' },
    { label: 'Upcoming Trips', value: '2', icon: Calendar, color: 'from-emerald-500 to-green-600' },
    { label: 'Loyalty Points', value: loyaltyPoints.toLocaleString(), icon: Award, color: tierColors[tier] || 'from-yellow-400 to-amber-600' },
    { label: 'Total Spent', value: '₹27.5K', icon: TrendingUp, color: 'from-rose-500 to-pink-600' },
  ];

  return (
    <div className="min-h-screen bg-background pt-24 pb-32">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Welcome Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="text-3xl font-bold mb-1">
            Welcome back, {user?.name?.split(' ')[0] || 'Traveller'} 👋
          </h1>
          <p className="text-muted-foreground">Here&apos;s your travel overview</p>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              whileHover={{ y: -4 }}
              className="p-5 rounded-xl bg-card border border-border/50 hover:shadow-lg transition-all"
            >
              <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center mb-3 shadow-lg`}>
                <stat.icon className="h-5 w-5 text-white" />
              </div>
              <p className="text-2xl font-bold">{stat.value}</p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Upcoming Trips */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">Upcoming Trips</h2>
                <button onClick={() => router.push('/dashboard/bookings')}
                  className="text-sm text-primary hover:underline flex items-center gap-1">
                  View All <ArrowRight className="h-3 w-3" />
                </button>
              </div>
              <div className="space-y-4">
                {upcomingTrips.map((trip, i) => (
                  <motion.div
                    key={trip.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 + i * 0.1 }}
                    whileHover={{ scale: 1.01 }}
                    className="p-5 rounded-xl bg-card border border-border/50 hover:border-primary/20 cursor-pointer transition-all"
                    onClick={() => router.push(`/booking/confirmation/${trip.pnr}`)}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-semibold">{trip.trainName}</p>
                        <p className="text-sm text-muted-foreground">{trip.trainNumber} • {trip.class}</p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        {trip.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <div>
                        <p className="font-bold">{trip.departure}</p>
                        <p className="text-xs text-muted-foreground">{trip.from}</p>
                      </div>
                      <div className="flex-1 flex items-center">
                        <div className="w-2 h-2 rounded-full bg-emerald-500" />
                        <div className="flex-1 h-px bg-border mx-2" />
                        <Train className="h-4 w-4 text-primary" />
                        <div className="flex-1 h-px bg-border mx-2" />
                        <div className="w-2 h-2 rounded-full bg-rose-500" />
                      </div>
                      <div className="text-right">
                        <p className="font-bold">{trip.arrival}</p>
                        <p className="text-xs text-muted-foreground">{trip.to}</p>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-border/30 flex items-center justify-between text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {trip.date}</span>
                      <span className="font-mono">PNR: {trip.pnr}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Spending Chart */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
              className="p-5 rounded-xl bg-card border border-border/50">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  Spending Overview
                </h2>
                <span className="text-sm text-muted-foreground">Last 6 months</span>
              </div>
              <div className="flex items-end gap-3 h-40">
                {spendingData.map((d, i) => (
                  <div key={d.month} className="flex-1 flex flex-col items-center gap-2">
                    <span className="text-xs text-muted-foreground">{formatCurrency(d.amount)}</span>
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${(d.amount / maxSpend) * 100}%` }}
                      transition={{ delay: 0.6 + i * 0.1, duration: 0.5 }}
                      className="w-full rounded-t-lg bg-gradient-to-t from-indigo-500 to-violet-400 min-h-[4px]"
                    />
                    <span className="text-xs text-muted-foreground">{d.month}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Loyalty Card */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
              <div className={`p-5 rounded-xl bg-gradient-to-br ${tierColors[tier] || 'from-yellow-400 to-amber-600'} text-white relative overflow-hidden`}>
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
                <div className="relative">
                  <div className="flex items-center gap-2 mb-3">
                    <Award className="h-5 w-5" />
                    <span className="text-sm font-medium uppercase tracking-wider">{tier} Member</span>
                  </div>
                  <p className="text-3xl font-bold mb-1">{loyaltyPoints.toLocaleString()}</p>
                  <p className="text-sm text-white/80">Loyalty Points</p>
                  <div className="mt-4 pt-3 border-t border-white/20">
                    <div className="flex justify-between text-xs text-white/70">
                      <span>Next tier: {tier === 'SILVER' ? 'Gold' : tier === 'GOLD' ? 'Platinum' : 'Max'}</span>
                      <span>{tier === 'PLATINUM' ? '✓' : `${tier === 'SILVER' ? 1000 - loyaltyPoints : 5000 - loyaltyPoints} pts away`}</span>
                    </div>
                    {tier !== 'PLATINUM' && (
                      <div className="mt-2 h-1.5 rounded-full bg-white/20 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${tier === 'SILVER' ? (loyaltyPoints / 1000) * 100 : (loyaltyPoints / 5000) * 100}%` }}
                          transition={{ delay: 0.8, duration: 1 }}
                          className="h-full rounded-full bg-white"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Recent Activity */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
              className="p-5 rounded-xl bg-card border border-border/50">
              <h3 className="font-semibold mb-4">Recent Activity</h3>
              <div className="space-y-3">
                {recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-start gap-3">
                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <activity.icon className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm">{activity.text}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {activity.time}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Recommendations */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
              className="p-5 rounded-xl bg-card border border-border/50">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                Recommended for You
              </h3>
              <div className="space-y-2">
                {recommendations.map((rec, i) => (
                  <button
                    key={i}
                    onClick={() => router.push(`/search?from=${rec.from}&to=${rec.to}`)}
                    className="w-full p-3 rounded-lg bg-muted/50 hover:bg-muted text-left transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">{rec.from} → {rec.to}</p>
                        <p className="text-xs text-muted-foreground">{rec.train}</p>
                      </div>
                      <span className="text-sm font-semibold text-primary">
                        {formatCurrency(rec.price)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>

            {/* Quick Rebook */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => router.push('/')}
              className="w-full py-3 bg-gradient-to-r from-indigo-500 to-violet-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Book New Journey
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  );
}
