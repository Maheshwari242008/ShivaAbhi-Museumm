export const THEMES = [
  { id: 'lavender', label: 'Lavender Scrapbook' },
  { id: 'golden', label: 'Golden Hour Album' },
  { id: 'pastel', label: 'Pastel Polaroid' },
  { id: 'midnight', label: 'Midnight Museum' },
] as const
export type ThemeId = (typeof THEMES)[number]['id']
export const isTheme = (v: unknown): v is ThemeId => THEMES.some((t) => t.id === v)
