'use client';

import React from 'react';

export interface PresetAvatarOption {
  id: string;
  label: string;
  image?: string;
  emoji?: string;
  bgClass: string;
}

export const PRESET_AVATARS: PresetAvatarOption[] = [
  {
    id: 'preset:avo',
    label: 'Chibi Avo',
    image: '/images/chibi-avo.jpg',
    bgClass: 'bg-[#EFFBF5]',
  },
  {
    id: 'preset:runner',
    label: 'สายวิ่ง',
    emoji: '🏃',
    bgClass: 'bg-gradient-to-br from-[#DCEAFF] to-[#EEF4FF]',
  },
  {
    id: 'preset:gym',
    label: 'สายเวท',
    emoji: '💪',
    bgClass: 'bg-gradient-to-br from-[#FFECC9] to-[#FFF8EA]',
  },
  {
    id: 'preset:salad',
    label: 'สายคลีน',
    emoji: '🥗',
    bgClass: 'bg-gradient-to-br from-[#D4F5E4] to-[#EFFBF5]',
  },
  {
    id: 'preset:yoga',
    label: 'สายโยคะ',
    emoji: '🧘',
    bgClass: 'bg-gradient-to-br from-[#E7DCFF] to-[#F5F1FF]',
  },
  {
    id: 'preset:cat',
    label: 'น้องเหมียว',
    emoji: '🐱',
    bgClass: 'bg-gradient-to-br from-[#FFE4D6] to-[#FFF4EE]',
  },
  {
    id: 'preset:bear',
    label: 'น้องหมี',
    emoji: '🐻',
    bgClass: 'bg-gradient-to-br from-[#F5E6D3] to-[#FCF6EE]',
  },
  {
    id: 'preset:sparkle',
    label: 'สายชิลล์',
    emoji: '🌟',
    bgClass: 'bg-gradient-to-br from-[#FFE0EA] to-[#FFF3F7]',
  },
];

interface UserAvatarProps {
  photoURL?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, { box: string; emoji: string; text: string }> = {
  xs: { box: 'w-8 h-8 rounded-xl', emoji: 'text-base', text: 'text-xs' },
  sm: { box: 'w-10 h-10 rounded-2xl', emoji: 'text-xl', text: 'text-sm' },
  md: { box: 'w-12 h-12 rounded-2xl', emoji: 'text-2xl', text: 'text-base' },
  lg: { box: 'w-16 h-16 rounded-[22px]', emoji: 'text-3xl', text: 'text-xl' },
  xl: { box: 'w-20 h-20 rounded-[26px]', emoji: 'text-4xl', text: 'text-2xl' },
};

export default function UserAvatar({ photoURL, name = 'U', size = 'md', className = '' }: UserAvatarProps) {
  const s = SIZE_CLASSES[size];

  if (photoURL?.startsWith('preset:')) {
    const preset = PRESET_AVATARS.find((p) => p.id === photoURL);
    if (preset?.image) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={preset.image}
          alt={name}
          className={`${s.box} object-cover border-2 border-white shadow-xs shrink-0 ${className}`}
        />
      );
    }
    if (preset?.emoji) {
      return (
        <div
          className={`${s.box} ${preset.bgClass} border-2 border-white shadow-xs flex items-center justify-center shrink-0 select-none ${className}`}
          aria-label={preset.label}
        >
          <span className={s.emoji}>{preset.emoji}</span>
        </div>
      );
    }
  }

  if (photoURL && (photoURL.startsWith('http') || photoURL.startsWith('data:image/') || photoURL.startsWith('/'))) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoURL}
        alt={name}
        className={`${s.box} object-cover border-2 border-white shadow-xs shrink-0 ${className}`}
      />
    );
  }

  const initial = (name.trim()[0] || 'U').toUpperCase();
  return (
    <div
      className={`${s.box} bg-gradient-to-br from-[#4B7BF5] to-[#38B2AC] text-white font-bold border-2 border-white shadow-xs flex items-center justify-center shrink-0 select-none ${s.text} ${className}`}
    >
      {initial}
    </div>
  );
}
