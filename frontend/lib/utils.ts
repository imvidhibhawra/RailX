import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow, parseISO, differenceInMinutes } from "date-fns";
import { LoyaltyTier, BookingStatus, CoachType } from "@/types";

// ============================================
// Class Name Utility
// ============================================

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ============================================
// Currency Formatting
// ============================================

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCurrencyCompact(amount: number): string {
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(1)}L`;
  }
  if (amount >= 1000) {
    return `₹${(amount / 1000).toFixed(1)}K`;
  }
  return formatCurrency(amount);
}

// ============================================
// Date & Time Formatting
// ============================================

export function formatDate(dateStr: string): string {
  try {
    const date = parseISO(dateStr);
    return format(date, "dd MMM yyyy");
  } catch {
    return dateStr;
  }
}

export function formatDateFull(dateStr: string): string {
  try {
    const date = parseISO(dateStr);
    return format(date, "EEEE, dd MMMM yyyy");
  } catch {
    return dateStr;
  }
}

export function formatTime(timeStr: string): string {
  try {
    if (timeStr.includes("T")) {
      const date = parseISO(timeStr);
      return format(date, "HH:mm");
    }
    return timeStr;
  } catch {
    return timeStr;
  }
}

export function formatDuration(durationStr: string): string {
  const match = durationStr.match(/(\d+)h\s*(\d+)m/);
  if (match) {
    return `${match[1]}h ${match[2]}m`;
  }
  const minutesMatch = durationStr.match(/^(\d+)$/);
  if (minutesMatch) {
    const totalMinutes = parseInt(minutesMatch[1], 10);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours}h ${minutes}m`;
  }
  return durationStr;
}

export function formatDurationMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function formatRelativeTime(dateStr: string): string {
  try {
    const date = parseISO(dateStr);
    return formatDistanceToNow(date, { addSuffix: true });
  } catch {
    return dateStr;
  }
}

export function getTimeDifferenceInMinutes(start: string, end: string): number {
  try {
    return differenceInMinutes(parseISO(end), parseISO(start));
  } catch {
    return 0;
  }
}

// ============================================
// String Utilities
// ============================================

export function generateInitials(name: string): string {
  return name
    .split(" ")
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + "...";
}

export function capitalizeFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

// ============================================
// Status & Color Utilities
// ============================================

export function getAvailabilityColor(status: string): string {
  switch (status) {
    case "AVAILABLE":
      return "text-green-500 dark:text-green-400";
    case "RAC":
      return "text-amber-500 dark:text-amber-400";
    case "WAITLIST":
      return "text-orange-500 dark:text-orange-400";
    case "REGRET":
      return "text-red-500 dark:text-red-400";
    default:
      return "text-muted-foreground";
  }
}

export function getAvailabilityBg(status: string): string {
  switch (status) {
    case "AVAILABLE":
      return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
    case "RAC":
      return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400";
    case "WAITLIST":
      return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400";
    case "REGRET":
      return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export function getBookingStatusColor(status: BookingStatus): string {
  switch (status) {
    case BookingStatus.CONFIRMED:
      return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
    case BookingStatus.WAITLISTED:
      return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400";
    case BookingStatus.RAC:
      return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400";
    case BookingStatus.CANCELLED:
      return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
    case BookingStatus.COMPLETED:
      return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
    case BookingStatus.INITIATED:
      return "bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-400";
    case BookingStatus.FAILED:
      return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export function getLoyaltyTierColor(tier: LoyaltyTier): string {
  switch (tier) {
    case LoyaltyTier.BRONZE:
      return "text-amber-700 dark:text-amber-500";
    case LoyaltyTier.SILVER:
      return "text-gray-500 dark:text-gray-400";
    case LoyaltyTier.GOLD:
      return "text-yellow-500 dark:text-yellow-400";
    case LoyaltyTier.PLATINUM:
      return "text-violet-500 dark:text-violet-400";
    default:
      return "text-muted-foreground";
  }
}

export function getLoyaltyTierGradient(tier: LoyaltyTier): string {
  switch (tier) {
    case LoyaltyTier.BRONZE:
      return "from-amber-600 to-amber-800";
    case LoyaltyTier.SILVER:
      return "from-gray-400 to-gray-600";
    case LoyaltyTier.GOLD:
      return "from-yellow-400 to-yellow-600";
    case LoyaltyTier.PLATINUM:
      return "from-violet-400 to-violet-600";
    default:
      return "from-gray-400 to-gray-600";
  }
}

// ============================================
// Coach Type Utilities
// ============================================

export function getCoachTypeLabel(coachType: CoachType): string {
  const labels: Record<CoachType, string> = {
    [CoachType.AC_FIRST]: "First AC",
    [CoachType.AC_SECOND]: "Second AC",
    [CoachType.AC_THIRD]: "Third AC",
    [CoachType.AC_CHAIR]: "AC Chair Car",
    [CoachType.EXECUTIVE_CHAIR]: "Executive Chair",
    [CoachType.FIRST_CLASS]: "First Class",
    [CoachType.SLEEPER]: "Sleeper",
    [CoachType.SECOND_SITTING]: "Second Sitting",
    [CoachType.GENERAL]: "General",
  };
  return labels[coachType] || coachType;
}

// ============================================
// PNR & Number Utilities
// ============================================

export function formatPNR(pnr: string): string {
  if (pnr.length === 10) {
    return `${pnr.slice(0, 3)}-${pnr.slice(3, 7)}-${pnr.slice(7)}`;
  }
  return pnr;
}

export function formatTrainNumber(trainNumber: string): string {
  return trainNumber.padStart(5, "0");
}

// ============================================
// Debounce Utility
// ============================================

export function debounce<T extends (...args: Parameters<T>) => void>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), wait);
  };
}

// ============================================
// Delay Indicator
// ============================================

export function getDelayStatus(delayMinutes: number): {
  label: string;
  color: string;
} {
  if (delayMinutes <= 0) {
    return { label: "On Time", color: "text-green-500 dark:text-green-400" };
  }
  if (delayMinutes <= 15) {
    return { label: `${delayMinutes}m late`, color: "text-amber-500 dark:text-amber-400" };
  }
  if (delayMinutes <= 60) {
    return { label: `${delayMinutes}m late`, color: "text-orange-500 dark:text-orange-400" };
  }
  const hours = Math.floor(delayMinutes / 60);
  const mins = delayMinutes % 60;
  return {
    label: `${hours}h ${mins}m late`,
    color: "text-red-500 dark:text-red-400",
  };
}
