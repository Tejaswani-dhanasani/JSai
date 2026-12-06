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
  'Financial Inclusion',
];

export const CATEGORY_META = {
  Agriculture: {
    icon: Sprout,
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
  },
  Education: {
    icon: GraduationCap,
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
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
    bg: 'bg-teal-50',
    text: 'text-teal-700',
    border: 'border-teal-200',
  },
  'Employment & Skill': {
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
