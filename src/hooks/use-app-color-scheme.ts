import { useColorScheme } from '@/hooks/use-color-scheme';
import { usePreferences } from '@/store/preferences-store';

export function useAppColorScheme(): 'light' | 'dark' {
  const system = useColorScheme();
  const appearance = usePreferences((state) => state.appearance);
  if (appearance === 'light' || appearance === 'dark') return appearance;
  return system === 'light' ? 'light' : 'dark';
}
