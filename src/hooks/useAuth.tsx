import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

export type Role = 'viewer' | 'creator'

interface Ctx {
  session: Session | null
  /** null while signed out. Anyone signed in is at least a viewer. */
  role: Role | null
  isCreator: boolean
  displayName: string | null
  loading: boolean
}
const AuthCtx = createContext<Ctx | null>(null)

interface Profile { uid: string; role: Role; displayName: string | null }

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [checkedFor, setCheckedFor] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const uid = session?.user.id ?? null
  useEffect(() => {
    if (!uid) return
    let cancelled = false
    supabase.from('profiles').select('role, display_name').eq('id', uid).maybeSingle()
      .then(({ data }) => {
        if (cancelled) return
        // No row or a failed lookup means viewer: the safe default.
        setProfile(data ? { uid, role: data.role === 'creator' ? 'creator' : 'viewer', displayName: data.display_name } : null)
        setCheckedFor(uid)
      })
    return () => { cancelled = true }
  }, [uid])

  const loading = !ready || (!!uid && checkedFor !== uid)
  const current = uid && profile?.uid === uid ? profile : null
  const role: Role | null = uid ? (current?.role ?? 'viewer') : null
  // This only decides what the page SHOWS. The database enforces who may write (RLS).
  return (
    <AuthCtx.Provider value={{ session, role, isCreator: role === 'creator', displayName: current?.displayName ?? null, loading }}>
      {children}
    </AuthCtx.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const c = useContext(AuthCtx)
  if (!c) throw new Error('useAuth must be used inside AuthProvider')
  return c
}
