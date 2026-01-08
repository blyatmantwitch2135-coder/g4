import React from 'react';
import { Loader2 } from 'lucide-react';

// Floating Glass Surface
// Responsive update: smaller border radius on mobile
export const GlassCard: React.FC<{ 
  children?: React.ReactNode; 
  className?: string; 
  onClick?: () => void;
  style?: React.CSSProperties;
}> = ({ children, className = "", onClick, style }) => (
  <div 
    onClick={onClick}
    style={style}
    className={`
    glass-liquid rounded-3xl md:rounded-[2.5rem]
    ${className}
  `}>
    {children}
  </div>
);

// Minimalist Input - "Pressed" glass look
export const GlassInput = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
  <div className="relative group w-full">
    <input
      {...props}
      className={`
        glass-inset w-full rounded-2xl px-5 py-4 md:px-6 md:py-5 text-slate-800 
        placeholder-slate-400 font-medium tracking-wide text-base md:text-lg
        focus:outline-none
        ${props.className || ''}
      `}
    />
  </div>
);

export const GlassTextArea = (props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <div className="relative group w-full">
    <textarea
      {...props}
      className={`
        glass-inset w-full rounded-3xl px-5 py-4 md:px-6 md:py-5 text-slate-800 
        placeholder-slate-400 font-medium tracking-wide text-base md:text-lg resize-none
        focus:outline-none
        ${props.className || ''}
      `}
    />
  </div>
);

// Interactive Luminous Button
export const PrimaryButton = ({ children, onClick, disabled, loading, className = "" }: any) => (
  <button
    onClick={onClick}
    disabled={disabled || loading}
    className={`
      glass-btn glass-btn-primary group px-6 py-3 md:px-10 md:py-4 rounded-full 
      text-sm md:text-base tracking-wide
      disabled:opacity-40 disabled:cursor-not-allowed
      flex items-center justify-center gap-3
      active:scale-95 touch-manipulation
      ${className}
    `}
  >
    {loading && <Loader2 className="w-5 h-5 animate-spin text-slate-600" />}
    <span className="relative z-10 flex items-center gap-2">{children}</span>
  </button>
);

// Secondary Glass Button
export const SecondaryButton = ({ children, onClick, disabled, className = "" }: any) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`
      glass-btn glass-btn-secondary px-6 py-3 md:px-8 md:py-4 rounded-full 
      font-medium transition-all duration-500 text-sm md:text-base
      disabled:opacity-30 disabled:cursor-not-allowed
      active:scale-95 touch-manipulation
      ${className}
    `}
  >
    {children}
  </button>
);

// Indicator - Floating Pills
export const StepIndicator = ({ currentStep }: { currentStep: number }) => {
  const steps = ['Setup', 'Rubric', 'Upload', 'Results'];
  return (
    <div className="flex justify-center items-center w-full mb-8 md:mb-16 relative z-10 animate-enter px-4">
      <div className="glass-liquid !rounded-full p-1.5 md:p-2 flex gap-1 md:gap-2 overflow-x-auto max-w-full">
        {steps.map((label, index) => {
          const isActive = index === currentStep;
          const isCompleted = index < currentStep;
          
          return (
            <div 
              key={label} 
              className={`
                px-4 py-2 md:px-6 md:py-2.5 rounded-full text-xs md:text-sm transition-all duration-700 flex items-center gap-2 cursor-default whitespace-nowrap
                ${isActive 
                  ? 'bg-white/70 backdrop-blur-md shadow-sm text-slate-900 font-bold' 
                  : isCompleted 
                    ? 'text-slate-500 bg-slate-400/10' 
                    : 'text-slate-400/50'}
              `}
            >
              {label}
            </div>
          );
        })}
      </div>
    </div>
  );
};