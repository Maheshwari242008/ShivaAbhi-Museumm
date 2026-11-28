import { Link, NavLink, Outlet } from 'react-router-dom'
import ThemeSwitcher from './ThemeSwitcher'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'

const publicLinks: [string, string][] = [['/', 'Home'], ['/journey', 'Journey'], ['/gallery', 'Moments'], ['/fanbook', 'Fanbook']]
const linkClass = ({ isActive }: { isActive: boolean }) => `nav-link ${isActive ? 'nav-link-active' : ''}`

export default function Layout() {
  const { session, isCreator, displayName } = useAuth()
  // Only creators see the dashboard link. Signed-out visitors see login links instead.
  const links: [string, string][] = [...publicLinks, ...(isCreator ? [['/dashboard', 'Dashboard'] as [string, string]] : [])]
  return (
    <div className="min-h-screen">
      <header className="site-header">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-[5vw] py-4">
          <Link to="/" className="brand">Shivabhi <span aria-hidden="true">♥</span> Stories</Link>
          <nav aria-label="Main" className="nav-group justify-center">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === '/'} className={linkClass}>{label}</NavLink>
            ))}
            {session ? (
              <button className="nav-link" onClick={() => supabase.auth.signOut()}>
                Sign out{displayName ? ` (${displayName})` : ''}
              </button>
            ) : (
              <>
                <NavLink to="/login" className={linkClass}>Viewer login</NavLink>
                <NavLink to="/creator-login" className={linkClass}>Creator login</NavLink>
              </>
            )}
          </nav>
          <ThemeSwitcher />
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="p-8 text-center text-sm text-muted">Made with love for ShivAbhi from Maheshwari....</footer>
    </div>
  )
}
