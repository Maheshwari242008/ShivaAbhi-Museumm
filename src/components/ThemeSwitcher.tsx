import { useTheme } from '../hooks/useTheme'
import { THEMES } from '../lib/themes'

export default function ThemeSwitcher() {
  const { theme, setTheme } = useTheme()
  return (
    <div role="group" aria-label="Choose theme" className="flex flex-wrap justify-center gap-1">
      {THEMES.map((t) => (
        <button key={t.id} aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}
          className={`rounded-full border border-accent px-3 py-1 text-xs ${theme === t.id ? 'bg-accent text-[#2b1b24]' : ''}`}>
          {t.label}
        </button>
      ))}
    </div>
  )
}