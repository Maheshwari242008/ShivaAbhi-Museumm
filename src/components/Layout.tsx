import { Link, NavLink, Outlet } from 'react-router-dom'
import ThemeSwitcher from './ThemeSwitcher'

const links = [['/', 'Home'], ['/journey', 'Journey'], ['/gallery', 'Moments'], ['/fanbook', 'Fanbook'], ['/dashboard', 'Creators']]

export default function Layout() {
  return (
    <div className="min-h-screen">
      <header className="flex flex-wrap items-center justify-between gap-3 px-[5vw] py-4">
        <Link to="/" className="font-head text-2xl">Shivabhi Stories</Link>
        <nav className="flex flex-wrap gap-2 text-sm">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'}
              className={({ isActive }) => `rounded-full px-3 py-1 ${isActive ? 'bg-a1 text-[#3B2A33]' : ''}`}>{label}</NavLink>
          ))}
        </nav>
        <ThemeSwitcher />
      </header>
      <main><Outlet /></main>
      <footer className="p-8 text-center text-sm text-muted">Made with love for Shivani &amp; Abhishek</footer>
    </div>
  )
}
