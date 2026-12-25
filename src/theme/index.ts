import { useColorScheme } from 'react-native';
import { DarkTheme, DefaultTheme, Theme } from '@react-navigation/native';
import { useSettings } from '../store/settings';
import { darkColors, darkTones, lightColors, lightTones, ThemeColors, Tone } from './colors';

export type { ThemeColors, Tone } from './colors';

/** Ayarlar'da seçilen tema; seçilmediyse telefonunki. Biri değişince bileşen yeniden çizilir. */
export function useTheme(): { dark: boolean; colors: ThemeColors; tones: readonly Tone[] } {
  const system = useColorScheme();
  const { theme } = useSettings();
  const dark = (theme === 'system' ? system : theme) === 'dark';
  return dark ? { dark, colors: darkColors, tones: darkTones } : { dark, colors: lightColors, tones: lightTones };
}

/** React Navigation'a aynı paleti verir. */
export function navigationTheme(dark: boolean, colors: ThemeColors): Theme {
  const base = dark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.accent,
      background: colors.background,
      card: colors.background,
      text: colors.textPrimary,
      border: colors.divider,
    },
  };
}
