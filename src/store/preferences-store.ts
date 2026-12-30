import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
export type TextSize = 'Small' | 'Medium' | 'Large';
export type Appearance = 'system' | 'light' | 'dark';
export const textScales = { Small: 0.9, Medium: 1, Large: 1.25 };
export const usePreferences = create<{ textSize: TextSize; setTextSize: (size: TextSize) => Promise<void>; appearance: Appearance; setAppearance: (appearance: Appearance) => Promise<void>; load: () => Promise<void> }>((set) => ({
  textSize: 'Medium',
  appearance: 'dark',
  setTextSize: async (textSize) => {
    await AsyncStorage.setItem('save.text-size', textSize);
    set({ textSize });
  },
  setAppearance: async (appearance) => {
    await AsyncStorage.setItem('save.appearance', appearance);
    set({ appearance });
  },
  load: async () => {
    const [value, appearance] = await Promise.all([
      AsyncStorage.getItem('save.text-size'),
      AsyncStorage.getItem('save.appearance'),
    ]);
    if (value === 'Small' || value === 'Medium' || value === 'Large') set({ textSize: value });
    if (appearance === 'system' || appearance === 'light' || appearance === 'dark') set({ appearance });
  },
}));
