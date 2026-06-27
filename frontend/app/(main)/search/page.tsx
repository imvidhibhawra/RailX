"use client";

import { useState, useMemo, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Clock,
  Filter,
  SortAsc,
  SortDesc,
  X,
  Train,
  Search,
  CalendarDays,
  Users,
  MapPin,
  ChevronDown,
  AlertCircle,
  Utensils,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetDescription,
} from "@/components/ui/sheet";
import { useSearchTrains } from "@/hooks/useTrains";
import { useBookingStore } from "@/store/bookingStore";
import { useSearchStore } from "@/store/searchStore";
import { formatCurrency, formatDuration, formatDate, getAvailabilityBg, cn } from "@/lib/utils";
import type { TrainAvailability, ClassAvailability, CoachType, SearchParams } from "@/types";

// ── Train type display config ─────────────────────────────
const trainTypeConfig: Record<string, { label: string; color: string; bg: string }> = {
  RAJDHANI: {
    label: "Rajdhani",
    color: "text-red-700 dark:text-red-400",
    bg: "bg-red-100 dark:bg-red-900/30 border-red-200 dark:border-red-800",
  },
  SHATABDI: {
    label: "Shatabdi",
    color: "text-blue-700 dark:text-blue-400",
    bg: "bg-blue-100 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800",
  },
  DURONTO: {
    label: "Duronto",
    color: "text-emerald-700 dark:text-emerald-400",
    bg: "bg-emerald-100 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800",
  },
  VANDE_BHARAT: {
    label: "Vande Bharat",
    color: "text-violet-700 dark:text-violet-400",
    bg: "bg-violet-100 dark:bg-violet-900/30 border-violet-200 dark:border-violet-800",
  },
  SUPERFAST: {
    label: "Superfast",
    color: "text-amber-700 dark:text-amber-400",
    bg: "bg-amber-100 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800",
  },
  EXPRESS: {
    label: "Express",
    color: "text-slate-700 dark:text-slate-400",
    bg: "bg-slate-100 dark:bg-slate-900/30 border-slate-200 dark:border-slate-800",
  },
};

// ── Departure time slots ──────────────────────────────────
const timeSlots = [
  { id: "early_morning", label: "Early Morning", range: "00:00 - 06:00", startHour: 0, endHour: 6 },
  { id: "morning", label: "Morning", range: "06:00 - 12:00", startHour: 6, endHour: 12 },
  { id: "afternoon", label: "Afternoon", range: "12:00 - 18:00", startHour: 12, endHour: 18 },
  { id: "night", label: "Night", range: "18:00 - 24:00", startHour: 18, endHour: 24 },
];

// ── Train type filter options ─────────────────────────────
const trainTypeFilters = [
  { id: "EXPRESS", label: "Express" },
  { id: "SUPERFAST", label: "Superfast" },
  { id: "RAJDHANI", label: "Rajdhani" },
  { id: "SHATABDI", label: "Shatabdi" },
  { id: "DURONTO", label: "Duronto" },
  { id: "VANDE_BHARAT", label: "Vande Bharat" },
];

// ── Sort options ──────────────────────────────────────────
type SortField = "departure" | "arrival" | "duration" | "price";

const sortOptions: { id: SortField; label: string }[] = [
  { id: "departure", label: "Departure" },
  { id: "arrival", label: "Arrival" },
  { id: "duration", label: "Duration" },
  { id: "price", label: "Price" },
];

// ── Coach type label map ──────────────────────────────────
const coachLabel: Record<string, string> = {
  "1A": "1A",
  "2A": "2A",
  "3A": "3A",
  SL: "SL",
  CC: "CC",
  EC: "EC",
  "2S": "2S",
  GN: "GN",
  FC: "FC",
};

// ── Helper: extract hour from time string ─────────────────
function getHour(timeStr: string): number {
  if (timeStr.includes("T")) {
    const date = new Date(timeStr);
    return date.getHours();
  }
  const parts = timeStr.split(":");
  return parseInt(parts[0], 10);
}

// ── Helper: parse duration to minutes ─────────────────────
function parseDurationToMinutes(dur: string): number {
  const hMatch = dur.match(/(\d+)\s*h/);
  const mMatch = dur.match(/(\d+)\s*m/);
  const hours = hMatch ? parseInt(hMatch[1], 10) : 0;
  const minutes = mMatch ? parseInt(mMatch[1], 10) : 0;
  return hours * 60 + minutes;
}

// ── Helper: get minimum fare from availability ────────────
function getMinFare(availability: ClassAvailability[]): number {
  if (!availability.length) return Infinity;
  return Math.min(...availability.map((a) => a.fare));
}

// ── Availability Badge Component ──────────────────────────
function AvailabilityBadge({ avail }: { avail: ClassAvailability }) {
  const label = coachLabel[avail.coachType] || avail.coachType;

  let statusText: string;
  let statusBg: string;

  if (avail.status === "AVAILABLE") {
    statusText = `Available ${avail.availableSeats}`;
    statusBg = "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
  } else if (avail.status === "WAITLIST") {
    statusText = `WL ${avail.waitlistCount || 0}`;
    statusBg = "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400";
  } else if (avail.status === "RAC") {
    statusText = `RAC ${avail.availableSeats}`;
    statusBg = "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400";
  } else {
    statusText = "Not Available";
    statusBg = "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
  }

  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">
        {label}
      </span>
      <span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full whitespace-nowrap", statusBg)}>
        {statusText}
      </span>
      <span className="text-xs font-semibold">{formatCurrency(avail.fare)}</span>
    </div>
  );
}

// ── Skeleton Card ─────────────────────────────────────────
function TrainCardSkeleton() {
  return (
    <div className="glass-card p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <Skeleton className="h-5 w-5" />
      </div>
      <div className="flex items-center justify-between">
        <div className="text-center space-y-1">
          <Skeleton className="h-7 w-16 mx-auto" />
          <Skeleton className="h-4 w-12 mx-auto" />
        </div>
        <div className="flex-1 mx-4 flex flex-col items-center gap-1">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-0.5 w-full" />
        </div>
        <div className="text-center space-y-1">
          <Skeleton className="h-7 w-16 mx-auto" />
          <Skeleton className="h-4 w-12 mx-auto" />
        </div>
      </div>
      <div className="flex items-center gap-3 overflow-x-auto">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <Skeleton className="h-3 w-6" />
            <Skeleton className="h-4 w-16 rounded-full" />
            <Skeleton className="h-3 w-10" />
          </div>
        ))}
      </div>
      <div className="flex justify-end">
        <Skeleton className="h-10 w-28 rounded-xl" />
      </div>
    </div>
  );
}

// ── Filter Sidebar Content ────────────────────────────────
function FilterContent({
  selectedTimeSlots,
  toggleTimeSlot,
  selectedTrainTypes,
  toggleTrainType,
  clearFilters,
  activeFilterCount,
}: {
  selectedTimeSlots: string[];
  toggleTimeSlot: (id: string) => void;
  selectedTrainTypes: string[];
  toggleTrainType: (id: string) => void;
  clearFilters: () => void;
  activeFilterCount: number;
}) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-foreground">Filters</h3>
        {activeFilterCount > 0 && (
          <button
            onClick={clearFilters}
            className="text-xs text-primary hover:text-primary/80 font-medium transition-colors"
          >
            Clear All ({activeFilterCount})
          </button>
        )}
      </div>

      {/* Departure Time */}
      <div>
        <h4 className="text-sm font-medium text-foreground mb-3">Departure Time</h4>
        <div className="grid grid-cols-2 gap-2">
          {timeSlots.map((slot) => {
            const isSelected = selectedTimeSlots.includes(slot.id);
            return (
              <motion.button
                key={slot.id}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => toggleTimeSlot(slot.id)}
                className={cn(
                  "px-3 py-2.5 rounded-xl text-xs font-medium border transition-all",
                  isSelected
                    ? "bg-primary/10 border-primary/30 text-primary"
                    : "bg-card border-border/50 text-muted-foreground hover:border-primary/20"
                )}
              >
                <div>{slot.label}</div>
                <div className="text-[10px] opacity-70 mt-0.5">{slot.range}</div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Train Type */}
      <div>
        <h4 className="text-sm font-medium text-foreground mb-3">Train Type</h4>
        <div className="space-y-2">
          {trainTypeFilters.map((type) => {
            const isChecked = selectedTrainTypes.includes(type.id);
            const config = trainTypeConfig[type.id];
            return (
              <label
                key={type.id}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer border transition-all",
                  isChecked
                    ? "bg-primary/5 border-primary/20"
                    : "border-transparent hover:bg-muted/50"
                )}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleTrainType(type.id)}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary/20 accent-primary"
                />
                <span className={cn("text-sm font-medium", config?.color || "text-foreground")}>
                  {type.label}
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Train Result Card ─────────────────────────────────────
function TrainCard({
  result,
  index,
  onBook,
}: {
  result: TrainAvailability;
  index: number;
  onBook: (result: TrainAvailability) => void;
}) {
  const { train, availability, departureTime, arrivalTime, duration } = result;
  const typeConfig = trainTypeConfig[train.type] || trainTypeConfig.EXPRESS;
  const depTime = departureTime.includes("T")
    ? new Date(departureTime).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })
    : departureTime;
  const arrTime = arrivalTime.includes("T")
    ? new Date(arrivalTime).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })
    : arrivalTime;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.4, ease: "easeOut" }}
      className="glass-card p-5 sm:p-6 group hover:shadow-glow dark:hover:shadow-glow transition-all duration-300"
    >
      {/* Header: Train number, name, type badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <span className="text-xs font-mono font-semibold text-muted-foreground shrink-0">
            #{train.trainNumber}
          </span>
          <h3 className="text-sm sm:text-base font-bold text-foreground truncate">
            {train.name}
          </h3>
          <Badge
            className={cn(
              "text-[10px] px-2 py-0.5 border shrink-0",
              typeConfig.bg,
              typeConfig.color
            )}
          >
            {typeConfig.label}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          {train.pantryAvailable && (
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Utensils className="h-3 w-3" />
              Pantry
            </span>
          )}
        </div>
      </div>

      {/* Route: Departure → Duration → Arrival */}
      <div className="flex items-center justify-between mb-5">
        {/* Departure */}
        <div className="text-center">
          <div className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
            {depTime}
          </div>
          <div className="text-xs font-medium text-muted-foreground mt-1">
            {result.source?.code || train.source?.code}
          </div>
        </div>

        {/* Duration line */}
        <div className="flex-1 mx-3 sm:mx-6 flex flex-col items-center gap-1">
          <span className="text-xs font-medium text-muted-foreground">
            {formatDuration(duration)}
          </span>
          <div className="w-full relative flex items-center">
            <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <div className="flex-1 border-t-2 border-dashed border-muted-foreground/30 mx-1" />
            <ArrowRight className="h-4 w-4 text-muted-foreground/50 shrink-0" />
            <div className="flex-1 border-t-2 border-dashed border-muted-foreground/30 mx-1" />
            <div className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
          </div>
        </div>

        {/* Arrival */}
        <div className="text-center">
          <div className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
            {arrTime}
          </div>
          <div className="text-xs font-medium text-muted-foreground mt-1">
            {result.destination?.code || train.destination?.code}
          </div>
        </div>
      </div>

      {/* Availability per class */}
      <div className="flex items-start gap-2 sm:gap-4 overflow-x-auto pb-2 mb-4 scrollbar-hide">
        {availability.map((avail) => (
          <AvailabilityBadge key={avail.coachType} avail={avail} />
        ))}
      </div>

      {/* Book Now */}
      <div className="flex items-center justify-between">
        <div className="text-xs text-muted-foreground">
          {train.distance > 0 && <span>{train.distance} km</span>}
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onBook(result)}
          className="px-6 py-2.5 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-500/20 hover:shadow-xl hover:shadow-indigo-500/30 transition-all duration-300"
        >
          Book Now
        </motion.button>
      </div>
    </motion.div>
  );
}

// ── Empty State ───────────────────────────────────────────
function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="text-center py-16 px-4"
    >
      <div className="mx-auto mb-6 h-24 w-24 rounded-3xl bg-gradient-to-br from-indigo-100 to-violet-100 dark:from-indigo-900/30 dark:to-violet-900/30 flex items-center justify-center">
        <Train className="h-12 w-12 text-indigo-400" />
      </div>
      <h3 className="text-xl font-bold text-foreground mb-2">No Trains Found</h3>
      <p className="text-muted-foreground max-w-sm mx-auto mb-6">
        We couldn&apos;t find any trains matching your search criteria. Try adjusting your filters.
      </p>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarDays className="h-4 w-4 text-primary" />
          Try different dates
        </div>
        <div className="hidden sm:block w-1 h-1 rounded-full bg-muted-foreground/30" />
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="h-4 w-4 text-primary" />
          Check station names
        </div>
        <div className="hidden sm:block w-1 h-1 rounded-full bg-muted-foreground/30" />
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Search className="h-4 w-4 text-primary" />
          Try nearby stations
        </div>
      </div>
    </motion.div>
  );
}

// ── Inner Search Page (reads search params) ───────────────
function SearchPageInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { setSelectedTrain, setJourneyDate, setTravelClass } = useBookingStore();
  const { fromStationData, toStationData } = useSearchStore();

  const from = searchParams.get("from") || "";
  const to = searchParams.get("to") || "";
  const date = searchParams.get("date") || new Date().toISOString().split("T")[0];
  const travelClass = searchParams.get("class") || "";

  // Filters
  const [selectedTimeSlots, setSelectedTimeSlots] = useState<string[]>([]);
  const [selectedTrainTypes, setSelectedTrainTypes] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<SortField>("departure");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const queryParams: SearchParams | null =
    from && to && date
      ? {
          fromStation: from,
          toStation: to,
          date,
          ...(travelClass ? { travelClass: travelClass as CoachType } : {}),
        }
      : null;

  const { data, isLoading, isError, error } = useSearchTrains(queryParams);

  const activeFilterCount = selectedTimeSlots.length + selectedTrainTypes.length;

  const toggleTimeSlot = useCallback((id: string) => {
    setSelectedTimeSlots((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  }, []);

  const toggleTrainType = useCallback((id: string) => {
    setSelectedTrainTypes((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  }, []);

  const clearFilters = useCallback(() => {
    setSelectedTimeSlots([]);
    setSelectedTrainTypes([]);
  }, []);

  // Apply filters and sorting
  const filteredResults = useMemo(() => {
    if (!data?.trains) return [];

    let results = [...data.trains];

    // Time slot filter
    if (selectedTimeSlots.length > 0) {
      results = results.filter((r) => {
        const hour = getHour(r.departureTime);
        return selectedTimeSlots.some((slotId) => {
          const slot = timeSlots.find((s) => s.id === slotId);
          return slot && hour >= slot.startHour && hour < slot.endHour;
        });
      });
    }

    // Train type filter
    if (selectedTrainTypes.length > 0) {
      results = results.filter((r) => selectedTrainTypes.includes(r.train.type));
    }

    // Sorting
    results.sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case "departure":
          comparison = getHour(a.departureTime) - getHour(b.departureTime);
          break;
        case "arrival":
          comparison = getHour(a.arrivalTime) - getHour(b.arrivalTime);
          break;
        case "duration":
          comparison = parseDurationToMinutes(a.duration) - parseDurationToMinutes(b.duration);
          break;
        case "price":
          comparison = getMinFare(a.availability) - getMinFare(b.availability);
          break;
      }
      return sortOrder === "asc" ? comparison : -comparison;
    });

    return results;
  }, [data?.trains, selectedTimeSlots, selectedTrainTypes, sortBy, sortOrder]);

  const handleBook = useCallback(
    (result: TrainAvailability) => {
      setSelectedTrain({
        id: result.train.id,
        number: result.train.trainNumber,
        name: result.train.name,
        type: result.train.type,
        fromStation: result.source?.code || result.train.source?.code || from,
        toStation: result.destination?.code || result.train.destination?.code || to,
        departureTime: result.departureTime,
        arrivalTime: result.arrivalTime,
        duration: result.duration,
        distance: result.train.distance,
      });
      setJourneyDate(date);
      if (travelClass) setTravelClass(travelClass);
      router.push("/book/passengers");
    },
    [setSelectedTrain, setJourneyDate, setTravelClass, router, from, to, date, travelClass]
  );

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  const fromName = fromStationData?.name || from;
  const toName = toStationData?.name || to;

  return (
    <div className="min-h-screen bg-background">
      {/* Search Summary Bar */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 text-white"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-sm">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-indigo-200" />
                <span className="font-semibold">{fromName}</span>
              </div>
              <ArrowRight className="h-4 w-4 text-white/50" />
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-indigo-200" />
                <span className="font-semibold">{toName}</span>
              </div>
              <span className="text-white/40">|</span>
              <div className="flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 text-indigo-200" />
                <span>{formatDate(date)}</span>
              </div>
              {travelClass && (
                <>
                  <span className="text-white/40">|</span>
                  <span className="uppercase text-xs font-medium bg-white/15 px-2 py-0.5 rounded-full">
                    {travelClass}
                  </span>
                </>
              )}
            </div>
            <button
              onClick={() => router.push("/")}
              className="text-xs text-white/70 hover:text-white transition-colors flex items-center gap-1"
            >
              <Search className="h-3.5 w-3.5" />
              Modify Search
            </button>
          </div>
        </div>
      </motion.div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex gap-6">
          {/* ── Desktop Filter Sidebar ───────────────────── */}
          <motion.aside
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="hidden lg:block w-72 shrink-0"
          >
            <div className="glass-card p-5 sticky top-20">
              <FilterContent
                selectedTimeSlots={selectedTimeSlots}
                toggleTimeSlot={toggleTimeSlot}
                selectedTrainTypes={selectedTrainTypes}
                toggleTrainType={toggleTrainType}
                clearFilters={clearFilters}
                activeFilterCount={activeFilterCount}
              />
            </div>
          </motion.aside>

          {/* ── Main Results Area ────────────────────────── */}
          <div className="flex-1 min-w-0">
            {/* Sort Bar + Result Count */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.4 }}
              className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5"
            >
              <div className="flex items-center gap-3">
                {/* Mobile Filter Button */}
                <Sheet>
                  <SheetTrigger asChild>
                    <button className="lg:hidden flex items-center gap-2 px-3 py-2 rounded-xl bg-card border border-border/50 text-sm font-medium hover:border-primary/30 transition-all">
                      <Filter className="h-4 w-4" />
                      Filters
                      {activeFilterCount > 0 && (
                        <span className="h-5 w-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
                          {activeFilterCount}
                        </span>
                      )}
                    </button>
                  </SheetTrigger>
                  <SheetContent side="bottom" className="max-h-[80vh] rounded-t-2xl">
                    <SheetHeader>
                      <SheetTitle>Filter Trains</SheetTitle>
                      <SheetDescription>Narrow down your search results</SheetDescription>
                    </SheetHeader>
                    <div className="mt-4 overflow-y-auto max-h-[60vh]">
                      <FilterContent
                        selectedTimeSlots={selectedTimeSlots}
                        toggleTimeSlot={toggleTimeSlot}
                        selectedTrainTypes={selectedTrainTypes}
                        toggleTrainType={toggleTrainType}
                        clearFilters={clearFilters}
                        activeFilterCount={activeFilterCount}
                      />
                    </div>
                  </SheetContent>
                </Sheet>

                <span className="text-sm text-muted-foreground">
                  {isLoading ? (
                    <Skeleton className="h-4 w-24 inline-block" />
                  ) : (
                    <>
                      <span className="font-semibold text-foreground">
                        {filteredResults.length}
                      </span>{" "}
                      train{filteredResults.length !== 1 ? "s" : ""} found
                    </>
                  )}
                </span>
              </div>

              {/* Sort Options */}
              <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide">
                <span className="text-xs text-muted-foreground mr-1 shrink-0">Sort:</span>
                {sortOptions.map((opt) => {
                  const isActive = sortBy === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => handleSort(opt.id)}
                      className={cn(
                        "flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap",
                        isActive
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                      )}
                    >
                      {opt.label}
                      {isActive &&
                        (sortOrder === "asc" ? (
                          <SortAsc className="h-3 w-3" />
                        ) : (
                          <SortDesc className="h-3 w-3" />
                        ))}
                    </button>
                  );
                })}
              </div>
            </motion.div>

            {/* Results */}
            <div className="space-y-4">
              {isLoading ? (
                // Skeleton Loading
                Array.from({ length: 5 }).map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1, duration: 0.4 }}
                  >
                    <TrainCardSkeleton />
                  </motion.div>
                ))
              ) : isError ? (
                // Error State
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-16"
                >
                  <div className="mx-auto mb-4 h-16 w-16 rounded-2xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                    <AlertCircle className="h-8 w-8 text-red-500" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    Something went wrong
                  </h3>
                  <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                    {(error as Error)?.message || "Failed to search trains. Please try again."}
                  </p>
                </motion.div>
              ) : filteredResults.length === 0 ? (
                <EmptyState />
              ) : (
                <AnimatePresence mode="wait">
                  {filteredResults.map((result, index) => (
                    <TrainCard
                      key={result.train.id}
                      result={result}
                      index={index}
                      onBook={handleBook}
                    />
                  ))}
                </AnimatePresence>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Page Export with Suspense ──────────────────────────────
export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background">
          <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
              <Skeleton className="h-6 w-64 bg-white/20" />
            </div>
          </div>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex gap-6">
              <div className="hidden lg:block w-72 shrink-0">
                <div className="glass-card p-5 space-y-4">
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="h-32 w-full" />
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-48 w-full" />
                </div>
              </div>
              <div className="flex-1 space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <TrainCardSkeleton key={i} />
                ))}
              </div>
            </div>
          </div>
        </div>
      }
    >
      <SearchPageInner />
    </Suspense>
  );
}
