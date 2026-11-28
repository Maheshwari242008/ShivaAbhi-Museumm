import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { isTheme, type ThemeId } from '../lib/themes'

interface Ctx { theme: ThemeId; setTheme: (t: ThemeId) => void }
const ThemeCtx = createContext<Ctx | null>(null)

function stored(): ThemeId | null {
  try { const v = localStorage.getItem('theme'); return isTheme(v) ? v : null } catch { return null }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, set] = useState<ThemeId>(stored() ?? 'lavender')
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  // Visitors who never picked a theme get the creators' default.
  useEffect(() => {
    if (stored()) return
    supabase.from('site_settings').select('default_theme').eq('id', 1).maybeSingle()
      .then(({ data }) => { if (data && isTheme(data.default_theme)) set(data.default_theme) })
  }, [])
  const setTheme = (t: ThemeId) => {
    set(t)
    try { localStorage.setItem('theme', t) } catch { /* storage unavailable */ }
  }
  return <ThemeCtx.Provider value={{ theme, setTheme }}>{children}</ThemeCtx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const c = useContext(ThemeCtx)
  if (!c) throw new Error('useTheme must be used inside ThemeProvider')
  return c
}
