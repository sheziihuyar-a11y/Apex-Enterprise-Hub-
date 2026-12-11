import React from 'react';
import { motion } from 'motion/react';

interface ApexAssistantOrbProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  animated?: boolean;
  darkSurface?: boolean;
  className?: string;
}

const ApexAssistantOrbComponent: React.FC<ApexAssistantOrbProps> = ({
  size = 'sm',
  animated = true,
  darkSurface = false,
  className = '',
}) => {
  const outerBox =
    size === 'lg'
      ? 'w-16 h-16 rounded-2xl'
      : size === 'md'
        ? 'w-9 h-9 rounded-xl'
        : size === 'xs'
          ? 'w-6 h-6 rounded-lg'
          : 'w-8 h-8 rounded-xl';

  const frameRadius = size === 'lg' ? 'rounded-2xl' : size === 'xs' ? 'rounded-lg' : 'rounded-xl';
  const innerRadius =
    size === 'lg' ? 'rounded-[14px]' : size === 'xs' ? 'rounded-[6px]' : 'rounded-[10px]';

  const svgSize = size === 'lg' ? 30 : size === 'md' ? 18 : size === 'xs' ? 13 : 17;

  return (
    <span
      className={`relative inline-flex items-center justify-center overflow-hidden shrink-0 ${outerBox} ${className}`}
      aria-hidden="true"
    >
      {/* Pure Red, White, and Light-Black ambient edge light */}
      <span
        className="absolute -inset-1 blur-md opacity-45 dark:opacity-70 pointer-events-none rounded-2xl"
        style={{
          background:
            'radial-gradient(circle, rgba(229,30,38,0.55) 0%, rgba(42,46,54,0.3) 55%, rgba(255,255,255,0.2) 100%)',
        }}
      />

      {/* Rotating conic light bezel strictly in Crimson Red, Pure White, and Light Black */}
      <span
        className={`absolute -inset-3 pointer-events-none ${
          animated ? 'apex-siri-ring' : ''
        }`}
        style={{
          background:
            'conic-gradient(from 45deg, #E51E26 0deg, #FFFFFF 85deg, #2A2E35 170deg, #E51E26 255deg, #FFFFFF 315deg, #E51E26 360deg)',
        }}
      />

      {/* Inner frosted dark/light surface matching Navbar */}
      <span
        className={`relative z-10 flex items-center justify-center w-[calc(100%-3px)] h-[calc(100%-3px)] ${innerRadius} ${
          darkSurface ? 'bg-[#17191D]' : 'bg-white dark:bg-[#17191D]'
        } shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]`}
      >
        {/* Subtle breathing border glow for large welcome frame */}
        {size === 'lg' && animated && (
          <motion.span
            className={`absolute inset-0 ${frameRadius} border border-[#E51E26]/45 dark:border-white/30 pointer-events-none`}
            animate={{ opacity: [0.35, 0.85, 0.35] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}

        {/* Authentic Apex Enterprise Hub A-Peak Logo Mark */}
        <motion.svg
          width={svgSize}
          height={svgSize}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative z-10 shrink-0"
          animate={
            animated
              ? {
                  scale: [1, 1.04, 1],
                }
              : undefined
          }
          transition={
            animated
              ? {
                  duration: 3.2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
              : undefined
          }
        >
          <path d="M32 6L58 54H44.5L32 30.5L19.5 54H6L32 6Z" fill="#E51E26" />
          <path
            d="M32 35L41.5 54H22.5L32 35Z"
            fill="currentColor"
            className={
              darkSurface ? 'text-white' : 'text-[#17191D] dark:text-white'
            }
          />
        </motion.svg>
      </span>
    </span>
  );
};

export const ApexAssistantOrb = React.memo(ApexAssistantOrbComponent);
