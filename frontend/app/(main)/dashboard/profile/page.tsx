'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/authStore';
import {
  User,
  Mail,
  Phone,
  Lock,
  Shield,
  Bell,
  Trash2,
  Plus,
  Edit,
  Save,
  X,
  AlertCircle,
  Check,
  LogOut,
  ChevronRight,
  UserCog,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

const profileSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian phone number'),
});

type ProfileForm = z.infer<typeof profileSchema>;

const passwordSchema = z.object({
  currentPassword: z.string().min(8, 'Password must be at least 8 characters'),
  newPassword: z.string().min(8).regex(/[A-Z]/, 'Need uppercase').regex(/[0-9]/, 'Need digit').regex(/[!@#$%^&*]/, 'Need special char'),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, { message: 'Passwords must match', path: ['confirmPassword'] });

type PasswordForm = z.infer<typeof passwordSchema>;

const mockPassengers = [
  { id: '1', name: 'Aarav Sharma', age: 28, gender: 'MALE', berthPreference: 'LOWER', isDefault: true },
  { id: '2', name: 'Priya Sharma', age: 26, gender: 'FEMALE', berthPreference: 'LOWER', isDefault: false },
  { id: '3', name: 'Raj Sharma', age: 55, gender: 'MALE', berthPreference: 'LOWER', isDefault: false },
];

export default function ProfilePage() {
  const { user } = useAuthStore();
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [twoFAEnabled, setTwoFAEnabled] = useState(user?.twoFactorEnabled || false);
  const [notifications, setNotifications] = useState({ sms: true, email: true, whatsapp: false });
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [passengers, setPassengers] = useState(mockPassengers);

  const { register: regProfile, handleSubmit: submitProfile, formState: { errors: profileErrors } } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name || 'Aarav Sharma', email: user?.email || 'aarav@railx.in', phone: '9123456789' },
  });

  const { register: regPassword, handleSubmit: submitPassword, formState: { errors: passwordErrors }, reset: resetPassword } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  });

  const onProfileSubmit = (data: ProfileForm) => {
    console.log('Profile updated:', data);
    setIsEditingProfile(false);
  };

  const onPasswordSubmit = (data: PasswordForm) => {
    console.log('Password changed:', data);
    setIsChangingPassword(false);
    resetPassword();
  };

  const handleDeletePassenger = (id: string) => {
    setPassengers(passengers.filter((p) => p.id !== id));
  };

  return (
    <div className="min-h-screen bg-background pt-24 pb-32">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <UserCog className="h-6 w-6 text-primary" /> Profile Settings
          </h1>
        </motion.div>

        <div className="space-y-6">
          {/* Personal Information */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="p-6 rounded-xl bg-card border border-border/50">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-semibold text-lg flex items-center gap-2">
                <User className="h-5 w-5 text-primary" /> Personal Information
              </h2>
              <button onClick={() => setIsEditingProfile(!isEditingProfile)}
                className="text-sm text-primary hover:underline flex items-center gap-1">
                {isEditingProfile ? <><X className="h-3 w-3" /> Cancel</> : <><Edit className="h-3 w-3" /> Edit</>}
              </button>
            </div>

            {isEditingProfile ? (
              <form onSubmit={submitProfile(onProfileSubmit)} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Full Name</label>
                  <input {...regProfile('name')} className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
                  {profileErrors.name && <p className="text-xs text-red-500 mt-1">{profileErrors.name.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Email</label>
                  <input {...regProfile('email')} className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
                  {profileErrors.email && <p className="text-xs text-red-500 mt-1">{profileErrors.email.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Phone (+91)</label>
                  <input {...regProfile('phone')} className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
                  {profileErrors.phone && <p className="text-xs text-red-500 mt-1">{profileErrors.phone.message}</p>}
                </div>
                <button type="submit" className="px-6 py-2.5 bg-gradient-to-r from-indigo-500 to-violet-500 text-white font-medium rounded-xl text-sm flex items-center gap-2">
                  <Save className="h-4 w-4" /> Save Changes
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                {[
                  { icon: User, label: 'Name', value: user?.name || 'Aarav Sharma' },
                  { icon: Mail, label: 'Email', value: user?.email || 'aarav@railx.in' },
                  { icon: Phone, label: 'Phone', value: '+91 91234 56789' },
                ].map((field) => (
                  <div key={field.label} className="flex items-center gap-3">
                    <field.icon className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">{field.label}</p>
                      <p className="text-sm font-medium">{field.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          {/* Saved Passengers */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="p-6 rounded-xl bg-card border border-border/50">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg">Saved Passengers</h2>
              <button className="text-sm px-3 py-1.5 bg-primary/10 text-primary rounded-lg flex items-center gap-1">
                <Plus className="h-3 w-3" /> Add
              </button>
            </div>
            <div className="space-y-3">
              {passengers.map((p) => (
                <div key={p.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white text-xs font-bold">
                      {p.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-medium">
                        {p.name} {p.isDefault && <span className="text-xs text-primary ml-1">Default</span>}
                      </p>
                      <p className="text-xs text-muted-foreground">{p.age} yrs • {p.gender} • {p.berthPreference}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button className="p-1.5 rounded-lg hover:bg-primary/10 text-muted-foreground hover:text-primary"><Edit className="h-3.5 w-3.5" /></button>
                    <button onClick={() => handleDeletePassenger(p.id)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Security */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="p-6 rounded-xl bg-card border border-border/50">
            <h2 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" /> Security
            </h2>

            {/* Change Password */}
            <div className="mb-4 pb-4 border-b border-border/30">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Password</p>
                  <p className="text-xs text-muted-foreground">Last changed 30 days ago</p>
                </div>
                <button onClick={() => setIsChangingPassword(!isChangingPassword)}
                  className="text-sm text-primary hover:underline">{isChangingPassword ? 'Cancel' : 'Change'}</button>
              </div>
              <AnimatePresence>
                {isChangingPassword && (
                  <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    onSubmit={submitPassword(onPasswordSubmit)} className="mt-4 space-y-3">
                    <input {...regPassword('currentPassword')} type="password" placeholder="Current Password"
                      className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
                    <input {...regPassword('newPassword')} type="password" placeholder="New Password"
                      className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
                    {passwordErrors.newPassword && <p className="text-xs text-red-500">{passwordErrors.newPassword.message}</p>}
                    <input {...regPassword('confirmPassword')} type="password" placeholder="Confirm New Password"
                      className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
                    {passwordErrors.confirmPassword && <p className="text-xs text-red-500">{passwordErrors.confirmPassword.message}</p>}
                    <button type="submit" className="px-6 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-xl">Update Password</button>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {/* 2FA */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Two-Factor Authentication</p>
                <p className="text-xs text-muted-foreground">Add extra security to your account</p>
              </div>
              <button onClick={() => setTwoFAEnabled(!twoFAEnabled)}
                className={`relative w-12 h-6 rounded-full transition-colors ${twoFAEnabled ? 'bg-emerald-500' : 'bg-muted'}`}>
                <motion.div animate={{ x: twoFAEnabled ? 24 : 2 }} className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm" />
              </button>
            </div>
          </motion.div>

          {/* Notification Preferences */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            className="p-6 rounded-xl bg-card border border-border/50">
            <h2 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" /> Notification Preferences
            </h2>
            {[
              { key: 'sms' as const, label: 'SMS Notifications', desc: 'Booking confirmations, PNR alerts' },
              { key: 'email' as const, label: 'Email Notifications', desc: 'Booking details, offers, updates' },
              { key: 'whatsapp' as const, label: 'WhatsApp Notifications', desc: 'Real-time updates on WhatsApp' },
            ].map((pref) => (
              <div key={pref.key} className="flex items-center justify-between py-3 border-b border-border/20 last:border-0">
                <div>
                  <p className="text-sm font-medium">{pref.label}</p>
                  <p className="text-xs text-muted-foreground">{pref.desc}</p>
                </div>
                <button onClick={() => setNotifications({ ...notifications, [pref.key]: !notifications[pref.key] })}
                  className={`relative w-12 h-6 rounded-full transition-colors ${notifications[pref.key] ? 'bg-primary' : 'bg-muted'}`}>
                  <motion.div animate={{ x: notifications[pref.key] ? 24 : 2 }} className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm" />
                </button>
              </div>
            ))}
          </motion.div>

          {/* Danger Zone */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
            className="p-6 rounded-xl border border-red-500/20 bg-red-500/5">
            <h2 className="font-semibold text-lg mb-2 text-red-600 dark:text-red-400">Danger Zone</h2>
            <p className="text-sm text-muted-foreground mb-4">Once deleted, your account and all data will be permanently lost.</p>
            <button onClick={() => setShowDeleteConfirm(true)}
              className="px-6 py-2.5 bg-red-500 text-white font-medium rounded-xl text-sm flex items-center gap-2 hover:bg-red-600 transition-colors">
              <Trash2 className="h-4 w-4" /> Delete Account
            </button>
          </motion.div>
        </div>

        {/* Delete Confirmation Modal */}
        <AnimatePresence>
          {showDeleteConfirm && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={() => setShowDeleteConfirm(false)}>
              <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
                className="bg-card rounded-2xl p-6 max-w-md w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
                <h3 className="text-lg font-bold mb-2">Delete Account?</h3>
                <p className="text-sm text-muted-foreground mb-6">This action cannot be undone. All your bookings, passenger profiles, and loyalty points will be permanently deleted.</p>
                <div className="flex gap-3">
                  <button onClick={() => setShowDeleteConfirm(false)} className="flex-1 py-2.5 bg-muted font-medium rounded-xl text-sm">Cancel</button>
                  <button className="flex-1 py-2.5 bg-red-500 text-white font-medium rounded-xl text-sm">Delete Permanently</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
