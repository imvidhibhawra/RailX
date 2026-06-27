// ============================================
// RailX Mock Data Layer
// Provides fallback data when backend is unavailable
// ============================================

import type {
  Station,
  Train,
  Coach,
  CoachType,
  SearchResult,
  TrainAvailability,
  ClassAvailability,
  FareBreakdown,
} from '@/types';

// ── Mock Stations ─────────────────────────────────────────

export const mockStations: Station[] = [
  { id: 'st-01', code: 'NDLS', name: 'New Delhi', city: 'New Delhi', state: 'Delhi', zone: 'NR', platforms: 16, isJunction: true },
  { id: 'st-02', code: 'BCT', name: 'Mumbai Central', city: 'Mumbai', state: 'Maharashtra', zone: 'WR', platforms: 10, isJunction: false },
  { id: 'st-03', code: 'HWH', name: 'Howrah Junction', city: 'Kolkata', state: 'West Bengal', zone: 'ER', platforms: 23, isJunction: true },
  { id: 'st-04', code: 'MAS', name: 'Chennai Central', city: 'Chennai', state: 'Tamil Nadu', zone: 'SR', platforms: 12, isJunction: false },
  { id: 'st-05', code: 'SBC', name: 'KSR Bengaluru', city: 'Bengaluru', state: 'Karnataka', zone: 'SWR', platforms: 10, isJunction: false },
  { id: 'st-06', code: 'HYB', name: 'Hyderabad Deccan', city: 'Hyderabad', state: 'Telangana', zone: 'SCR', platforms: 6, isJunction: false },
  { id: 'st-07', code: 'ADI', name: 'Ahmedabad Junction', city: 'Ahmedabad', state: 'Gujarat', zone: 'WR', platforms: 12, isJunction: true },
  { id: 'st-08', code: 'PNBE', name: 'Patna Junction', city: 'Patna', state: 'Bihar', zone: 'ECR', platforms: 10, isJunction: true },
  { id: 'st-09', code: 'JP', name: 'Jaipur Junction', city: 'Jaipur', state: 'Rajasthan', zone: 'NWR', platforms: 6, isJunction: true },
  { id: 'st-10', code: 'LKO', name: 'Lucknow Charbagh', city: 'Lucknow', state: 'Uttar Pradesh', zone: 'NR', platforms: 9, isJunction: false },
  { id: 'st-11', code: 'CNB', name: 'Kanpur Central', city: 'Kanpur', state: 'Uttar Pradesh', zone: 'NCR', platforms: 10, isJunction: false },
  { id: 'st-12', code: 'BPL', name: 'Bhopal Junction', city: 'Bhopal', state: 'Madhya Pradesh', zone: 'WCR', platforms: 6, isJunction: true },
  { id: 'st-13', code: 'PUNE', name: 'Pune Junction', city: 'Pune', state: 'Maharashtra', zone: 'CR', platforms: 6, isJunction: true },
  { id: 'st-14', code: 'AGC', name: 'Agra Cantt', city: 'Agra', state: 'Uttar Pradesh', zone: 'NCR', platforms: 7, isJunction: false },
  { id: 'st-15', code: 'CDG', name: 'Chandigarh', city: 'Chandigarh', state: 'Chandigarh', zone: 'NR', platforms: 5, isJunction: false },
  { id: 'st-16', code: 'GKP', name: 'Gorakhpur Junction', city: 'Gorakhpur', state: 'Uttar Pradesh', zone: 'NER', platforms: 10, isJunction: true },
  { id: 'st-17', code: 'BBS', name: 'Bhubaneswar', city: 'Bhubaneswar', state: 'Odisha', zone: 'ECoR', platforms: 6, isJunction: false },
  { id: 'st-18', code: 'TVC', name: 'Thiruvananthapuram Central', city: 'Thiruvananthapuram', state: 'Kerala', zone: 'SR', platforms: 5, isJunction: false },
  { id: 'st-19', code: 'GHY', name: 'Guwahati', city: 'Guwahati', state: 'Assam', zone: 'NFR', platforms: 5, isJunction: false },
  { id: 'st-20', code: 'JAT', name: 'Jammu Tawi', city: 'Jammu', state: 'Jammu & Kashmir', zone: 'NR', platforms: 3, isJunction: false },
];

// ── Helper: find station by code ──────────────────────────

function findStation(code: string): Station {
  return (
    mockStations.find((s) => s.code === code) || {
      id: `st-gen-${code}`,
      code,
      name: code,
      city: code,
      state: 'Unknown',
      zone: 'Unknown',
      platforms: 4,
      isJunction: false,
    }
  );
}

// ── Helper: create empty coach array ──────────────────────

function makeCoaches(trainId: string): Coach[] {
  return [
    { id: `${trainId}-c1`, trainId, coachNumber: 'H1', coachType: '1A' as CoachType, totalSeats: 24, availableSeats: 8, fare: 3200 },
    { id: `${trainId}-c2`, trainId, coachNumber: 'A1', coachType: '2A' as CoachType, totalSeats: 48, availableSeats: 16, fare: 1800 },
    { id: `${trainId}-c3`, trainId, coachNumber: 'B1', coachType: '3A' as CoachType, totalSeats: 64, availableSeats: 24, fare: 1200 },
    { id: `${trainId}-c4`, trainId, coachNumber: 'S1', coachType: 'SL' as CoachType, totalSeats: 72, availableSeats: 40, fare: 450 },
  ];
}

// ── Mock Train Definitions ────────────────────────────────

interface TrainTemplate {
  id: string;
  trainNumber: string;
  name: string;
  type: string;
  sourceCode: string;
  destCode: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  distance: number;
  pantryAvailable: boolean;
}

const trainTemplates: TrainTemplate[] = [
  { id: 'tr-01', trainNumber: '12301', name: 'Howrah Rajdhani Express', type: 'RAJDHANI', sourceCode: 'NDLS', destCode: 'HWH', departureTime: '16:55', arrivalTime: '09:55', duration: '17h 0m', distance: 1451, pantryAvailable: true },
  { id: 'tr-02', trainNumber: '12002', name: 'Bhopal Shatabdi Express', type: 'SHATABDI', sourceCode: 'NDLS', destCode: 'BPL', departureTime: '06:15', arrivalTime: '13:50', duration: '7h 35m', distance: 707, pantryAvailable: true },
  { id: 'tr-03', trainNumber: '12951', name: 'Mumbai Rajdhani Express', type: 'RAJDHANI', sourceCode: 'NDLS', destCode: 'BCT', departureTime: '16:35', arrivalTime: '08:35', duration: '16h 0m', distance: 1384, pantryAvailable: true },
  { id: 'tr-04', trainNumber: '22691', name: 'KSR Bengaluru Rajdhani Express', type: 'RAJDHANI', sourceCode: 'NDLS', destCode: 'SBC', departureTime: '20:50', arrivalTime: '06:40', duration: '33h 50m', distance: 2444, pantryAvailable: true },
  { id: 'tr-05', trainNumber: '12259', name: 'Sealdah Duronto Express', type: 'DURONTO', sourceCode: 'NDLS', destCode: 'HWH', departureTime: '12:30', arrivalTime: '04:55', duration: '16h 25m', distance: 1453, pantryAvailable: true },
  { id: 'tr-06', trainNumber: '22436', name: 'Vande Bharat Express', type: 'VANDE_BHARAT', sourceCode: 'NDLS', destCode: 'AGC', departureTime: '06:10', arrivalTime: '09:50', duration: '3h 40m', distance: 195, pantryAvailable: true },
  { id: 'tr-07', trainNumber: '12622', name: 'Tamil Nadu Express', type: 'SUPERFAST', sourceCode: 'NDLS', destCode: 'MAS', departureTime: '22:30', arrivalTime: '07:10', duration: '32h 40m', distance: 2182, pantryAvailable: true },
  { id: 'tr-08', trainNumber: '12627', name: 'Karnataka Express', type: 'SUPERFAST', sourceCode: 'NDLS', destCode: 'SBC', departureTime: '21:15', arrivalTime: '06:20', duration: '33h 5m', distance: 2444, pantryAvailable: false },
  { id: 'tr-09', trainNumber: '12723', name: 'Telangana Express', type: 'SUPERFAST', sourceCode: 'NDLS', destCode: 'HYB', departureTime: '06:50', arrivalTime: '05:50', duration: '23h 0m', distance: 1648, pantryAvailable: false },
  { id: 'tr-10', trainNumber: '14853', name: 'Marudhar Express', type: 'EXPRESS', sourceCode: 'NDLS', destCode: 'JP', departureTime: '17:40', arrivalTime: '23:15', duration: '5h 35m', distance: 309, pantryAvailable: false },
  { id: 'tr-11', trainNumber: '12431', name: 'Trivandrum Rajdhani Express', type: 'RAJDHANI', sourceCode: 'NDLS', destCode: 'TVC', departureTime: '11:25', arrivalTime: '19:20', duration: '31h 55m', distance: 2810, pantryAvailable: true },
  { id: 'tr-12', trainNumber: '15636', name: 'Guwahati Express', type: 'EXPRESS', sourceCode: 'NDLS', destCode: 'GHY', departureTime: '14:25', arrivalTime: '21:00', duration: '30h 35m', distance: 1902, pantryAvailable: false },
];

// ── Build full Train objects from templates ────────────────

export const mockTrains: Train[] = trainTemplates.map((t) => {
  const source = findStation(t.sourceCode);
  const dest = findStation(t.destCode);
  return {
    id: t.id,
    trainNumber: t.trainNumber,
    name: t.name,
    type: t.type,
    source,
    destination: dest,
    departureTime: t.departureTime,
    arrivalTime: t.arrivalTime,
    duration: t.duration,
    distance: t.distance,
    runningDays: [true, true, true, true, true, true, true],
    coaches: makeCoaches(t.id),
    isActive: true,
    pantryAvailable: t.pantryAvailable,
  };
});

// ── Seeded random for determinism per route ───────────────

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

// ── Fare ranges per class ─────────────────────────────────

interface FareRange {
  min: number;
  max: number;
}

const fareRanges: Record<string, FareRange> = {
  SL: { min: 350, max: 800 },
  '3A': { min: 800, max: 2000 },
  '2A': { min: 1200, max: 3000 },
  '1A': { min: 2000, max: 5000 },
  CC: { min: 400, max: 1200 },
};

// ── Generate class availability ───────────────────────────

function generateClassAvailability(
  rand: () => number,
  distance: number,
  trainType: string,
): ClassAvailability[] {
  const isChairCar = trainType === 'SHATABDI' || trainType === 'VANDE_BHARAT';
  const classes: CoachType[] = isChairCar
    ? ['CC' as CoachType, '1A' as CoachType]
    : ['SL' as CoachType, '3A' as CoachType, '2A' as CoachType, '1A' as CoachType];

  const now = new Date().toISOString();

  return classes.map((ct) => {
    const range = fareRanges[ct] || fareRanges['3A'];
    const distanceFactor = Math.min(distance / 2500, 1);
    const fare = Math.round(range.min + (range.max - range.min) * distanceFactor);
    const roundedFare = Math.round(fare / 5) * 5;

    const statusRoll = rand();
    let status: 'AVAILABLE' | 'RAC' | 'WAITLIST' | 'REGRET';
    let availableSeats: number;
    let waitlistCount: number | undefined;

    if (statusRoll < 0.55) {
      status = 'AVAILABLE';
      availableSeats = Math.floor(rand() * 60) + 5;
      waitlistCount = undefined;
    } else if (statusRoll < 0.75) {
      status = 'RAC';
      availableSeats = Math.floor(rand() * 8) + 1;
      waitlistCount = undefined;
    } else if (statusRoll < 0.95) {
      status = 'WAITLIST';
      availableSeats = 0;
      waitlistCount = Math.floor(rand() * 30) + 1;
    } else {
      status = 'REGRET';
      availableSeats = 0;
      waitlistCount = undefined;
    }

    return {
      coachType: ct,
      totalSeats: ct === ('1A' as CoachType) ? 24 : ct === ('CC' as CoachType) ? 78 : 72,
      availableSeats,
      fare: roundedFare,
      status,
      waitlistCount,
      lastUpdated: now,
    };
  });
}

// ── Generate fare breakdown ───────────────────────────────

function generateFareBreakdown(baseFare: number, trainType: string): FareBreakdown {
  const reservationCharge = 40;
  const superfastCharge = trainType === 'SUPERFAST' || trainType === 'RAJDHANI' ? 75 : 0;
  const gst = Math.round(baseFare * 0.05);
  const cateringCharge = trainType === 'RAJDHANI' || trainType === 'SHATABDI' ? 250 : 0;
  const totalFare = baseFare + reservationCharge + superfastCharge + gst + cateringCharge;

  return {
    baseFare,
    reservationCharge,
    superfastCharge,
    gst,
    cateringCharge,
    dynamicPricing: 0,
    totalFare,
    loyaltyDiscount: 0,
    promoDiscount: 0,
    finalFare: totalFare,
  };
}

// ── Time generation helpers ───────────────────────────────

const departTimes = [
  '04:30', '05:15', '06:10', '06:50', '07:30', '08:15', '09:00', '10:20',
  '11:25', '12:30', '14:00', '15:15', '16:35', '17:40', '19:05', '20:50',
  '21:15', '22:30', '23:45',
];

const durations = [
  '3h 40m', '4h 15m', '5h 35m', '6h 20m', '7h 35m', '8h 30m', '10h 15m',
  '12h 45m', '14h 30m', '16h 0m', '17h 25m', '20h 10m', '23h 0m', '26h 30m',
  '28h 15m', '31h 55m', '33h 50m',
];

function addTime(time: string, durationStr: string): string {
  const [h, m] = time.split(':').map(Number);
  const hMatch = durationStr.match(/(\d+)h/);
  const mMatch = durationStr.match(/(\d+)m/);
  const dH = hMatch ? parseInt(hMatch[1], 10) : 0;
  const dM = mMatch ? parseInt(mMatch[1], 10) : 0;
  const totalMin = (h * 60 + m + dH * 60 + dM) % (24 * 60);
  const rH = Math.floor(totalMin / 60).toString().padStart(2, '0');
  const rM = (totalMin % 60).toString().padStart(2, '0');
  return `${rH}:${rM}`;
}

// ── Train names for generated results ─────────────────────

const trainNameParts = [
  'Rajdhani', 'Shatabdi', 'Duronto', 'Garib Rath', 'Jan Shatabdi',
  'Sampark Kranti', 'Humsafar', 'Antyodaya', 'Tejas', 'Mahamana',
];

const trainTypes = ['RAJDHANI', 'SHATABDI', 'DURONTO', 'VANDE_BHARAT', 'SUPERFAST', 'EXPRESS'];

// ============================================
// mockSearchResults
// Returns 4–8 plausible train results for any
// from/to combination. Uses exact matches from
// mockTrains first, then generates additional
// trains to fill the minimum.
// ============================================

export function mockSearchResults(
  fromCode: string,
  toCode: string,
  date: string,
): SearchResult {
  const fromStation = findStation(fromCode);
  const toStation = findStation(toCode);
  const seed = hashCode(`${fromCode}-${toCode}-${date}`);
  const rand = seededRandom(seed);

  // 1. Exact matches from mock trains (either direction)
  const exactMatches = mockTrains.filter(
    (t) =>
      (t.source.code === fromCode && t.destination.code === toCode) ||
      (t.source.code === toCode && t.destination.code === fromCode),
  );

  const results: TrainAvailability[] = exactMatches.map((train) => {
    const isReversed = train.source.code !== fromCode;
    const availability = generateClassAvailability(rand, train.distance, train.type);
    const minFare = Math.min(...availability.map((a) => a.fare));

    return {
      train: isReversed
        ? { ...train, source: train.destination, destination: train.source }
        : train,
      availability,
      departureTime: isReversed ? train.arrivalTime : train.departureTime,
      arrivalTime: isReversed ? train.departureTime : train.arrivalTime,
      duration: train.duration,
      source: isReversed ? train.destination : train.source,
      destination: isReversed ? train.source : train.destination,
      fareBreakdown: generateFareBreakdown(minFare, train.type),
    };
  });

  // 2. Generate additional trains to ensure 4-8 results
  const targetCount = Math.floor(rand() * 5) + 4; // 4 to 8
  const toGenerate = Math.max(0, targetCount - results.length);
  const estimatedDistance = 300 + Math.floor(rand() * 2200);

  for (let i = 0; i < toGenerate; i++) {
    const typeIndex = Math.floor(rand() * trainTypes.length);
    const trainType = trainTypes[typeIndex];
    const nameIndex = Math.floor(rand() * trainNameParts.length);
    const trainNumber = (10000 + Math.floor(rand() * 9999)).toString();
    const trainId = `gen-${fromCode}-${toCode}-${i}`;

    const depIndex = Math.floor(rand() * departTimes.length);
    const durIndex = Math.min(
      Math.floor(rand() * durations.length),
      durations.length - 1,
    );
    const dep = departTimes[depIndex];
    const dur = durations[durIndex];
    const arr = addTime(dep, dur);

    const dist = Math.max(150, estimatedDistance + Math.floor((rand() - 0.5) * 400));
    const pantryAvail = trainType === 'RAJDHANI' || trainType === 'SHATABDI' || trainType === 'VANDE_BHARAT' || rand() > 0.6;

    const cityFrom = fromStation.city || fromCode;
    const genName = `${cityFrom} ${trainNameParts[nameIndex]} ${trainType === 'EXPRESS' ? 'Express' : trainType === 'SUPERFAST' ? 'SF Express' : ''}`.trim();

    const train: Train = {
      id: trainId,
      trainNumber,
      name: genName,
      type: trainType,
      source: fromStation,
      destination: toStation,
      departureTime: dep,
      arrivalTime: arr,
      duration: dur,
      distance: dist,
      runningDays: [true, true, true, true, true, true, true],
      coaches: makeCoaches(trainId),
      isActive: true,
      pantryAvailable: pantryAvail,
    };

    const availability = generateClassAvailability(rand, dist, trainType);
    const minFare = Math.min(...availability.map((a) => a.fare));

    results.push({
      train,
      availability,
      departureTime: dep,
      arrivalTime: arr,
      duration: dur,
      source: fromStation,
      destination: toStation,
      fareBreakdown: generateFareBreakdown(minFare, trainType),
    });
  }

  // Sort by departure time
  results.sort((a, b) => {
    const [aH, aM] = a.departureTime.split(':').map(Number);
    const [bH, bM] = b.departureTime.split(':').map(Number);
    return aH * 60 + aM - (bH * 60 + bM);
  });

  return {
    trains: results,
    totalResults: results.length,
    searchDate: date,
    fromStation,
    toStation,
  };
}
