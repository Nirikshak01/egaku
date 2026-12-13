export type CliThemeName =
  | 'tokyo-night'
  | 'nothing-dark'
  | 'nothing-light'
  | 'catppuccin-mocha'
  | 'gruvbox'
  | 'nord';

export interface CliTheme {
  name: CliThemeName;
  label: string;
  bg: string;
  panelBg: string;
  fg: string;
  muted: string;
  border: string;
  accent: string;
  accent2: string;
  success: string;
  danger: string;
}

export const CLI_THEMES: Record<CliThemeName, CliTheme> = {
  'tokyo-night': {
    name: 'tokyo-night',
    label: 'Tokyo Night',
    bg: '#1a1b26',
    panelBg: '#16161e',
    fg: '#c0caf5',
    muted: '#565f89',
    border: '#292e42',
    accent: '#7aa2f7',
    accent2: '#bb9af7',
    success: '#9ece6a',
    danger: '#f7768e',
  },
  'nothing-dark': {
    name: 'nothing-dark',
    label: 'Nothing Dark',
    bg: '#000000',
    panelBg: '#0a0a0a',
    fg: '#ffffff',
    muted: '#737373',
    border: '#262626',
    accent: '#ff3b30',
    accent2: '#ffffff',
    success: '#30d158',
    danger: '#ff3b30',
  },
  'nothing-light': {
    name: 'nothing-light',
    label: 'Nothing Light',
    bg: '#f7f7f5',
    panelBg: '#ffffff',
    fg: '#111111',
    muted: '#737373',
    border: '#d4d4d0',
    accent: '#ff3b30',
    accent2: '#111111',
    success: '#1b8a3e',
    danger: '#ff3b30',
  },
  'catppuccin-mocha': {
    name: 'catppuccin-mocha',
    label: 'Catppuccin Mocha',
    bg: '#1e1e2e',
    panelBg: '#181825',
    fg: '#cdd6f4',
    muted: '#6c7086',
    border: '#313244',
    accent: '#cba6f7',
    accent2: '#89b4fa',
    success: '#a6e3a1',
    danger: '#f38ba8',
  },
  gruvbox: {
    name: 'gruvbox',
    label: 'Gruvbox',
    bg: '#282828',
    panelBg: '#1d2021',
    fg: '#ebdbb2',
    muted: '#928374',
    border: '#3c3836',
    accent: '#fe8019',
    accent2: '#fabd2f',
    success: '#b8bb26',
    danger: '#fb4934',
  },
  nord: {
    name: 'nord',
    label: 'Nord',
    bg: '#2e3440',
    panelBg: '#242933',
    fg: '#eceff4',
    muted: '#616e88',
    border: '#3b4252',
    accent: '#88c0d0',
    accent2: '#81a1c1',
    success: '#a3be8c',
    danger: '#bf616a',
  },
};

export const THEME_ORDER: CliThemeName[] = [
  'tokyo-night',
  'nothing-dark',
  'nothing-light',
  'catppuccin-mocha',
  'gruvbox',
  'nord',
];

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 0,
      parseInt(clean[1] + clean[1], 16) || 0,
      parseInt(clean[2] + clean[2], 16) || 0,
    ];
  }
  const n = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(n)) return [255, 255, 255];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function fgRgb(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  return `\x1b[38;2;${r};${g};${b}m`;
}

export function bgRgb(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  return `\x1b[48;2;${r};${g};${b}m`;
}

export const RESET = '\x1b[0m';
export const BOLD = '\x1b[1m';
export const DIM = '\x1b[2m';
