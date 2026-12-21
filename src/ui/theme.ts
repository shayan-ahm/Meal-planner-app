import { I18nManager } from 'react-native';

// White and fresh green.
export const C = {
  bg: '#FFFFFF',
  surface: '#F2F8F4',
  ink: '#14201A',
  muted: '#5B6A61',
  line: '#DFEAE2',
  leaf: '#1C8F4C',
  leafInk: '#FFFFFF',
  leafSoft: '#E2F5E8',
  soft: '#EEF8F1',
  warn: '#D64545',
  star: '#E0A100',
  scrim: 'rgba(10,30,18,0.4)',
};

/**
 * Right to left (Farsi, Arabic) is set before the app starts, so the fonts can follow it:
 * Vazirmatn has Persian and Arabic letters (and Latin); the usual fonts don't.
 */
export const RTL = I18nManager.isRTL;

export const F = RTL
  ? {
    display: 'Vazirmatn_600SemiBold',
    displayBold: 'Vazirmatn_800ExtraBold',
    body: 'Vazirmatn_400Regular',
    medium: 'Vazirmatn_500Medium',
    semibold: 'Vazirmatn_600SemiBold',
  }
  : {
    display: 'BricolageGrotesque_600SemiBold',
    displayBold: 'BricolageGrotesque_800ExtraBold',
    body: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semibold: 'Inter_600SemiBold',
  };

/** Letter spacing pulls Persian and Arabic letters apart, so it's off in those. */
export const ls = (n: number) => (RTL ? 0 : n);

export const shadow = {
  shadowColor: '#14201A',
  shadowOpacity: 0.08,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
} as const;
