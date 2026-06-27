"use client";

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  KeyboardEvent,
  ClipboardEvent,
} from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Train,
  Loader2,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import { useVerifyOTP, useSendOTP } from "@/hooks/useAuth";
import { useAuthStore } from "@/store/authStore";
import { useToast } from "@/hooks/use-toast";

const OTP_LENGTH = 6;
const TIMER_SECONDS = 300; // 5 minutes

export default function VerifyOTPPage() {
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [timer, setTimer] = useState(TIMER_SECONDS);
  const [isVerified, setIsVerified] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const verifyMutation = useVerifyOTP();
  const resendMutation = useSendOTP();
  const { user } = useAuthStore();
  const { toast } = useToast();

  // ── Timer countdown ─────────────────────────────────────
  useEffect(() => {
    if (timer <= 0 || isVerified) return;
    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timer, isVerified]);

  const formatTimer = (seconds: number): string => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // ── Handle input change ─────────────────────────────────
  const handleChange = useCallback(
    (index: number, value: string) => {
      if (!/^\d*$/.test(value)) return;

      const newOtp = [...otp];
      newOtp[index] = value.slice(-1);
      setOtp(newOtp);

      // Auto-focus next input
      if (value && index < OTP_LENGTH - 1) {
        inputRefs.current[index + 1]?.focus();
      }
    },
    [otp]
  );

  // ── Handle key down (backspace) ─────────────────────────
  const handleKeyDown = useCallback(
    (index: number, e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Backspace" && !otp[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
        const newOtp = [...otp];
        newOtp[index - 1] = "";
        setOtp(newOtp);
      }
    },
    [otp]
  );

  // ── Handle paste ────────────────────────────────────────
  const handlePaste = useCallback(
    (e: ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault();
      const pastedData = e.clipboardData
        .getData("text")
        .replace(/\D/g, "")
        .slice(0, OTP_LENGTH);

      if (pastedData.length > 0) {
        const newOtp = [...otp];
        for (let i = 0; i < pastedData.length; i++) {
          newOtp[i] = pastedData[i];
        }
        setOtp(newOtp);

        // Focus the next empty input or last
        const nextIndex = Math.min(pastedData.length, OTP_LENGTH - 1);
        inputRefs.current[nextIndex]?.focus();
      }
    },
    [otp]
  );

  // ── Verify OTP ──────────────────────────────────────────
  const handleVerify = () => {
    const otpString = otp.join("");
    if (otpString.length !== OTP_LENGTH) {
      toast({
        title: "Incomplete OTP",
        description: "Please enter all 6 digits",
        variant: "destructive",
      });
      return;
    }

    verifyMutation.mutate(
      {
        phone: user?.phone || "",
        otp: otpString,
        purpose: "VERIFY" as const,
      },
      {
        onSuccess: () => {
          setIsVerified(true);
        },
        onError: (error: Error) => {
          toast({
            title: "Verification failed",
            description: error.message || "Invalid OTP. Please try again.",
            variant: "destructive",
          });
          // Clear and refocus
          setOtp(Array(OTP_LENGTH).fill(""));
          inputRefs.current[0]?.focus();
        },
      }
    );
  };

  // ── Resend OTP ──────────────────────────────────────────
  const handleResend = () => {
    if (timer > 0) return;

    resendMutation.mutate(
      {
        phone: user?.phone || "",
        purpose: "VERIFY" as const,
      },
      {
        onSuccess: () => {
          setTimer(TIMER_SECONDS);
          setOtp(Array(OTP_LENGTH).fill(""));
          inputRefs.current[0]?.focus();
          toast({
            title: "OTP sent",
            description: "A new verification code has been sent to your phone.",
          });
        },
        onError: (error: Error) => {
          toast({
            title: "Failed to resend",
            description: error.message || "Could not resend OTP. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  // Auto-submit when all digits filled
  useEffect(() => {
    const otpString = otp.join("");
    if (otpString.length === OTP_LENGTH && !isVerified) {
      handleVerify();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp]);

  const isPending = verifyMutation.isPending;
  const isOtpComplete = otp.join("").length === OTP_LENGTH;

  return (
    <div className="w-full max-w-md mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-card/95 backdrop-blur-xl border border-border/30 rounded-2xl p-8 sm:p-10 shadow-2xl"
      >
        <AnimatePresence mode="wait">
          {isVerified ? (
            /* ── Success State ────────────────────────── */
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.5, type: "spring" }}
              className="text-center py-6"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                className="mx-auto mb-6 h-20 w-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center shadow-lg shadow-green-500/25"
              >
                <CheckCircle2 className="h-10 w-10 text-white" />
              </motion.div>
              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-2xl font-bold text-foreground mb-2"
              >
                Verified!
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="text-sm text-muted-foreground mb-6"
              >
                Your account has been successfully verified. Redirecting you to
                the dashboard...
              </motion.p>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.7 }}
              >
                <Loader2 className="h-5 w-5 animate-spin mx-auto text-primary" />
              </motion.div>
            </motion.div>
          ) : (
            /* ── OTP Entry State ──────────────────────── */
            <motion.div
              key="otp-entry"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {/* Back link */}
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors mb-6"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to register
              </Link>

              {/* Header */}
              <div className="text-center mb-8">
                <div className="mx-auto mb-4 h-14 w-14 rounded-2xl bg-gradient-to-br from-indigo-500/10 to-violet-500/10 flex items-center justify-center">
                  <ShieldCheck className="h-7 w-7 text-primary" />
                </div>
                <h1 className="text-2xl font-bold text-foreground mb-2">
                  Verify Your Phone
                </h1>
                <p className="text-sm text-muted-foreground">
                  We&apos;ve sent a 6-digit code to{" "}
                  <span className="font-semibold text-foreground">
                    {user?.phone
                      ? `+91 ${user.phone.replace("+91", "").slice(0, 5)} •••••`
                      : "your phone"}
                  </span>
                </p>
              </div>

              {/* OTP Input Boxes */}
              <div className="flex items-center justify-center gap-2 sm:gap-3 mb-6">
                {Array.from({ length: OTP_LENGTH }).map((_, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05, duration: 0.3 }}
                  >
                    <input
                      ref={(el) => {
                        inputRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={otp[index]}
                      onChange={(e) => handleChange(index, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(index, e)}
                      onPaste={handlePaste}
                      onFocus={(e) => e.target.select()}
                      className={`w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-bold rounded-xl border-2 bg-background/50 transition-all duration-200 focus:outline-none ${
                        otp[index]
                          ? "border-primary/50 text-foreground shadow-sm shadow-primary/10"
                          : "border-border/50 text-muted-foreground"
                      } focus:border-primary focus:ring-2 focus:ring-primary/20`}
                      disabled={isPending}
                    />
                  </motion.div>
                ))}
              </div>

              {/* Timer */}
              <div className="text-center mb-6">
                {timer > 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Code expires in{" "}
                    <span className="font-semibold text-foreground font-mono">
                      {formatTimer(timer)}
                    </span>
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Code expired.{" "}
                    <button
                      onClick={handleResend}
                      disabled={resendMutation.isPending}
                      className="text-primary hover:text-primary/80 font-semibold transition-colors inline-flex items-center gap-1"
                    >
                      {resendMutation.isPending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      Resend Code
                    </button>
                  </p>
                )}
              </div>

              {/* Verify Button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleVerify}
                disabled={isPending || !isOtpComplete}
                className="w-full h-11 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-indigo-500/30 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Verify Phone
                  </>
                )}
              </motion.button>

              {/* Resend when timer is still running */}
              {timer > 0 && (
                <p className="mt-4 text-center text-xs text-muted-foreground">
                  Didn&apos;t receive the code?{" "}
                  <button
                    onClick={handleResend}
                    disabled={timer > 0}
                    className="text-muted-foreground/60 cursor-not-allowed"
                  >
                    Resend in {formatTimer(timer)}
                  </button>
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Footer note */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="mt-6 text-center text-xs text-white/40"
      >
        By verifying, you confirm this phone number belongs to you.
      </motion.p>
    </div>
  );
}
