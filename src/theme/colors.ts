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
  tabBar: '#FFFFFF',
  /** Vurgu renginin zemin tonu: seçili sekme, oynat düğmesi. */
  accentSoft: '#DCE6FD',
  greenSoft: '#D9F0DD',
  onGreenSoft: '#1C6B30',
  redSoft: '#FCE0DE',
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
  tabBar: '#1C1C1E',
  accentSoft: '#22335C',
  greenSoft: '#173D22',
  onGreenSoft: '#8BE0A0',
  redSoft: '#4A1D1A',
};

export type Tone = { background: string; text: string };

/** Kişi dairelerinin ve ayar ikonlarının renkleri. İki listenin sırası aynıdır. */
export const lightTones: readonly Tone[] = [
  { background: '#DCE6FD', text: '#1F4FB8' },
  { background: '#FBE3D3', text: '#96430F' },
  { background: '#D9F0DD', text: '#1C6B30' },
  { background: '#EBDDF8', text: '#6A2C9E' },
  { background: '#FCDCE4', text: '#A11D48' },
  { background: '#D5EFF0', text: '#13616A' },
  { background: '#FBEBC4', text: '#7A5300' },
];

export const darkTones: readonly Tone[] = [
  { background: '#22335C', text: '#A9C4FF' },
  { background: '#54301A', text: '#FFC09A' },
  { background: '#1B4427', text: '#9BE5AC' },
  { background: '#412658', text: '#DDB8FA' },
  { background: '#57202F', text: '#FFB0C4' },
  { background: '#17444A', text: '#94E0E8' },
  { background: '#4D3A10', text: '#F5D27C' },
];
