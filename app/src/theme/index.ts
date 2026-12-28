// Same look as the NestHR app: white surfaces, 2px black borders with a thicker
// right/bottom edge, regular-weight type. Most screens read these tokens.
export const Colors = {
  primary: '#044bab',
  primaryLight: '#1A5AC8',
  secondary: '#FA731A',
  secondaryLight: '#FF8A40',
  accent: '#5B87C5',
  background: '#ffffff',
  foreground: '#000000',
  card: '#ffffff',
  cardForeground: '#000000',
  muted: '#F1F3F5',
  mutedForeground: '#6B7280',
  border: '#000000',
  destructive: '#EF4444',
  destructiveLight: '#F87171',
  success: '#00A878',
  successLight: '#00C48C',
  warning: '#F59E0B',
  divider: '#E5E7EB',
  edge: '#0A0A0A',
  yellow: '#FFDE00',
  white: '#ffffff',
  black: '#000000',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray700: '#374151',
  gray800: '#1F2937',
  gray900: '#111827',

  statusNotCalled: '#F59E0B',
  statusCalled: '#3B82F6',
  statusInterested: '#22C55E',
  statusNotInterested: '#EF4444',
  statusMeeting: '#8B5CF6',
  statusCallBack: '#F97316',

  tabBarBackground: '#ffffff',
  tabBarActive: '#044bab',
  tabBarInactive: '#6B7280',
};

export const Typography = {
  fontFamily: 'System',

  black: '500' as const,
  bold: '400' as const,
  semiBold: '400' as const,
  medium: '400' as const,
  regular: '400' as const,

  xs: 11,
  sm: 12,
  base: 14,
  md: 15,
  lg: 16,
  xl: 18,
  '2xl': 20,
  '3xl': 22,
  '4xl': 26,
  '5xl': 32,
};

export const Shadows = {
  sm: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  lg: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
};

export const Border = {
  width: 2,
  widthHeavy: 2,
  widthBold: 2,
  radius: 8,
  'no-radius': 0,
  'radius-sm': 4,
  'radius-md': 8,
  'radius-lg': 8,
  'radius-large': 50,
};

// The NestHR box: spread into any bordered surface.
export const Box = {
  borderWidth: 2,
  borderRadius: 8,
  borderRightWidth: 4,
  borderBottomWidth: 4,
  borderColor: Colors.black,
  borderRightColor: Colors.edge,
  borderBottomColor: Colors.edge,
  backgroundColor: Colors.white,
} as const;
