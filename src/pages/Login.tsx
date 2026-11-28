import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'

type Mode = 'login' | 'signup'

export default function Login() {
  const { session, isCreator, loading } = useAuth()
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Creators land on the dashboard, viewers on the home page.
  if (session && !loading) return <Navigate to={isCreator ? '/dashboard' : '/'} replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true); setMsg(null)
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMsg('Wrong email or password.')
    } else {
      // Sign-up never picks a role. The database decides: a confirmed email on the creators list is a creator, everyone else a viewer.
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { data: { display_name: name.trim() || undefined }, emailRedirectTo: window.location.origin },
      })
      if (error) setMsg(error.message)
      else if (data.user && data.user.identities?.length === 0) setMsg('That email already has an account. Try logging in.')
      else if (!data.session) setMsg('Almost there! Check your email and click the link to confirm your account.')
    }
    setBusy(false)
  }

  const signup = mode === 'signup'
  return (
    <form onSubmit={submit} className="paper mx-auto my-12 max-w-sm space-y-3 p-6">
      <span className="tape" />
      <h1 className="text-3xl">{signup ? 'Create a viewer account' : 'Viewer login'}</h1>
      {signup && <input className="field" placeholder="Your name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} aria-label="Your name" />}
      <input className="field" type="email" placeholder="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" required />
      <input className="field" type="password" placeholder="Password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 8 : undefined}
        value={password} onChange={(e) => setPassword(e.target.value)} aria-label="Password" required />
      <button className="btn" disabled={busy}>{signup ? 'Sign up' : 'Log in'}</button>
      {msg && <p role="alert">{msg}</p>}
      <p className="text-sm text-muted">
        {signup ? 'Already have an account? ' : 'New here? '}
        <button type="button" className="underline" onClick={() => { setMode(signup ? 'login' : 'signup'); setMsg(null) }}>
          {signup ? 'Viewer login' : 'Create a viewer account'}
        </button>
      </p>
      <p className="text-sm text-muted">Are you Shivani or Abhishek? <Link to="/creator-login" className="underline">Creator login</Link></p>
    </form>
  )
}
