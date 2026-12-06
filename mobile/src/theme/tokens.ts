// mobile/src/theme/tokens.ts
// Tokens visuales Fluent Enterprise / Microsoft 365 de Arkora TI adaptados a Android (48dp táctiles)

export const COLORS = {
  primary: '#0078d4',
  primaryHover: '#005faa',
  primaryTint: '#eff6fc',
  primaryBorder: '#c7e0f4',
  purple: '#8764b8',
  purpleTint: '#f3effa',
  purpleBorder: '#dcd0f0',

  success: '#107c10',
  successTint: '#dff6dd',
  successBorder: '#a8e0a4',

  warning: '#d83b01',
  warningTint: '#fff4ce',
  warningBorder: '#f2d57e',

  danger: '#ba1a1a',
  dangerTint: '#fde7e9',
  dangerBorder: '#f1bbbc',

  canvas: '#faf9f8',
  sidebar: '#f3f2f1',
  surface: '#ffffff',
  border: '#edebe9',
  controlBorder: '#c0c7d4',

  textPrimary: '#1a1c1c',
  textSecondary: '#605e5c',
  textMuted: '#8a8886',
  white: '#ffffff',
} as const;

export const RADII = {
  control: 4,
  card: 6,
  pill: 999,
} as const;

export const TOUCH_TARGET_MIN = 48;
export const PROGRESS_BAR_HEIGHT = 8;
