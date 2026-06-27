import { PrismaClient, TrainType, CoachType, SeatType, Gender, BerthPreference, Role } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// ── 50 Realistic Indian Railway Stations ──────────────────
const stations = [
  { name: 'New Delhi', code: 'NDLS', city: 'New Delhi', state: 'Delhi', lat: 28.6421, lng: 77.2190 },
  { name: 'Mumbai Central', code: 'MMCT', city: 'Mumbai', state: 'Maharashtra', lat: 18.9712, lng: 72.8197 },
  { name: 'Chennai Central', code: 'MAS', city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  { name: 'Howrah Junction', code: 'HWH', city: 'Kolkata', state: 'West Bengal', lat: 22.5839, lng: 88.3428 },
  { name: 'Bangalore City', code: 'SBC', city: 'Bengaluru', state: 'Karnataka', lat: 12.9784, lng: 77.5714 },
  { name: 'Hyderabad Deccan', code: 'HYB', city: 'Hyderabad', state: 'Telangana', lat: 17.3850, lng: 78.4867 },
  { name: 'Ahmedabad Junction', code: 'ADI', city: 'Ahmedabad', state: 'Gujarat', lat: 23.0258, lng: 72.5873 },
  { name: 'Pune Junction', code: 'PUNE', city: 'Pune', state: 'Maharashtra', lat: 18.5285, lng: 73.8745 },
  { name: 'Jaipur Junction', code: 'JP', city: 'Jaipur', state: 'Rajasthan', lat: 26.9196, lng: 75.7878 },
  { name: 'Lucknow Charbagh', code: 'LKO', city: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8319, lng: 80.9208 },
  { name: 'Kanpur Central', code: 'CNB', city: 'Kanpur', state: 'Uttar Pradesh', lat: 26.4600, lng: 80.3504 },
  { name: 'Nagpur Junction', code: 'NGP', city: 'Nagpur', state: 'Maharashtra', lat: 21.1458, lng: 79.0882 },
  { name: 'Patna Junction', code: 'PNBE', city: 'Patna', state: 'Bihar', lat: 25.6093, lng: 85.1376 },
  { name: 'Bhopal Junction', code: 'BPL', city: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2681, lng: 77.4124 },
  { name: 'Visakhapatnam', code: 'VSKP', city: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.7231, lng: 83.3013 },
  { name: 'Varanasi Junction', code: 'BSB', city: 'Varanasi', state: 'Uttar Pradesh', lat: 25.3150, lng: 83.0105 },
  { name: 'Agra Cantt', code: 'AGC', city: 'Agra', state: 'Uttar Pradesh', lat: 27.1591, lng: 78.0116 },
  { name: 'Thiruvananthapuram Central', code: 'TVC', city: 'Thiruvananthapuram', state: 'Kerala', lat: 8.4893, lng: 76.9519 },
  { name: 'Coimbatore Junction', code: 'CBE', city: 'Coimbatore', state: 'Tamil Nadu', lat: 10.9969, lng: 76.9601 },
  { name: 'Guwahati', code: 'GHY', city: 'Guwahati', state: 'Assam', lat: 26.1862, lng: 91.7688 },
  { name: 'Secunderabad Junction', code: 'SC', city: 'Hyderabad', state: 'Telangana', lat: 17.4337, lng: 78.5016 },
  { name: 'Mumbai CST', code: 'CSMT', city: 'Mumbai', state: 'Maharashtra', lat: 18.9402, lng: 72.8357 },
  { name: 'Kolkata Sealdah', code: 'SDAH', city: 'Kolkata', state: 'West Bengal', lat: 22.5654, lng: 88.3694 },
  { name: 'Amritsar Junction', code: 'ASR', city: 'Amritsar', state: 'Punjab', lat: 31.6400, lng: 74.8765 },
  { name: 'Chandigarh', code: 'CDG', city: 'Chandigarh', state: 'Chandigarh', lat: 30.6903, lng: 76.8444 },
  { name: 'Dehradun', code: 'DDN', city: 'Dehradun', state: 'Uttarakhand', lat: 30.3262, lng: 78.0306 },
  { name: 'Jammu Tawi', code: 'JAT', city: 'Jammu', state: 'Jammu & Kashmir', lat: 32.7346, lng: 74.8673 },
  { name: 'Kochi', code: 'ERS', city: 'Kochi', state: 'Kerala', lat: 9.9666, lng: 76.2827 },
  { name: 'Madurai Junction', code: 'MDU', city: 'Madurai', state: 'Tamil Nadu', lat: 9.9198, lng: 78.1198 },
  { name: 'Mysuru Junction', code: 'MYS', city: 'Mysuru', state: 'Karnataka', lat: 12.2996, lng: 76.6463 },
  { name: 'Goa (Madgaon)', code: 'MAO', city: 'Margao', state: 'Goa', lat: 15.2735, lng: 73.9569 },
  { name: 'Jodhpur Junction', code: 'JU', city: 'Jodhpur', state: 'Rajasthan', lat: 26.2961, lng: 73.0197 },
  { name: 'Udaipur City', code: 'UDZ', city: 'Udaipur', state: 'Rajasthan', lat: 24.5797, lng: 73.6906 },
  { name: 'Indore Junction', code: 'INDB', city: 'Indore', state: 'Madhya Pradesh', lat: 22.7176, lng: 75.8037 },
  { name: 'Raipur Junction', code: 'R', city: 'Raipur', state: 'Chhattisgarh', lat: 21.2510, lng: 81.6294 },
  { name: 'Ranchi', code: 'RNC', city: 'Ranchi', state: 'Jharkhand', lat: 23.3142, lng: 85.3239 },
  { name: 'Bhubaneswar', code: 'BBS', city: 'Bhubaneswar', state: 'Odisha', lat: 20.2707, lng: 85.8372 },
  { name: 'Gorakhpur Junction', code: 'GKP', city: 'Gorakhpur', state: 'Uttar Pradesh', lat: 26.7474, lng: 83.3642 },
  { name: 'Allahabad Junction', code: 'ALD', city: 'Prayagraj', state: 'Uttar Pradesh', lat: 25.4307, lng: 81.8463 },
  { name: 'Vijayawada Junction', code: 'BZA', city: 'Vijayawada', state: 'Andhra Pradesh', lat: 16.5175, lng: 80.6186 },
  { name: 'Surat', code: 'ST', city: 'Surat', state: 'Gujarat', lat: 21.2052, lng: 72.8403 },
  { name: 'Vadodara Junction', code: 'BRC', city: 'Vadodara', state: 'Gujarat', lat: 22.3106, lng: 73.1812 },
  { name: 'Gwalior Junction', code: 'GWL', city: 'Gwalior', state: 'Madhya Pradesh', lat: 26.2112, lng: 78.1823 },
  { name: 'Jabalpur Junction', code: 'JBP', city: 'Jabalpur', state: 'Madhya Pradesh', lat: 23.1701, lng: 79.9356 },
  { name: 'Hubli Junction', code: 'UBL', city: 'Hubli', state: 'Karnataka', lat: 15.3509, lng: 75.1346 },
  { name: 'Tirupati', code: 'TPTY', city: 'Tirupati', state: 'Andhra Pradesh', lat: 13.6334, lng: 79.4193 },
  { name: 'Mangalore Central', code: 'MAQ', city: 'Mangalore', state: 'Karnataka', lat: 12.8654, lng: 74.8426 },
  { name: 'Ajmer Junction', code: 'AII', city: 'Ajmer', state: 'Rajasthan', lat: 26.4521, lng: 74.6405 },
  { name: 'Kota Junction', code: 'KOTA', city: 'Kota', state: 'Rajasthan', lat: 25.1832, lng: 75.8649 },
  { name: 'Haridwar Junction', code: 'HW', city: 'Haridwar', state: 'Uttarakhand', lat: 29.9186, lng: 78.1098 },
];

// ── 20 Realistic Indian Trains with Schedules ─────────────
interface TrainData {
  number: string;
  name: string;
  type: TrainType;
  runsOnDays: string;
  coaches: { type: CoachType; count: number; seatsPerCoach: number }[];
  schedule: { stationCode: string; arrival: string | null; departure: string | null; stopNumber: number; distance: number; dayOffset: number }[];
}

const trains: TrainData[] = [
  {
    number: '12301',
    name: 'Rajdhani Express (NDLS-HWH)',
    type: TrainType.RAJDHANI,
    runsOnDays: '1111111',
    coaches: [
      { type: CoachType.FIRST_AC, count: 1, seatsPerCoach: 24 },
      { type: CoachType.SECOND_AC, count: 4, seatsPerCoach: 48 },
      { type: CoachType.THIRD_AC, count: 8, seatsPerCoach: 64 },
    ],
    schedule: [
      { stationCode: 'NDLS', arrival: null, departure: '16:55', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'CNB', arrival: '22:10', departure: '22:20', stopNumber: 2, distance: 440, dayOffset: 0 },
      { stationCode: 'ALD', arrival: '00:15', departure: '00:20', stopNumber: 3, distance: 634, dayOffset: 1 },
      { stationCode: 'PNBE', arrival: '06:15', departure: '06:25', stopNumber: 4, distance: 998, dayOffset: 1 },
      { stationCode: 'HWH', arrival: '09:55', departure: null, stopNumber: 5, distance: 1447, dayOffset: 1 },
    ],
  },
  {
    number: '12951',
    name: 'Mumbai Rajdhani Express',
    type: TrainType.RAJDHANI,
    runsOnDays: '1111111',
    coaches: [
      { type: CoachType.FIRST_AC, count: 2, seatsPerCoach: 24 },
      { type: CoachType.SECOND_AC, count: 5, seatsPerCoach: 48 },
      { type: CoachType.THIRD_AC, count: 6, seatsPerCoach: 64 },
    ],
    schedule: [
      { stationCode: 'MMCT', arrival: null, departure: '16:35', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'BRC', arrival: '20:50', departure: '20:55', stopNumber: 2, distance: 392, dayOffset: 0 },
      { stationCode: 'KOTA', arrival: '01:55', departure: '02:00', stopNumber: 3, distance: 799, dayOffset: 1 },
      { stationCode: 'NDLS', arrival: '08:35', departure: null, stopNumber: 4, distance: 1384, dayOffset: 1 },
    ],
  },
  {
    number: '12002',
    name: 'Bhopal Shatabdi Express',
    type: TrainType.SHATABDI,
    runsOnDays: '1111110',
    coaches: [
      { type: CoachType.EC, count: 2, seatsPerCoach: 56 },
      { type: CoachType.CC, count: 8, seatsPerCoach: 73 },
    ],
    schedule: [
      { stationCode: 'NDLS', arrival: null, departure: '06:15', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'AGC', arrival: '08:12', departure: '08:14', stopNumber: 2, distance: 195, dayOffset: 0 },
      { stationCode: 'GWL', arrival: '09:33', departure: '09:35', stopNumber: 3, distance: 316, dayOffset: 0 },
      { stationCode: 'JBP', arrival: '13:05', departure: '13:10', stopNumber: 4, distance: 703, dayOffset: 0 },
      { stationCode: 'BPL', arrival: '15:45', departure: null, stopNumber: 5, distance: 701, dayOffset: 0 },
    ],
  },
  {
    number: '12259',
    name: 'Sealdah Duronto Express',
    type: TrainType.DURONTO,
    runsOnDays: '1010100',
    coaches: [
      { type: CoachType.FIRST_AC, count: 1, seatsPerCoach: 24 },
      { type: CoachType.SECOND_AC, count: 3, seatsPerCoach: 48 },
      { type: CoachType.THIRD_AC, count: 9, seatsPerCoach: 64 },
      { type: CoachType.SL, count: 4, seatsPerCoach: 72 },
    ],
    schedule: [
      { stationCode: 'NDLS', arrival: null, departure: '20:05', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'SDAH', arrival: '10:05', departure: null, stopNumber: 2, distance: 1453, dayOffset: 1 },
    ],
  },
  {
    number: '12627',
    name: 'Karnataka Express',
    type: TrainType.SUPERFAST,
    runsOnDays: '1111111',
    coaches: [
      { type: CoachType.FIRST_AC, count: 1, seatsPerCoach: 24 },
      { type: CoachType.SECOND_AC, count: 3, seatsPerCoach: 48 },
      { type: CoachType.THIRD_AC, count: 6, seatsPerCoach: 64 },
      { type: CoachType.SL, count: 10, seatsPerCoach: 72 },
    ],
    schedule: [
      { stationCode: 'NDLS', arrival: null, departure: '21:30', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'AGC', arrival: '00:04', departure: '00:09', stopNumber: 2, distance: 195, dayOffset: 1 },
      { stationCode: 'BPL', arrival: '08:30', departure: '08:40', stopNumber: 3, distance: 701, dayOffset: 1 },
      { stationCode: 'NGP', arrival: '15:10', departure: '15:20', stopNumber: 4, distance: 1094, dayOffset: 1 },
      { stationCode: 'SC', arrival: '23:50', departure: '00:10', stopNumber: 5, distance: 1662, dayOffset: 1 },
      { stationCode: 'SBC', arrival: '06:40', departure: null, stopNumber: 6, distance: 2444, dayOffset: 2 },
    ],
  },
  {
    number: '12621',
    name: 'Tamil Nadu Express',
    type: TrainType.SUPERFAST,
    runsOnDays: '1111111',
    coaches: [
      { type: CoachType.FIRST_AC, count: 1, seatsPerCoach: 24 },
      { type: CoachType.SECOND_AC, count: 4, seatsPerCoach: 48 },
      { type: CoachType.THIRD_AC, count: 6, seatsPerCoach: 64 },
      { type: CoachType.SL, count: 10, seatsPerCoach: 72 },
    ],
    schedule: [
      { stationCode: 'NDLS', arrival: null, departure: '22:30', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'AGC', arrival: '01:10', departure: '01:15', stopNumber: 2, distance: 195, dayOffset: 1 },
      { stationCode: 'BPL', arrival: '09:20', departure: '09:30', stopNumber: 3, distance: 701, dayOffset: 1 },
      { stationCode: 'NGP', arrival: '16:10', departure: '16:25', stopNumber: 4, distance: 1094, dayOffset: 1 },
      { stationCode: 'BZA', arrival: '02:15', departure: '02:25', stopNumber: 5, distance: 1641, dayOffset: 2 },
      { stationCode: 'MAS', arrival: '08:30', departure: null, stopNumber: 6, distance: 2182, dayOffset: 2 },
    ],
  },
  {
    number: '22691',
    name: 'Rajdhani Express (NDLS-SBC)',
    type: TrainType.RAJDHANI,
    runsOnDays: '1011001',
    coaches: [
      { type: CoachType.FIRST_AC, count: 1, seatsPerCoach: 24 },
      { type: CoachType.SECOND_AC, count: 5, seatsPerCoach: 48 },
      { type: CoachType.THIRD_AC, count: 7, seatsPerCoach: 64 },
    ],
    schedule: [
      { stationCode: 'NDLS', arrival: null, departure: '20:50', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'AGC', arrival: '23:05', departure: '23:10', stopNumber: 2, distance: 195, dayOffset: 0 },
      { stationCode: 'BPL', arrival: '06:00', departure: '06:10', stopNumber: 3, distance: 701, dayOffset: 1 },
      { stationCode: 'SC', arrival: '19:40', departure: '19:55', stopNumber: 4, distance: 1662, dayOffset: 1 },
      { stationCode: 'SBC', arrival: '06:00', departure: null, stopNumber: 5, distance: 2444, dayOffset: 2 },
    ],
  },
  {
    number: '12431',
    name: 'Trivandrum Rajdhani Express',
    type: TrainType.RAJDHANI,
    runsOnDays: '0100010',
    coaches: [
      { type: CoachType.FIRST_AC, count: 1, seatsPerCoach: 24 },
      { type: CoachType.SECOND_AC, count: 4, seatsPerCoach: 48 },
      { type: CoachType.THIRD_AC, count: 8, seatsPerCoach: 64 },
    ],
    schedule: [
      { stationCode: 'NDLS', arrival: null, departure: '10:55', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'KOTA', arrival: '16:35', departure: '16:40', stopNumber: 2, distance: 465, dayOffset: 0 },
      { stationCode: 'BRC', arrival: '23:20', departure: '23:25', stopNumber: 3, distance: 984, dayOffset: 0 },
      { stationCode: 'MAO', arrival: '11:35', departure: '11:45', stopNumber: 4, distance: 1600, dayOffset: 1 },
      { stationCode: 'MAQ', arrival: '16:15', departure: '16:20', stopNumber: 5, distance: 1870, dayOffset: 1 },
      { stationCode: 'ERS', arrival: '22:10', departure: '22:15', stopNumber: 6, distance: 2250, dayOffset: 1 },
      { stationCode: 'TVC', arrival: '04:55', departure: null, stopNumber: 7, distance: 2634, dayOffset: 2 },
    ],
  },
  {
    number: '12723',
    name: 'Telangana Express',
    type: TrainType.SUPERFAST,
    runsOnDays: '1111111',
    coaches: [
      { type: CoachType.SECOND_AC, count: 3, seatsPerCoach: 48 },
      { type: CoachType.THIRD_AC, count: 6, seatsPerCoach: 64 },
      { type: CoachType.SL, count: 11, seatsPerCoach: 72 },
    ],
    schedule: [
      { stationCode: 'NDLS', arrival: null, departure: '06:50', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'AGC', arrival: '09:18', departure: '09:23', stopNumber: 2, distance: 195, dayOffset: 0 },
      { stationCode: 'BPL', arrival: '18:10', departure: '18:20', stopNumber: 3, distance: 701, dayOffset: 0 },
      { stationCode: 'NGP', arrival: '01:30', departure: '01:40', stopNumber: 4, distance: 1094, dayOffset: 1 },
      { stationCode: 'SC', arrival: '10:15', departure: null, stopNumber: 5, distance: 1662, dayOffset: 1 },
    ],
  },
  {
    number: '12903',
    name: 'Golden Temple Mail',
    type: TrainType.SUPERFAST,
    runsOnDays: '1111111',
    coaches: [
      { type: CoachType.FIRST_AC, count: 1, seatsPerCoach: 24 },
      { type: CoachType.SECOND_AC, count: 3, seatsPerCoach: 48 },
      { type: CoachType.THIRD_AC, count: 5, seatsPerCoach: 64 },
      { type: CoachType.SL, count: 8, seatsPerCoach: 72 },
    ],
    schedule: [
      { stationCode: 'MMCT', arrival: null, departure: '21:00', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'ST', arrival: '01:10', departure: '01:15', stopNumber: 2, distance: 263, dayOffset: 1 },
      { stationCode: 'BRC', arrival: '03:35', departure: '03:40', stopNumber: 3, distance: 392, dayOffset: 1 },
      { stationCode: 'KOTA', arrival: '09:50', departure: '09:55', stopNumber: 4, distance: 799, dayOffset: 1 },
      { stationCode: 'NDLS', arrival: '16:55', departure: '17:15', stopNumber: 5, distance: 1384, dayOffset: 1 },
      { stationCode: 'CDG', arrival: '21:45', departure: '21:55', stopNumber: 6, distance: 1630, dayOffset: 1 },
      { stationCode: 'ASR', arrival: '04:40', departure: null, stopNumber: 7, distance: 1926, dayOffset: 2 },
    ],
  },
  {
    number: '22119',
    name: 'Mumbai CSMT Tejas Express',
    type: TrainType.TEJAS,
    runsOnDays: '1111110',
    coaches: [
      { type: CoachType.EC, count: 3, seatsPerCoach: 56 },
      { type: CoachType.CC, count: 9, seatsPerCoach: 73 },
    ],
    schedule: [
      { stationCode: 'CSMT', arrival: null, departure: '06:25', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'MAO', arrival: '14:45', departure: null, stopNumber: 2, distance: 581, dayOffset: 0 },
    ],
  },
  {
    number: '22436',
    name: 'Vande Bharat Express (NDLS-BSB)',
    type: TrainType.VANDE_BHARAT,
    runsOnDays: '1111110',
    coaches: [
      { type: CoachType.EC, count: 2, seatsPerCoach: 52 },
      { type: CoachType.CC, count: 14, seatsPerCoach: 73 },
    ],
    schedule: [
      { stationCode: 'NDLS', arrival: null, departure: '06:00', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'CNB', arrival: '10:10', departure: '10:12', stopNumber: 2, distance: 440, dayOffset: 0 },
      { stationCode: 'ALD', arrival: '11:50', departure: '11:52', stopNumber: 3, distance: 634, dayOffset: 0 },
      { stationCode: 'BSB', arrival: '14:00', departure: null, stopNumber: 4, distance: 759, dayOffset: 0 },
    ],
  },
  {
    number: '12245',
    name: 'Howrah Duronto Express',
    type: TrainType.DURONTO,
    runsOnDays: '1010010',
    coaches: [
      { type: CoachType.FIRST_AC, count: 1, seatsPerCoach: 24 },
      { type: CoachType.SECOND_AC, count: 4, seatsPerCoach: 48 },
      { type: CoachType.THIRD_AC, count: 8, seatsPerCoach: 64 },
    ],
    schedule: [
      { stationCode: 'NDLS', arrival: null, departure: '13:30', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'HWH', arrival: '07:40', departure: null, stopNumber: 2, distance: 1447, dayOffset: 1 },
    ],
  },
  {
    number: '12049',
    name: 'Gatimaan Express',
    type: TrainType.SUPERFAST,
    runsOnDays: '1111110',
    coaches: [
      { type: CoachType.EC, count: 2, seatsPerCoach: 56 },
      { type: CoachType.CC, count: 8, seatsPerCoach: 73 },
    ],
    schedule: [
      { stationCode: 'NDLS', arrival: null, departure: '08:10', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'AGC', arrival: '09:50', departure: null, stopNumber: 2, distance: 195, dayOffset: 0 },
    ],
  },
  {
    number: '12425',
    name: 'Jammu Rajdhani Express',
    type: TrainType.RAJDHANI,
    runsOnDays: '1110111',
    coaches: [
      { type: CoachType.FIRST_AC, count: 1, seatsPerCoach: 24 },
      { type: CoachType.SECOND_AC, count: 4, seatsPerCoach: 48 },
      { type: CoachType.THIRD_AC, count: 8, seatsPerCoach: 64 },
    ],
    schedule: [
      { stationCode: 'NDLS', arrival: null, departure: '20:30', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'CDG', arrival: '01:15', departure: '01:20', stopNumber: 2, distance: 246, dayOffset: 1 },
      { stationCode: 'JAT', arrival: '06:30', departure: null, stopNumber: 3, distance: 583, dayOffset: 1 },
    ],
  },
  {
    number: '12839',
    name: 'Chennai Mail',
    type: TrainType.SUPERFAST,
    runsOnDays: '1111111',
    coaches: [
      { type: CoachType.FIRST_AC, count: 1, seatsPerCoach: 24 },
      { type: CoachType.SECOND_AC, count: 3, seatsPerCoach: 48 },
      { type: CoachType.THIRD_AC, count: 6, seatsPerCoach: 64 },
      { type: CoachType.SL, count: 9, seatsPerCoach: 72 },
    ],
    schedule: [
      { stationCode: 'HWH', arrival: null, departure: '23:50', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'BBS', arrival: '06:40', departure: '06:50', stopNumber: 2, distance: 440, dayOffset: 1 },
      { stationCode: 'VSKP', arrival: '12:20', departure: '12:35', stopNumber: 3, distance: 790, dayOffset: 1 },
      { stationCode: 'BZA', arrival: '18:30', departure: '18:45', stopNumber: 4, distance: 1137, dayOffset: 1 },
      { stationCode: 'MAS', arrival: '03:45', departure: null, stopNumber: 5, distance: 1662, dayOffset: 2 },
    ],
  },
  {
    number: '12285',
    name: 'Secunderabad Duronto Express',
    type: TrainType.DURONTO,
    runsOnDays: '1010100',
    coaches: [
      { type: CoachType.SECOND_AC, count: 4, seatsPerCoach: 48 },
      { type: CoachType.THIRD_AC, count: 8, seatsPerCoach: 64 },
      { type: CoachType.SL, count: 5, seatsPerCoach: 72 },
    ],
    schedule: [
      { stationCode: 'NDLS', arrival: null, departure: '13:05', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'SC', arrival: '08:30', departure: null, stopNumber: 2, distance: 1662, dayOffset: 1 },
    ],
  },
  {
    number: '12155',
    name: 'Shaan-e-Punjab Express',
    type: TrainType.SUPERFAST,
    runsOnDays: '1111111',
    coaches: [
      { type: CoachType.FIRST_AC, count: 1, seatsPerCoach: 24 },
      { type: CoachType.SECOND_AC, count: 2, seatsPerCoach: 48 },
      { type: CoachType.THIRD_AC, count: 5, seatsPerCoach: 64 },
      { type: CoachType.SL, count: 8, seatsPerCoach: 72 },
    ],
    schedule: [
      { stationCode: 'NDLS', arrival: null, departure: '16:30', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'CDG', arrival: '20:00', departure: '20:10', stopNumber: 2, distance: 246, dayOffset: 0 },
      { stationCode: 'ASR', arrival: '23:15', departure: null, stopNumber: 3, distance: 447, dayOffset: 0 },
    ],
  },
  {
    number: '12309',
    name: 'Rajdhani Express (NDLS-PNBE)',
    type: TrainType.RAJDHANI,
    runsOnDays: '1111111',
    coaches: [
      { type: CoachType.FIRST_AC, count: 1, seatsPerCoach: 24 },
      { type: CoachType.SECOND_AC, count: 4, seatsPerCoach: 48 },
      { type: CoachType.THIRD_AC, count: 8, seatsPerCoach: 64 },
    ],
    schedule: [
      { stationCode: 'NDLS', arrival: null, departure: '17:00', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'CNB', arrival: '22:30', departure: '22:35', stopNumber: 2, distance: 440, dayOffset: 0 },
      { stationCode: 'PNBE', arrival: '07:25', departure: null, stopNumber: 3, distance: 998, dayOffset: 1 },
    ],
  },
  {
    number: '12013',
    name: 'Amritsar Shatabdi Express',
    type: TrainType.SHATABDI,
    runsOnDays: '1111110',
    coaches: [
      { type: CoachType.EC, count: 2, seatsPerCoach: 56 },
      { type: CoachType.CC, count: 9, seatsPerCoach: 73 },
    ],
    schedule: [
      { stationCode: 'NDLS', arrival: null, departure: '07:20', stopNumber: 1, distance: 0, dayOffset: 0 },
      { stationCode: 'CDG', arrival: '10:30', departure: '10:35', stopNumber: 2, distance: 246, dayOffset: 0 },
      { stationCode: 'ASR', arrival: '13:20', departure: null, stopNumber: 3, distance: 447, dayOffset: 0 },
    ],
  },
];

// ── Pricing Matrix (per km rates in ₹) ───────────────────
const pricePerKm: Record<CoachType, number> = {
  [CoachType.SL]: 0.60,
  [CoachType.THIRD_AC]: 1.40,
  [CoachType.SECOND_AC]: 2.10,
  [CoachType.FIRST_AC]: 3.50,
  [CoachType.CC]: 1.80,
  [CoachType.EC]: 3.00,
  [CoachType.SECOND_SITTING]: 0.30,
};

const baseCharge: Record<CoachType, number> = {
  [CoachType.SL]: 120,
  [CoachType.THIRD_AC]: 350,
  [CoachType.SECOND_AC]: 550,
  [CoachType.FIRST_AC]: 1050,
  [CoachType.CC]: 300,
  [CoachType.EC]: 750,
  [CoachType.SECOND_SITTING]: 50,
};

function calculateFare(distance: number, coachType: CoachType): number {
  const fare = baseCharge[coachType] + distance * pricePerKm[coachType];
  return Math.round(fare / 5) * 5; // Round to nearest ₹5
}

// ── Seat generation helper ───────────────────────────────
function generateSeats(coachType: CoachType, totalSeats: number): { seatNumber: number; type: SeatType }[] {
  const seats: { seatNumber: number; type: SeatType }[] = [];

  if (coachType === CoachType.SL || coachType === CoachType.THIRD_AC || coachType === CoachType.SECOND_AC) {
    // Sleeper/AC layout: groups of 8 (6 main + 2 side)
    for (let i = 1; i <= totalSeats; i++) {
      const posInGroup = i % 8;
      let seatType: SeatType;
      switch (posInGroup) {
        case 1: case 4: seatType = SeatType.LOWER; break;
        case 2: case 5: seatType = SeatType.MIDDLE; break;
        case 3: case 6: seatType = SeatType.UPPER; break;
        case 7: seatType = SeatType.SIDE_LOWER; break;
        case 0: seatType = SeatType.SIDE_UPPER; break;
        default: seatType = SeatType.LOWER;
      }
      seats.push({ seatNumber: i, type: seatType });
    }
  } else if (coachType === CoachType.FIRST_AC) {
    // First AC: 4 berths per cabin (2 lower, 2 upper)
    for (let i = 1; i <= totalSeats; i++) {
      const posInCabin = i % 4;
      const seatType = (posInCabin === 1 || posInCabin === 2) ? SeatType.LOWER : SeatType.UPPER;
      seats.push({ seatNumber: i, type: seatType });
    }
  } else {
    // CC/EC: window, middle, aisle pattern
    for (let i = 1; i <= totalSeats; i++) {
      const posInRow = i % 5;
      let seatType: SeatType;
      switch (posInRow) {
        case 1: case 0: seatType = SeatType.WINDOW; break;
        case 2: case 4: seatType = SeatType.AISLE; break;
        case 3: seatType = SeatType.MIDDLE_SEAT; break;
        default: seatType = SeatType.WINDOW;
      }
      seats.push({ seatNumber: i, type: seatType });
    }
  }

  return seats;
}

async function main() {
  console.log('🚂 Starting RailX seed...\n');

  // Clean existing data
  console.log('🧹 Cleaning existing data...');
  await prisma.auditLog.deleteMany();
  await prisma.loyaltyTransaction.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.seat.deleteMany();
  await prisma.coach.deleteMany();
  await prisma.trainSchedule.deleteMany();
  await prisma.passengerProfile.deleteMany();
  await prisma.train.deleteMany();
  await prisma.station.deleteMany();
  await prisma.user.deleteMany();

  // ── Create Stations ─────────────────────────────────
  console.log('🏗️  Creating 50 stations...');
  const createdStations = await Promise.all(
    stations.map((station) =>
      prisma.station.create({ data: station })
    )
  );

  const stationMap = new Map<string, string>();
  createdStations.forEach((s) => stationMap.set(s.code, s.id));
  console.log(`   ✅ Created ${createdStations.length} stations`);

  // ── Create Admin User ───────────────────────────────
  console.log('👤 Creating admin user...');
  const adminPassword = await bcrypt.hash('admin@railx2024', 12);
  await prisma.user.create({
    data: {
      name: 'RailX Admin',
      email: 'admin@railx.in',
      phone: '+919876543210',
      password: adminPassword,
      role: Role.SUPER_ADMIN,
      loyaltyPoints: 10000,
      tier: LoyaltyTier.PLATINUM,
      aadhaarVerified: true,
    },
  });

  // Create demo user
  const demoPassword = await bcrypt.hash('demo@railx2024', 12);
  await prisma.user.create({
    data: {
      name: 'Aarav Sharma',
      email: 'aarav@railx.in',
      phone: '+919123456789',
      password: demoPassword,
      role: Role.USER,
      loyaltyPoints: 2500,
      tier: LoyaltyTier.GOLD,
      aadhaarVerified: true,
      passengerProfiles: {
        create: [
          {
            name: 'Aarav Sharma',
            age: 28,
            gender: Gender.MALE,
            berthPreference: BerthPreference.LOWER,
            isDefault: true,
          },
          {
            name: 'Priya Sharma',
            age: 26,
            gender: Gender.FEMALE,
            berthPreference: BerthPreference.LOWER,
          },
        ],
      },
    },
  });
  console.log('   ✅ Created admin and demo users');

  // ── Create Trains with Coaches, Seats, and Schedules ──
  console.log('🚄 Creating 20 trains with coaches and schedules...');

  for (const trainData of trains) {
    const totalCoaches = trainData.coaches.reduce((sum, c) => sum + c.count, 0);

    const train = await prisma.train.create({
      data: {
        number: trainData.number,
        name: trainData.name,
        type: trainData.type,
        totalCoaches,
        runsOnDays: trainData.runsOnDays,
      },
    });

    // Create coaches and seats
    let coachIndex = 1;
    for (const coachConfig of trainData.coaches) {
      const prefix = coachConfig.type === CoachType.SL ? 'S'
        : coachConfig.type === CoachType.THIRD_AC ? 'B'
        : coachConfig.type === CoachType.SECOND_AC ? 'A'
        : coachConfig.type === CoachType.FIRST_AC ? 'H'
        : coachConfig.type === CoachType.CC ? 'C'
        : coachConfig.type === CoachType.EC ? 'E'
        : 'D';

      for (let c = 1; c <= coachConfig.count; c++) {
        const coachNumber = `${prefix}${c}`;
        const seats = generateSeats(coachConfig.type, coachConfig.seatsPerCoach);

        await prisma.coach.create({
          data: {
            trainId: train.id,
            coachNumber,
            type: coachConfig.type,
            totalSeats: coachConfig.seatsPerCoach,
            seats: {
              create: seats.map((seat) => ({
                seatNumber: seat.seatNumber,
                type: seat.type,
                isAvailable: true,
              })),
            },
          },
        });
        coachIndex++;
      }
    }

    // Create schedule
    for (const stop of trainData.schedule) {
      const stationId = stationMap.get(stop.stationCode);
      if (!stationId) {
        console.warn(`   ⚠️  Station ${stop.stationCode} not found, skipping stop`);
        continue;
      }
      await prisma.trainSchedule.create({
        data: {
          trainId: train.id,
          stationId,
          arrivalTime: stop.arrival,
          departureTime: stop.departure,
          stopNumber: stop.stopNumber,
          distance: stop.distance,
          dayOffset: stop.dayOffset,
        },
      });
    }

    console.log(`   🚂 ${trainData.number} - ${trainData.name} (${totalCoaches} coaches)`);
  }

  // Print pricing summary
  console.log('\n💰 Pricing Summary (sample: 500km journey):');
  Object.entries(pricePerKm).forEach(([type, rate]) => {
    const fare = calculateFare(500, type as CoachType);
    console.log(`   ${type}: ₹${fare}`);
  });

  // Print final stats
  const trainCount = await prisma.train.count();
  const stationCount = await prisma.station.count();
  const coachCount = await prisma.coach.count();
  const seatCount = await prisma.seat.count();
  const scheduleCount = await prisma.trainSchedule.count();

  console.log('\n📊 Seed Summary:');
  console.log(`   Stations:  ${stationCount}`);
  console.log(`   Trains:    ${trainCount}`);
  console.log(`   Coaches:   ${coachCount}`);
  console.log(`   Seats:     ${seatCount}`);
  console.log(`   Schedules: ${scheduleCount}`);
  console.log('\n✅ Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
