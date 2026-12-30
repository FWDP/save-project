import { useMemo } from 'react';

import { useAppColorScheme } from '@/hooks/use-app-color-scheme';

const dark = {
  background: '#0B1F3A',
  surface: '#13305A',
  surfaceRaised: '#1A3760',
  input: '#0B1F3A',
  border: '#24426D',
  borderStrong: '#33507E',
  text: '#FFFFFF',
  textSecondary: '#C8D2E2',
  textMuted: '#9FB0C8',
  placeholder: '#7E90AC',
  accent: '#F2B531',
  accentText: '#0B1F3A',
  accentSoft: '#3A3115',
  link: '#F2B531',
  blue: '#4FA3F7',
  danger: '#F06C9B',
  dangerStrong: '#FF4F6D',
  success: '#34D399',
  warning: '#F2A33A',
  warningText: '#F2A33A',
  tabBar: '#0B1F3A',
  scrim: 'rgba(4, 12, 26, 0.76)',
  expense: '#F06C9B',
  income: '#34D399',
  infoSurface: '#16345F',
  infoBorder: '#2E5C9E',
  successSurface: '#0F2E2A',
  successBorder: '#1F6B52',
  dangerSurface: '#33182A',
  dangerBorder: '#7A2F4A',
  warningSurface: '#332A12',
  warningBorder: '#7A5C1E',
  selectedSurface: '#24426D',
  purple: '#8C7CF0',
  cyan: '#2EC4D6',
  orange: '#F2A33A',
  pink: '#F06C9B',
};

const light: Record<keyof typeof dark, string> = {
  background: '#F4F6FA',
  surface: '#FFFFFF',
  surfaceRaised: '#E8EDF5',
  input: '#EEF2F8',
  border: '#D5DDEA',
  borderStrong: '#B4C1D6',
  text: '#0B1F3A',
  textSecondary: '#43536E',
  textMuted: '#64748F',
  placeholder: '#8593AB',
  accent: '#B8860B',
  accentText: '#FFFFFF',
  accentSoft: '#F5E6C4',
  link: '#B8860B',
  blue: '#2563C9',
  danger: '#C22740',
  dangerStrong: '#D92D4A',
  success: '#0B7A4B',
  warning: '#9A6B00',
  warningText: '#8A5D00',
  tabBar: '#FFFFFF',
  scrim: 'rgba(11, 31, 58, 0.45)',
  expense: '#C53038',
  income: '#0F9D58',
  infoSurface: '#E8F0FC',
  infoBorder: '#A9C6EE',
  successSurface: '#E0F4EA',
  successBorder: '#8FD3B3',
  dangerSurface: '#FCE8EC',
  dangerBorder: '#EEACB8',
  warningSurface: '#FAF0D9',
  warningBorder: '#DFC17C',
  selectedSurface: '#F5E6C4',
  purple: '#7C3AED',
  cyan: '#0E7490',
  orange: '#C2410C',
  pink: '#BE185D',
};

export const financePalettes = { dark, light };

export type FinanceColors = typeof dark;

export function useFinanceColors(): FinanceColors {
  return financePalettes[useAppColorScheme()];
}

export function useThemedStyles<T>(factory: (colors: FinanceColors) => T): T {
  const colors = useFinanceColors();
  return useMemo(() => factory(colors), [colors, factory]);
}
