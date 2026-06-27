'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import {
  Train,
  ArrowRightLeft,
  CalendarDays,
  Users,
  Search,
  MapPin,
  Clock,
  Shield,
  Zap,
  Star,
  ChevronRight,
  Sparkles,
  TrendingUp,
  Award,
  ArrowRight,
} from 'lucide-react';
import { useSearchStore } from '@/store/searchStore';

// ── Station Autocomplete Data (Popular Stations) ──────────
const popularStations = [
  { code: 'NDLS', name: 'New Delhi', city: 'New Delhi' },
  { code: 'MMCT', name: 'Mumbai Central', city: 'Mumbai' },
  { code: 'MAS', name: 'Chennai Central', city: 'Chennai' },
  { code: 'HWH', name: 'Howrah Junction', city: 'Kolkata' },
  { code: 'SBC', name: 'Bangalore City', city: 'Bengaluru' },
  { code: 'HYB', name: 'Hyderabad Deccan', city: 'Hyderabad' },
  { code: 'ADI', name: 'Ahmedabad Junction', city: 'Ahmedabad' },
  { code: 'PUNE', name: 'Pune Junction', city: 'Pune' },
  { code: 'JP', name: 'Jaipur Junction', city: 'Jaipur' },
  { code: 'LKO', name: 'Lucknow Charbagh', city: 'Lucknow' },
  { code: 'BPL', name: 'Bhopal Junction', city: 'Bhopal' },
  { code: 'PNBE', name: 'Patna Junction', city: 'Patna' },
  { code: 'BSB', name: 'Varanasi Junction', city: 'Varanasi' },
  { code: 'AGC', name: 'Agra Cantt', city: 'Agra' },
  { code: 'CDG', name: 'Chandigarh', city: 'Chandigarh' },
];

const classOptions = [
  { value: 'SL', label: 'Sleeper (SL)' },
  { value: 'THIRD_AC', label: 'AC 3 Tier (3A)' },
  { value: 'SECOND_AC', label: 'AC 2 Tier (2A)' },
  { value: 'FIRST_AC', label: 'AC First Class (1A)' },
  { value: 'CC', label: 'AC Chair Car (CC)' },
  { value: 'EC', label: 'Exec. Chair Car (EC)' },
];

const popularRoutes = [
  { from: 'New Delhi', to: 'Mumbai', fromCode: 'NDLS', toCode: 'MMCT' },
  { from: 'Delhi', to: 'Kolkata', fromCode: 'NDLS', toCode: 'HWH' },
  { from: 'Mumbai', to: 'Goa', fromCode: 'CSMT', toCode: 'MAO' },
  { from: 'Delhi', to: 'Jaipur', fromCode: 'NDLS', toCode: 'JP' },
  { from: 'Chennai', to: 'Bangalore', fromCode: 'MAS', toCode: 'SBC' },
  { from: 'Delhi', to: 'Varanasi', fromCode: 'NDLS', toCode: 'BSB' },
];

const features = [
  {
    icon: Zap,
    title: 'Lightning Fast Booking',
    description: 'Book your tickets in under 60 seconds with our streamlined process.',
  },
  {
    icon: Shield,
    title: 'Secure Payments',
    description: '256-bit encryption with Razorpay for worry-free transactions.',
  },
  {
    icon: MapPin,
    title: 'Live Train Tracking',
    description: 'Real-time GPS tracking of your train with accurate ETA updates.',
  },
  {
    icon: Star,
    title: 'Loyalty Rewards',
    description: 'Earn points on every booking and unlock premium benefits.',
  },
];

const testimonials = [
  {
    name: 'Priya Menon',
    location: 'Mumbai',
    rating: 5,
    text: 'RailX completely changed how I book trains. The UI is stunning and booking takes just seconds!',
    avatar: 'PM',
  },
  {
    name: 'Rahul Gupta',
    location: 'Delhi',
    rating: 5,
    text: 'Finally a platform that respects my time. The seat selection feature is incredibly intuitive.',
    avatar: 'RG',
  },
  {
    name: 'Ananya Krishnan',
    location: 'Chennai',
    rating: 5,
    text: 'Love the loyalty program! Already at Gold tier and the rewards are genuinely useful.',
    avatar: 'AK',
  },
];

const stats = [
  { label: 'Active Trains', value: '12,000+', icon: Train },
  { label: 'Happy Passengers', value: '50L+', icon: Users },
  { label: 'Stations Connected', value: '8,000+', icon: MapPin },
  { label: 'Uptime', value: '99.9%', icon: TrendingUp },
];

// ── Station Autocomplete Component ────────────────────────
function StationInput({
  label,
  placeholder,
  value,
  onChange,
  icon,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (station: { code: string; name: string; city: string }) => void;
  icon: 'from' | 'to';
}) {
  const [query, setQuery] = useState(value);
  const [isOpen, setIsOpen] = useState(false);
  const [filtered, setFiltered] = useState(popularStations);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (val: string) => {
    setQuery(val);
    setIsOpen(true);
    const q = val.toLowerCase();
    setFiltered(
      popularStations.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q)
      )
    );
  };

  return (
    <div ref={ref} className="relative flex-1">
      <label className="block text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wider">
        {label}
      </label>
      <div className="relative">
        <MapPin
          className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 ${
            icon === 'from' ? 'text-emerald-500' : 'text-rose-500'
          }`}
        />
        <input
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={() => {
            setIsOpen(true);
            setFiltered(popularStations);
          }}
          className="w-full pl-10 pr-4 py-3 bg-background/50 border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all duration-300 placeholder:text-muted-foreground/50"
          id={`station-${icon}`}
        />
      </div>
      <AnimatePresence>
        {isOpen && filtered.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute top-full left-0 right-0 mt-2 bg-popover border border-border/50 rounded-xl shadow-2xl z-50 max-h-64 overflow-y-auto glass-card"
          >
            {filtered.map((station) => (
              <button
                key={station.code}
                onClick={() => {
                  onChange(station);
                  setQuery(`${station.name} (${station.code})`);
                  setIsOpen(false);
                }}
                className="w-full px-4 py-3 flex items-center gap-3 hover:bg-primary/10 transition-colors text-left border-b border-border/20 last:border-0"
              >
                <div className={`h-8 w-8 rounded-lg flex items-center justify-center text-xs font-bold ${
                  icon === 'from' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                }`}>
                  {station.code.slice(0, 2)}
                </div>
                <div>
                  <p className="text-sm font-medium">{station.name}</p>
                  <p className="text-xs text-muted-foreground">{station.code} • {station.city}</p>
                </div>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main Landing Page ─────────────────────────────────────
export default function LandingPage() {
  const router = useRouter();
  const {
    fromStation,
    toStation,
    date,
    travelClass,
    passengerCount,
    recentSearches,
    setFrom,
    setTo,
    setDate,
    setTravelClass,
    setPassengerCount,
    swapStations,
    addRecentSearch,
  } = useSearchStore();

  const [fromDisplay, setFromDisplay] = useState('');
  const [toDisplay, setToDisplay] = useState('');

  const handleSearch = () => {
    if (!fromStation || !toStation) return;
    addRecentSearch({
      from: fromStation,
      to: toStation,
      fromName: fromDisplay,
      toName: toDisplay,
      date,
    });
    const params = new URLSearchParams({
      from: fromStation,
      to: toStation,
      date: date || new Date().toISOString().split('T')[0],
      class: travelClass,
      passengers: String(passengerCount),
    });
    router.push(`/search?${params.toString()}`);
  };

  const handleSwap = () => {
    swapStations();
    const tempDisplay = fromDisplay;
    setFromDisplay(toDisplay);
    setToDisplay(tempDisplay);
  };

  const handlePopularRoute = (route: typeof popularRoutes[0]) => {
    setFrom(route.fromCode);
    setTo(route.toCode);
    setFromDisplay(`${route.from} (${route.fromCode})`);
    setToDisplay(`${route.to} (${route.toCode})`);
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="min-h-screen">
      {/* ── Hero Section ──────────────────────────────────── */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 dark:from-slate-950 dark:via-indigo-950 dark:to-purple-950" />
        <div className="absolute inset-0">
          <div className="absolute top-20 left-10 w-72 h-72 bg-indigo-500/20 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-500/15 rounded-full blur-[150px] animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-violet-500/10 rounded-full blur-[200px]" />
        </div>

        {/* Grid Pattern Overlay */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)`,
            backgroundSize: '60px 60px',
          }}
        />

        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
          {/* Hero Text */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-12"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/10 text-white/80 text-sm mb-6"
            >
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span>India&apos;s Most Advanced Railway Booking Platform</span>
            </motion.div>

            <h1 className="text-4xl sm:text-5xl lg:text-7xl font-bold text-white mb-6 leading-tight">
              Travel Smarter with{' '}
              <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-purple-400 bg-clip-text text-transparent">
                RailX
              </span>
            </h1>
            <p className="text-lg sm:text-xl text-white/60 max-w-2xl mx-auto">
              Experience next-generation train booking with real-time tracking,
              intelligent seat selection, and instant confirmations.
            </p>
          </motion.div>

          {/* Search Card */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="relative max-w-4xl mx-auto"
          >
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 rounded-2xl blur-lg opacity-30" />
            <div className="relative bg-card/90 backdrop-blur-xl border border-border/30 rounded-2xl p-6 sm:p-8 shadow-2xl">
              {/* Station Inputs Row */}
              <div className="flex flex-col sm:flex-row items-stretch gap-4 mb-6">
                <StationInput
                  label="From"
                  placeholder="Enter departure station"
                  value={fromDisplay}
                  onChange={(s) => {
                    setFrom(s.code);
                    setFromDisplay(`${s.name} (${s.code})`);
                  }}
                  icon="from"
                />

                {/* Swap Button */}
                <div className="flex items-end justify-center sm:pb-1">
                  <motion.button
                    whileHover={{ rotate: 180, scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    transition={{ duration: 0.4 }}
                    onClick={handleSwap}
                    className="h-10 w-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary hover:bg-primary/20 transition-colors"
                    aria-label="Swap stations"
                    id="swap-stations-btn"
                  >
                    <ArrowRightLeft className="h-4 w-4" />
                  </motion.button>
                </div>

                <StationInput
                  label="To"
                  placeholder="Enter arrival station"
                  value={toDisplay}
                  onChange={(s) => {
                    setTo(s.code);
                    setToDisplay(`${s.name} (${s.code})`);
                  }}
                  icon="to"
                />
              </div>

              {/* Date, Class, Passengers Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                {/* Date Picker */}
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wider">
                    Journey Date
                  </label>
                  <div className="relative">
                    <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary" />
                    <input
                      type="date"
                      min={today}
                      value={date || today}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-background/50 border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all duration-300"
                      id="journey-date"
                    />
                  </div>
                </div>

                {/* Class Selector */}
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wider">
                    Travel Class
                  </label>
                  <select
                    value={travelClass}
                    onChange={(e) => setTravelClass(e.target.value)}
                    className="w-full px-4 py-3 bg-background/50 border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all duration-300 appearance-none cursor-pointer"
                    id="travel-class"
                  >
                    {classOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Passenger Count */}
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wider">
                    Passengers
                  </label>
                  <div className="relative">
                    <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary" />
                    <select
                      value={passengerCount}
                      onChange={(e) => setPassengerCount(Number(e.target.value))}
                      className="w-full pl-10 pr-4 py-3 bg-background/50 border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all duration-300 appearance-none cursor-pointer"
                      id="passenger-count"
                    >
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'Passenger' : 'Passengers'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Search Button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSearch}
                disabled={!fromStation || !toStation}
                className="w-full py-4 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-indigo-500/30 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-base"
                id="search-trains-btn"
              >
                <Search className="h-5 w-5" />
                Search Trains
              </motion.button>

              {/* Recent Searches */}
              {recentSearches.length > 0 && (
                <div className="mt-4 pt-4 border-t border-border/30">
                  <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                    <Clock className="h-3 w-3" /> Recent Searches
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.slice(0, 3).map((search, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setFrom(search.from);
                          setTo(search.to);
                          setFromDisplay(search.fromName);
                          setToDisplay(search.toName);
                          if (search.date) setDate(search.date);
                        }}
                        className="text-xs px-3 py-1.5 rounded-full bg-muted/50 hover:bg-muted transition-colors border border-border/30"
                      >
                        {search.fromName.split(' (')[0]} → {search.toName.split(' (')[0]}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Popular Routes ────────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-2xl sm:text-3xl font-bold mb-2">Popular Routes</h2>
          <p className="text-muted-foreground mb-8">Quick-book the most travelled routes across India</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {popularRoutes.map((route, i) => (
              <motion.button
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                whileHover={{ scale: 1.05, y: -4 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handlePopularRoute(route)}
                className="group p-4 rounded-xl bg-card border border-border/50 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 text-left"
              >
                <div className="flex items-center gap-1 text-sm font-medium">
                  <span className="truncate">{route.from}</span>
                </div>
                <ArrowRight className="h-3 w-3 text-muted-foreground my-1 group-hover:text-primary transition-colors" />
                <div className="text-sm font-medium truncate">{route.to}</div>
              </motion.button>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ── Features Section ──────────────────────────────── */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-muted/30">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              Why Choose{' '}
              <span className="bg-gradient-to-r from-indigo-500 to-violet-500 bg-clip-text text-transparent">
                RailX
              </span>
              ?
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Built for the modern traveller. Every feature designed to make your
              journey effortless.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.6 }}
                whileHover={{ y: -8 }}
                className="group p-6 rounded-2xl bg-card border border-border/50 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all duration-500"
              >
                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-indigo-500/10 to-violet-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-500">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Stats Bar ─────────────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIyMCIgY3k9IjIwIiByPSIxIiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMSkiLz48L3N2Zz4=')] opacity-50" />
        <div className="relative max-w-6xl mx-auto">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                className="text-center text-white"
              >
                <stat.icon className="h-8 w-8 mx-auto mb-3 opacity-80" />
                <div className="text-3xl sm:text-4xl font-bold mb-1">{stat.value}</div>
                <div className="text-sm opacity-70">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ──────────────────────────────────── */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Loved by Travellers</h2>
            <p className="text-muted-foreground">Join millions of happy passengers across India</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((testimonial, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.6 }}
                whileHover={{ y: -4 }}
                className="p-6 rounded-2xl bg-card border border-border/50 hover:border-primary/20 transition-all duration-300"
              >
                <div className="flex items-center gap-1 mb-4">
                  {Array.from({ length: testimonial.rating }).map((_, j) => (
                    <Star key={j} className="h-4 w-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-muted-foreground mb-6 leading-relaxed italic">
                  &ldquo;{testimonial.text}&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white text-sm font-bold">
                    {testimonial.avatar}
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{testimonial.name}</p>
                    <p className="text-xs text-muted-foreground">{testimonial.location}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Section ───────────────────────────────────── */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative rounded-3xl overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600" />
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMzAgMEwzMCA2MCIgc3Ryb2tlPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDUpIiBzdHJva2Utd2lkdGg9IjEiLz48cGF0aCBkPSJNMCAzMEw2MCAzMCIgc3Ryb2tlPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDUpIiBzdHJva2Utd2lkdGg9IjEiLz48L3N2Zz4=')] " />
            <div className="relative px-8 py-16 sm:px-16 text-center text-white">
              <Award className="h-12 w-12 mx-auto mb-6 opacity-80" />
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">
                Start Your Journey Today
              </h2>
              <p className="text-lg opacity-80 mb-8 max-w-lg mx-auto">
                Create your free account and earn 500 bonus loyalty points on your
                first booking.
              </p>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => router.push('/register')}
                className="px-8 py-4 bg-white text-indigo-600 font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 inline-flex items-center gap-2"
                id="cta-register-btn"
              >
                Create Free Account
                <ChevronRight className="h-5 w-5" />
              </motion.button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
