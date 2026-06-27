'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useBookingStore } from '@/store/bookingStore';
import {
  UserPlus,
  Trash2,
  ChevronRight,
  ChevronLeft,
  AlertCircle,
  User,
  Save,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
const uuidv4 = () => crypto.randomUUID();

const passengerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(60),
  age: z.coerce.number().min(1, 'Age must be at least 1').max(120, 'Invalid age'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER'], { required_error: 'Select gender' }),
  berthPreference: z.string().default('NO_PREFERENCE'),
});

type PassengerFormValues = z.infer<typeof passengerSchema>;

const berthOptions = [
  { value: 'NO_PREFERENCE', label: 'No Preference' },
  { value: 'LOWER', label: 'Lower Berth' },
  { value: 'MIDDLE', label: 'Middle Berth' },
  { value: 'UPPER', label: 'Upper Berth' },
  { value: 'SIDE_LOWER', label: 'Side Lower' },
  { value: 'SIDE_UPPER', label: 'Side Upper' },
];

const savedPassengers = [
  { id: 'sp1', name: 'Aarav Sharma', age: 28, gender: 'MALE' as const, berthPreference: 'LOWER' },
  { id: 'sp2', name: 'Priya Sharma', age: 26, gender: 'FEMALE' as const, berthPreference: 'LOWER' },
];

export default function PassengersPage() {
  const router = useRouter();
  const { passengers, addPassenger, removePassenger, selectedTrain, currentStep, setStep } =
    useBookingStore();

  useEffect(() => {
    if (!selectedTrain) {
      router.push('/search');
    }
  }, [selectedTrain, router]);

  const [showForm, setShowForm] = useState(passengers.length === 0);
  const [editingId, setEditingId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<PassengerFormValues>({
    resolver: zodResolver(passengerSchema),
    defaultValues: {
      berthPreference: 'NO_PREFERENCE',
    },
  });

  const age = watch('age');

  const onSubmit = (data: PassengerFormValues) => {
    const passenger = {
      id: editingId || uuidv4(),
      ...data,
    };
    if (editingId) {
      removePassenger(editingId);
    }
    addPassenger(passenger);
    reset();
    setShowForm(false);
    setEditingId(null);
  };

  const handleAddSavedPassenger = (saved: typeof savedPassengers[0]) => {
    if (passengers.length >= 6) return;
    if (passengers.find((p) => p.name === saved.name)) return;
    addPassenger({ ...saved, id: uuidv4() });
  };

  const handleNext = () => {
    if (passengers.length === 0) return;
    setStep(2);
    router.push('/book/seat-selection');
  };

  return (
    <div className="min-h-screen bg-background pt-24 pb-32">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {['Passengers', 'Seat Selection', 'Review', 'Payment'].map((step, i) => (
              <div key={step} className="flex items-center">
                <div
                  className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold transition-all ${
                    i + 1 <= 1
                      ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-500/25'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {i + 1}
                </div>
                <span
                  className={`ml-2 text-sm hidden sm:block ${
                    i + 1 <= 1 ? 'font-semibold text-foreground' : 'text-muted-foreground'
                  }`}
                >
                  {step}
                </span>
                {i < 3 && (
                  <div className={`w-8 sm:w-16 lg:w-24 h-0.5 mx-2 ${i < 1 ? 'bg-indigo-500' : 'bg-muted'}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Train Info Bar */}
        {selectedTrain && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 rounded-xl bg-card border border-border/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
          >
            <div>
              <p className="font-semibold">{selectedTrain.name}</p>
              <p className="text-sm text-muted-foreground">
                {selectedTrain.number} • {selectedTrain.fromStation} → {selectedTrain.toStation}
              </p>
            </div>
            <div className="text-sm text-muted-foreground">
              {selectedTrain.departureTime} → {selectedTrain.arrivalTime} • {selectedTrain.duration}
            </div>
          </motion.div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">Passenger Details</h1>
              <span className="text-sm text-muted-foreground">{passengers.length}/6 passengers</span>
            </div>

            {/* Added Passengers */}
            <AnimatePresence mode="popLayout">
              {passengers.map((passenger, i) => (
                <motion.div
                  key={passenger.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: i * 0.1 }}
                  className="p-4 rounded-xl bg-card border border-border/50 hover:border-primary/20 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white text-sm font-bold">
                        {passenger.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium">{passenger.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {passenger.age} yrs • {passenger.gender} • {passenger.berthPreference.replace('_', ' ')}
                          {passenger.age > 60 && (
                            <span className="ml-2 text-xs text-amber-500">👴 Senior Citizen</span>
                          )}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => removePassenger(passenger.id)}
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Add Passenger Form */}
            <AnimatePresence>
              {showForm && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="p-6 rounded-xl bg-card border border-primary/20 space-y-4"
                  >
                    <h3 className="font-semibold flex items-center gap-2">
                      <User className="h-4 w-4 text-primary" />
                      {editingId ? 'Edit Passenger' : 'Add Passenger'}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-1.5">Full Name</label>
                        <input
                          {...register('name')}
                          placeholder="Enter passenger name"
                          className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                        />
                        {errors.name && (
                          <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.name.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium mb-1.5">Age</label>
                        <input
                          {...register('age')}
                          type="number"
                          placeholder="Age"
                          className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                        />
                        {errors.age && (
                          <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.age.message}
                          </p>
                        )}
                        {age > 60 && (
                          <p className="text-xs text-amber-500 mt-1">
                            👴 Senior citizen — lower berth recommended
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium mb-1.5">Gender</label>
                        <select
                          {...register('gender')}
                          className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all appearance-none cursor-pointer"
                        >
                          <option value="">Select Gender</option>
                          <option value="MALE">Male</option>
                          <option value="FEMALE">Female</option>
                          <option value="OTHER">Other</option>
                        </select>
                        {errors.gender && (
                          <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.gender.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium mb-1.5">Berth Preference</label>
                        <select
                          {...register('berthPreference')}
                          className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all appearance-none cursor-pointer"
                        >
                          {berthOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex gap-3 pt-2">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        type="submit"
                        className="px-6 py-2.5 bg-gradient-to-r from-indigo-500 to-violet-500 text-white font-medium rounded-xl text-sm shadow-lg shadow-indigo-500/20 flex items-center gap-2"
                      >
                        <Save className="h-4 w-4" />
                        {editingId ? 'Update' : 'Add Passenger'}
                      </motion.button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowForm(false);
                          setEditingId(null);
                          reset();
                        }}
                        className="px-6 py-2.5 bg-muted text-muted-foreground font-medium rounded-xl text-sm hover:bg-muted/80 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Add Passenger Button */}
            {!showForm && passengers.length < 6 && (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowForm(true)}
                className="w-full p-4 rounded-xl border-2 border-dashed border-border/50 hover:border-primary/30 flex items-center justify-center gap-2 text-muted-foreground hover:text-primary transition-all"
              >
                <UserPlus className="h-5 w-5" />
                Add Passenger
              </motion.button>
            )}
          </div>

          {/* Sidebar - Saved Passengers */}
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-card border border-border/50">
              <h3 className="font-semibold mb-3 text-sm">Saved Passengers</h3>
              <div className="space-y-2">
                {savedPassengers.map((sp) => {
                  const isAdded = passengers.some((p) => p.name === sp.name);
                  return (
                    <button
                      key={sp.id}
                      onClick={() => !isAdded && handleAddSavedPassenger(sp)}
                      disabled={isAdded || passengers.length >= 6}
                      className={`w-full p-3 rounded-lg text-left text-sm transition-all ${
                        isAdded
                          ? 'bg-primary/10 border border-primary/20 opacity-60'
                          : 'bg-muted/50 hover:bg-muted border border-transparent'
                      }`}
                    >
                      <p className="font-medium">{sp.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {sp.age} yrs • {sp.gender}
                        {isAdded && ' ✓ Added'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Navigation Buttons */}
            <div className="space-y-3">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleNext}
                disabled={passengers.length === 0}
                className="w-full py-3 bg-gradient-to-r from-indigo-500 to-violet-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                Continue to Seat Selection
                <ChevronRight className="h-5 w-5" />
              </motion.button>
              <button
                onClick={() => router.back()}
                className="w-full py-3 bg-muted text-muted-foreground font-medium rounded-xl flex items-center justify-center gap-2 hover:bg-muted/80 transition-colors"
              >
                <ChevronLeft className="h-5 w-5" />
                Back to Search
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
