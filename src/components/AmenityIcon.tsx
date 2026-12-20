import React from 'react';
import {
  Baby,
  Beef,
  Briefcase,
  Car,
  Check,
  Compass,
  Flame,
  Gamepad2,
  Heart,
  Home,
  Leaf,
  Mountain,
  Music,
  PawPrint,
  Sailboat,
  Sparkles,
  Trees,
  Users,
  Utensils,
  Waves,
  Wifi,
} from 'lucide-react';
import type { GroupType } from '../types/resort';

export function AmenityIcon({
  name,
  className = 'w-4 h-4',
}: {
  name: string;
  className?: string;
}) {
  const key = name.toLowerCase();
  if (key.includes('campfire') || key.includes('bonfire') && !key.includes('music')) {
    return <Flame className={className} aria-hidden="true" />;
  }
  if (key.includes('music')) {
    return <Music className={className} aria-hidden="true" />;
  }
  if (key.includes('pool') || key.includes('swim')) {
    return <Waves className={className} aria-hidden="true" />;
  }
  if (key.includes('trek') || key.includes('peak') || key.includes('ridge')) {
    return <Mountain className={className} aria-hidden="true" />;
  }
  if (key.includes('ayurveda')) {
    return <Leaf className={className} aria-hidden="true" />;
  }
  if (key.includes('spa')) {
    return <Sparkles className={className} aria-hidden="true" />;
  }
  if (key.includes('kid') || key.includes('play')) {
    return <Baby className={className} aria-hidden="true" />;
  }
  if (key.includes('boat') || key.includes('canoe') || key.includes('kayak')) {
    return <Sailboat className={className} aria-hidden="true" />;
  }
  if (key.includes('bbq') || key.includes('grill')) {
    return <Beef className={className} aria-hidden="true" />;
  }
  if (key.includes('wifi') || key.includes('internet')) {
    return <Wifi className={className} aria-hidden="true" />;
  }
  if (key.includes('balcony') || key.includes('deck')) {
    return <Home className={className} aria-hidden="true" />;
  }
  if (key.includes('game') || key.includes('indoor')) {
    return <Gamepad2 className={className} aria-hidden="true" />;
  }
  if (key.includes('restaurant') || key.includes('dining') || key.includes('food')) {
    return <Utensils className={className} aria-hidden="true" />;
  }
  if (key.includes('park')) {
    return <Car className={className} aria-hidden="true" />;
  }
  if (key.includes('pet')) {
    return <PawPrint className={className} aria-hidden="true" />;
  }
  if (key.includes('safari') || key.includes('tour') || key.includes('walk')) {
    return <Compass className={className} aria-hidden="true" />;
  }
  return <Check className={className} aria-hidden="true" />;
}

export function GroupIcon({
  groupType,
  className = 'w-4 h-4',
}: {
  groupType: GroupType;
  className?: string;
}) {
  switch (groupType) {
    case 'Family Friendly':
      return <Home className={className} aria-hidden="true" />;
    case 'Bachelors/Friends':
      return <Users className={className} aria-hidden="true" />;
    case 'Couples':
      return <Heart className={className} aria-hidden="true" />;
    case 'Large Corporate Groups':
      return <Briefcase className={className} aria-hidden="true" />;
    default:
      return <Trees className={className} aria-hidden="true" />;
  }
}

export function shortGroupLabel(groupType: GroupType): string {
  switch (groupType) {
    case 'Family Friendly':
      return 'Families';
    case 'Bachelors/Friends':
      return 'Friends';
    case 'Couples':
      return 'Couples';
    case 'Large Corporate Groups':
      return 'Corporate';
    default:
      return groupType;
  }
}
