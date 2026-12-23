// One UI benzeri iki palet. darkColors, lightColors ile aynı anahtarlara sahip olmak zorunda
// (ThemeColors tipi bunu derleme anında kontrol eder).

export const lightColors = {
  background: '#F2F2F2',
  surface: '#FFFFFF',
  surfaceVariant: '#E8E8E8',
  textPrimary: '#000000',
  textSecondary: '#6B6B6B',
  divider: '#DDDDDD',
  accent: '#2F6FED',
  /** Renkli butonların üstündeki metin ve ikon. */
  onAccent: '#FFFFFF',
  /** Açılan pencerelerin arkasındaki karartma. */
  scrim: '#00000066',
  callGreen: '#2DB84D',
  callRed: '#E5413B',
  missed: '#E5413B',
  tabBar: '#F2F2F2',
};

export type ThemeColors = typeof lightColors;

/** Gelen arama ekranı: koyu ve açık temada aynıdır. */
export const incomingColors = {
  top: '#7164E0',
  bottom: '#2C62D2',
  text: '#FFFFFF',
  avatar: '#E3E4FA',
  icon: '#4B68D8',
  button: '#FFFFFF',
  answer: '#1FA344',
  decline: '#E02B2B',
  pill: '#FFFFFF2E',
};

export const darkColors: ThemeColors = {
  background: '#000000',
  surface: '#1C1C1E',
  surfaceVariant: '#2C2C2E',
  textPrimary: '#FFFFFF',
  textSecondary: '#9A9A9A',
  divider: '#2C2C2E',
  accent: '#5B8DEF',
  onAccent: '#FFFFFF',
  scrim: '#00000099',
  callGreen: '#34C759',
  callRed: '#FF453A',
  missed: '#FF453A',
  tabBar: '#000000',
};
