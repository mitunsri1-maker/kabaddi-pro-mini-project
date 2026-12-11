import React from 'react';

interface TeamCrestProps {
  shortCode: string;
  primaryColor: string;
  secondaryColor?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_CLASSES: Record<NonNullable<TeamCrestProps['size']>, string> = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-2xl',
};

export const TeamCrest: React.FC<TeamCrestProps> = ({
  shortCode,
  primaryColor,
  secondaryColor = '#F5A623',
  size = 'md',
}) => {
  return (
    <div
      className={`relative shrink-0 inline-flex items-center justify-center rounded-xl font-scoreboard font-extrabold tracking-wider text-white select-none overflow-hidden border border-white/15 ${SIZE_CLASSES[size]}`}
      style={{
        background: `linear-gradient(145deg, ${primaryColor} 0%, #101720 115%)`,
      }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 40 40"
        className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
        fill="none"
      >
        <path
          d="M20 3L35 9.5V20.5C35 29.2 28.5 35.4 20 38C11.5 35.4 5 29.2 5 20.5V9.5L20 3Z"
          stroke={secondaryColor}
          strokeWidth="2"
        />
      </svg>
      <span className="relative z-10 drop-shadow-sm">{shortCode.slice(0, 3)}</span>
    </div>
  );
};
