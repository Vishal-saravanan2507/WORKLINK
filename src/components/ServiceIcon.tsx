import {
  AirVent,
  ChefHat,
  Hammer,
  Home,
  PaintRoller,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import type { ServiceCategory } from '../types';

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  'Plumber',
  'Carpenter',
  'Electrician',
  'House Maid',
  'Painter',
  'AC Repair',
  'Cook',
  'Other',
];

const CATEGORY_META: Record<
  ServiceCategory,
  { icon: typeof Wrench; bg: string; fg: string }
> = {
  Plumber: { icon: Wrench, bg: 'bg-sky-50', fg: 'text-sky-700' },
  Carpenter: { icon: Hammer, bg: 'bg-amber-50', fg: 'text-amber-700' },
  Electrician: { icon: Zap, bg: 'bg-orange-50', fg: 'text-orange-700' },
  'House Maid': { icon: Home, bg: 'bg-emerald-50', fg: 'text-emerald-700' },
  Painter: { icon: PaintRoller, bg: 'bg-rose-50', fg: 'text-rose-700' },
  'AC Repair': { icon: AirVent, bg: 'bg-cyan-50', fg: 'text-cyan-700' },
  Cook: { icon: ChefHat, bg: 'bg-lime-50', fg: 'text-lime-700' },
  Other: { icon: Sparkles, bg: 'bg-slate-100', fg: 'text-slate-700' },
};

export function ServiceCategoryIcon({
  category,
  size = 'md',
}: {
  category: ServiceCategory;
  size?: 'sm' | 'md' | 'lg';
}) {
  const meta = CATEGORY_META[category] ?? CATEGORY_META.Other;
  const Icon = meta.icon;
  const dims =
    size === 'sm'
      ? 'w-9 h-9 rounded-xl'
      : size === 'lg'
        ? 'w-14 h-14 rounded-2xl'
        : 'w-11 h-11 rounded-xl';
  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5';

  return (
    <div className={`${dims} ${meta.bg} ${meta.fg} flex items-center justify-center shrink-0`}>
      <Icon className={iconSize} strokeWidth={2} aria-hidden="true" />
    </div>
  );
}
