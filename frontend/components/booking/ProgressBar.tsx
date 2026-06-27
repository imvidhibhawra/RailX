'use client';

import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProgressBarProps {
  currentStep: number;
}

const steps = [
  { number: 1, label: 'Passengers' },
  { number: 2, label: 'Seats' },
  { number: 3, label: 'Review' },
  { number: 4, label: 'Payment' },
] as const;

export function ProgressBar({ currentStep }: ProgressBarProps) {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between relative">
        {/* Connecting line (background) */}
        <div className="absolute top-5 left-0 right-0 h-0.5 bg-border mx-8 sm:mx-12" />

        {/* Animated progress line */}
        <motion.div
          className="absolute top-5 left-0 h-0.5 bg-gradient-to-r from-indigo-600 to-violet-600 mx-8 sm:mx-12"
          initial={{ width: '0%' }}
          animate={{
            width: `${((Math.min(currentStep, steps.length) - 1) / (steps.length - 1)) * 100}%`,
          }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        />

        {steps.map((step) => {
          const isCompleted = currentStep > step.number;
          const isCurrent = currentStep === step.number;
          const isFuture = currentStep < step.number;

          return (
            <div
              key={step.number}
              className="relative flex flex-col items-center z-10"
            >
              {/* Step circle */}
              <motion.div
                initial={false}
                animate={{
                  scale: isCurrent ? 1.1 : 1,
                  backgroundColor: isCompleted
                    ? 'rgb(34, 197, 94)'
                    : isCurrent
                    ? 'rgb(79, 70, 229)'
                    : 'transparent',
                }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className={cn(
                  'flex items-center justify-center h-10 w-10 rounded-full border-2 transition-colors duration-300',
                  isCompleted && 'border-green-500 bg-green-500',
                  isCurrent &&
                    'border-indigo-600 bg-indigo-600 shadow-lg shadow-indigo-500/30',
                  isFuture && 'border-border bg-background'
                )}
              >
                {isCompleted ? (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                  >
                    <Check className="h-5 w-5 text-white" />
                  </motion.div>
                ) : (
                  <span
                    className={cn(
                      'text-sm font-bold',
                      isCurrent ? 'text-white' : 'text-muted-foreground'
                    )}
                  >
                    {step.number}
                  </span>
                )}
              </motion.div>

              {/* Step label - hidden on mobile, visible on sm+ */}
              <span
                className={cn(
                  'mt-2 text-xs font-medium hidden sm:block transition-colors duration-300',
                  isCompleted && 'text-green-600 dark:text-green-400',
                  isCurrent && 'text-indigo-600 dark:text-indigo-400',
                  isFuture && 'text-muted-foreground'
                )}
              >
                {step.label}
              </span>

              {/* Mobile: show number label below */}
              <span
                className={cn(
                  'mt-2 text-[10px] font-medium sm:hidden transition-colors duration-300',
                  isCompleted && 'text-green-600 dark:text-green-400',
                  isCurrent && 'text-indigo-600 dark:text-indigo-400',
                  isFuture && 'text-muted-foreground'
                )}
              >
                {step.number}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
