import { useState } from 'react';

interface AvatarProps {
  name: string;
  src?: string;
  sizeClass?: string;
}

const TONES = [
  'bg-orange-100 text-orange-800',
  'bg-emerald-100 text-emerald-800',
  'bg-sky-100 text-sky-800',
  'bg-amber-100 text-amber-800',
  'bg-slate-200 text-slate-800',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'W';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({ name, src, sizeClass = 'w-12 h-12 text-sm' }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const toneIdx =
    name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % TONES.length;

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-2xl object-cover shrink-0 border border-slate-200 bg-slate-100`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${sizeClass} ${TONES[toneIdx]} rounded-2xl font-bold flex items-center justify-center shrink-0 border border-black/5`}
    >
      {getInitials(name)}
    </div>
  );
}
