import {
  Bookmark,
  BookOpen,
  Compass,
  Feather,
  Heart,
  Sparkles,
  Target,
  Users,
  Wallet,
} from 'lucide-react';

const ICON_MAP = {
  Compass,
  Target,
  BookOpen,
  Wallet,
  Feather,
  Sparkles,
  Heart,
  Users,
  Bookmark,
};

export function ModuleIcon({ name, size = 18, className = '' }) {
  const IconComponent = ICON_MAP[name] || Compass;
  return <IconComponent size={size} strokeWidth={1.75} className={className} />;
}
