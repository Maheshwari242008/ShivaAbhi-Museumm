import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'

/** Creators only. Same accounts as everyone else; the database decides who is a creator. */
export default function CreatorLogin() {
  const { session, isCreator, loading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [tried, setTried] = useState(false)

  // Someone just logged in here but their email is not on the creators list: refuse and sign them out.
  useEffect(() => {
    if (tried && session && !loading && !isCreator) {
      setTried(false)
      setMsg('This email is not registered as a creator. Viewers can log in from the Viewer login page.')
      supabase.auth.signOut()
    }
  }, [tried, session, loading, isCreator])

  if (session && !loading && isCreator) return <Navigate to="/dashboard" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true); setMsg(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setMsg(error.message)
    else setTried(true)
    setBusy(false)
  }

  // Already signed in as a viewer and just visiting this page.
  if (session && !loading && !isCreator && !tried) {
    return (
      <div className="paper mx-auto my-12 max-w-sm space-y-3 p-6">
        <span className="tape" />
        <h1 className="text-3xl">Creator login</h1>
        <p>You are signed in as a viewer. Sign out to log in with a creator email.</p>
        <button className="btn" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="paper mx-auto my-12 max-w-sm space-y-3 p-6">
      <span className="tape" />
      <h1 className="text-3xl">Creator login</h1>
      <p className="text-sm text-muted">For Shivani and Abhishek. Use the email the site owner registered for you.</p>
      <input className="field" type="email" placeholder="Creator email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Creator email" required />
      <input className="field" type="password" placeholder="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-label="Password" required />
      <button className="btn" disabled={busy || (tried && loading)}>Log in</button>
      {msg && <p role="alert">{msg}</p>}
      <p className="text-sm text-muted">Not a creator? <Link to="/login" className="underline">Viewer login</Link></p>
    </form>
  )
}
