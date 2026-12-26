import * as LucideIcons from 'lucide-react';

export function Icon({ name, size = 18, strokeWidth = 2, className = '' }) {
  const LucideIcon = LucideIcons[name];
  if (!LucideIcon) return null;
  return <LucideIcon size={size} strokeWidth={strokeWidth} className={className} />;
}
