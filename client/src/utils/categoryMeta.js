import {
  Sprout,
  GraduationCap,
  HeartPulse,
  Users,
  HandCoins,
  Home,
  Briefcase,
  Landmark,
} from 'lucide-react';

export const CATEGORY_LIST = [
  'Agriculture',
  'Education',
  'Healthcare',
  'Women & Child',
  'Welfare & Pensions',
  'Housing',
  'Employment & Skill',
  'Business & Entrepreneurship',
  'Financial Inclusion',
  'Other',
];

export const CATEGORY_META = {
  Agriculture: {
    icon: Sprout,
    bg: 'bg-[#EAF7F3]',
    text: 'text-[#12816D]',
    border: 'border-emerald-100',
  },
  Education: {
    icon: GraduationCap,
    bg: 'bg-[#EAF3FA]',
    text: 'text-[#1769AA]',
    border: 'border-blue-100',
  },
  Healthcare: {
    icon: HeartPulse,
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
  },
  'Women & Child': {
    icon: Users,
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
  },
  'Welfare & Pensions': {
    icon: HandCoins,
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
  },
  Housing: {
    icon: Home,
    bg: 'bg-[#EAF7F3]',
    text: 'text-[#12816D]',
    border: 'border-emerald-100',
  },
  'Employment & Skill': {
    icon: Briefcase,
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    border: 'border-indigo-200',
  },
  'Business & Entrepreneurship': {
    icon: Briefcase,
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    border: 'border-indigo-200',
  },
  'Financial Inclusion': {
    icon: Landmark,
    bg: 'bg-cyan-50',
    text: 'text-cyan-700',
    border: 'border-cyan-200',
  },
};

export function getCategoryMeta(category) {
  return (
    CATEGORY_META[category] || {
      icon: Landmark,
      bg: 'bg-slate-100',
      text: 'text-slate-700',
      border: 'border-slate-200',
    }
  );
}

export function getCategoryCounts(schemes) {
  const counts = new Map();
  for (const scheme of schemes) {
    if (scheme.category) {
      counts.set(scheme.category, (counts.get(scheme.category) || 0) + 1);
    }
  }
  return [...counts]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => a.category.localeCompare(b.category));
}
