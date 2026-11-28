import { Link, NavLink, Outlet } from 'react-router-dom'
import ThemeSwitcher from './ThemeSwitcher'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'

const publicLinks: [string, string][] = [['/', 'Home'], ['/journey', 'Journey'], ['/gallery', 'Moments'], ['/fanbook', 'Fanbook']]

export default function Layout() {
  const { session, isCreator, displayName } = useAuth()
  // Only creators see the dashboard link. Signed-out visitors see a login link instead.
  const links: [string, string][] = [...publicLinks, ...(isCreator ? [['/dashboard', 'Dashboard'] as [string, string]] : [])]
  return (
    <div className="min-h-screen">
      <header className="flex flex-wrap items-center justify-between gap-3 px-[5vw] py-4">
        <Link to="/" className="font-head text-2xl">Shivabhi Stories</Link>
        <nav className="flex flex-wrap items-center gap-2 text-sm">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'}
              className={({ isActive }) => `rounded-full px-3 py-1 ${isActive ? 'bg-a1 text-[#3B2A33]' : ''}`}>{label}</NavLink>
          ))}
          {session ? (
            <button className="rounded-full px-3 py-1" onClick={() => supabase.auth.signOut()}>
              Sign out{displayName ? ` (${displayName})` : ''}
            </button>
          ) : (
            <>
              <NavLink to="/login" className={({ isActive }) => `rounded-full px-3 py-1 ${isActive ? 'bg-a1 text-[#3B2A33]' : ''}`}>Viewer login</NavLink>
              <NavLink to="/creator-login" className={({ isActive }) => `rounded-full px-3 py-1 ${isActive ? 'bg-a1 text-[#3B2A33]' : ''}`}>Creator login</NavLink>
            </>
          )}
        </nav>
        <ThemeSwitcher />
      </header>
      <main><Outlet /></main>
      <footer className="p-8 text-center text-sm text-muted">Made with love for Shivani &amp; Abhishek</footer>
    </div>
  )
}
