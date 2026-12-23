import React from 'react';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  whiteText?: boolean;
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = '',
  size = 'md',
  whiteText = false,
  compact = false,
}) => {
  const sealSize =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';

  const titleSize =
    size === 'sm'
      ? 'text-xl'
      : size === 'lg'
      ? 'text-3xl'
      : 'text-2xl';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      {/* Warm Hot-Red Artisanal Seal */}
      <div
        className={`${sealSize} rounded-[10px] bg-gradient-to-br from-[#C84B24] to-[#6E1A14] text-[#FFF8EE] shrink-0 flex items-center justify-center shadow-[0_4px_12px_rgba(110,26,20,0.3)] border border-[#F5B041]/55`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 36 36" className="w-[74%] h-[74%]" fill="none">
          <rect
            x="2.5"
            y="2.5"
            width="31"
            height="31"
            rx="5"
            stroke="#FFF8EE"
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
          <path
            d="M11 12.5H25M18 12.5V25M12 18.5C12 18.5 15 19.5 18 19.5C21 19.5 24 18.5 24 18.5"
            stroke="#FFF8EE"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="8.5" r="1.4" fill="#F5B041" />
        </svg>
      </div>

      {!compact && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-editorial font-bold tracking-[0.04em] leading-none whitespace-nowrap shrink-0 ${titleSize} ${
              whiteText ? 'text-[#FFF8EE]' : 'text-[#6E1A14]'
            }`}
          >
            TỚI CHƯA
          </span>
          <span
            className={`text-[9.5px] uppercase tracking-[0.18em] font-semibold mt-0.5 ${
              whiteText ? 'text-[#F5B041]' : 'text-[#695951]'
            }`}
          >
            Trưa tới, ăn chưa?
          </span>
        </div>
      )}
    </div>
  );
};
