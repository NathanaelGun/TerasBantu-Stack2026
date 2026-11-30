import React from 'react';

interface BrandMarkProps {
  size?: number;
  variant?: 'emerald' | 'white' | 'badge';
}

/**
 * TerasBantu house-and-neighbors emblem matching the 1A-1C visual identity:
 * A clean welcoming house silhouette sheltering 3 neighbor figures.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 28,
  variant = 'badge',
}) => {
  if (variant === 'badge') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="48" height="48" rx="13" fill="#E6F4EE" />
        <path
          d="M24 9L8.5 21.5H13.5V37.5H34.5V21.5H39.5L24 9Z"
          fill="#116D43"
        />
        {/* Center person */}
        <circle cx="24" cy="21.5" r="3" fill="#E6F4EE" />
        <path
          d="M19.5 34.5V29.5C19.5 27.3 21.5 25.6 24 25.6C26.5 25.6 28.5 27.3 28.5 29.5V34.5H19.5Z"
          fill="#E6F4EE"
        />
        {/* Left person */}
        <circle cx="17.2" cy="24.2" r="2.2" fill="#E6F4EE" />
        <path
          d="M14.3 34.5V30.3C14.3 28.7 15.6 27.5 17.2 27.5C18.1 27.5 18.8 27.9 19.3 28.5V34.5H14.3Z"
          fill="#E6F4EE"
        />
        {/* Right person */}
        <circle cx="30.8" cy="24.2" r="2.2" fill="#E6F4EE" />
        <path
          d="M28.7 34.5V28.5C29.2 27.9 29.9 27.5 30.8 27.5C32.4 27.5 33.7 28.7 33.7 30.3V34.5H28.7Z"
          fill="#E6F4EE"
        />
      </svg>
    );
  }

  const houseFill = variant === 'white' ? '#FFFFFF' : '#116D43';
  const peopleFill = variant === 'white' ? '#137A4B' : '#FFFFFF';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Clean house outline with bold roof */}
      <path
        d="M40 4L5 31.5C3.5 32.7 4.4 35 6.3 35H13V62C13 65.3 15.7 68 19 68H61C64.3 68 67 65.3 67 62V35H73.7C75.6 35 76.5 32.7 75 31.5L40 4Z"
        fill={houseFill}
      />
      {/* Center person (taller) */}
      <circle cx="40" cy="31" r="6.2" fill={peopleFill} />
      <path
        d="M29.8 62V49.2C29.8 43.8 34.4 39.5 40 39.5C45.6 39.5 50.2 43.8 50.2 49.2V62H29.8Z"
        fill={peopleFill}
      />
      {/* Left person */}
      <circle cx="24.5" cy="37" r="4.8" fill={peopleFill} />
      <path
        d="M17.5 62V52C17.5 47.9 20.6 44.8 24.7 44.8C26.5 44.8 28.1 45.4 29.3 46.5C28.2 47.9 27.6 49.6 27.6 51.5V62H17.5Z"
        fill={peopleFill}
      />
      {/* Right person */}
      <circle cx="55.5" cy="37" r="4.8" fill={peopleFill} />
      <path
        d="M52.4 62V51.5C52.4 49.6 51.8 47.9 50.7 46.5C51.9 45.4 53.5 44.8 55.3 44.8C59.4 44.8 62.5 47.9 62.5 52V62H52.4Z"
        fill={peopleFill}
      />
    </svg>
  );
};
