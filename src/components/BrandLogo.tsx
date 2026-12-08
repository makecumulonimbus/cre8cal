'use client';

import React, { useId } from 'react';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Custom Cre8Cal App Icon:
 * Stylized Figure-8 + Chibi Avo silhouette + mint leaf sprout + AI sparkle
 * Uses React useId() so multiple instances (e.g. hidden desktop sidebar + visible mobile header)
 * never collide on SVG gradient IDs.
 */
export function BrandMark({ size = 36, className = '' }: BrandMarkProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `cre8bg-${uid}`;
  const pitId = `cre8pit-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 drop-shadow-sm ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4B7BF5" />
          <stop offset="58%" stopColor="#38B2AC" />
          <stop offset="100%" stopColor="#22C58B" />
        </linearGradient>
        <linearGradient id={pitId} x1="26" y1="36" x2="38" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#${bgId})`} />
      <rect x="2" y="2" width="60" height="60" rx="16" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="2" />
      <path d="M32 13 C32 8.5 37.5 6.5 41 9.5 C39.5 13.5 35.5 15 32 13 Z" fill="#D7F5E5" />
      <circle cx="32" cy="23.5" r="8.5" stroke="#FFFFFF" strokeWidth="4.5" />
      <circle cx="32" cy="42.5" r="11.5" stroke="#FFFFFF" strokeWidth="4.5" />
      <circle cx="32" cy="42.5" r="5" fill={`url(#${pitId})`} />
      <path
        d="M50 11 L51.3 14.7 L55 16 L51.3 17.3 L50 21 L48.7 17.3 L45 16 L48.7 14.7 L50 11 Z"
        fill="#FFF7CC"
      />
    </svg>
  );
}

interface BrandLogoProps {
  className?: string;
}

/**
 * Cre8Cal Wordmark — Full-Word Smooth Gradient matching BrandMark
 */
export default function BrandLogo({ className = '' }: BrandLogoProps) {
  return (
    <span
      className={`font-extrabold tracking-tight bg-gradient-to-r from-[#4B7BF5] via-[#38B2AC] to-[#22C58B] bg-clip-text text-transparent ${className}`}
    >
      Cre8Cal
    </span>
  );
}
