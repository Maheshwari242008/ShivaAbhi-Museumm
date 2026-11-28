import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

export type Role = 'viewer' | 'creator'

interface Ctx {
  session: Session | null
  /** null while signed out. Anyone signed in is a viewer unless their email is on the creators list. */
  role: Role | null
  isCreator: boolean
  displayName: string | null
  loading: boolean
}
const AuthCtx = createContext<Ctx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [checked, setChecked] = useState<{ uid: string; creator: boolean } | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const uid = session?.user.id ?? null
  useEffect(() => {
    if (!uid) return
    let cancelled = false
    // Asks the database: is the logged-in user's confirmed email on the creators list?
    supabase.rpc('is_creator').then(({ data }) => {
      if (!cancelled) setChecked({ uid, creator: data === true }) // any error means viewer, the safe default
    })
    return () => { cancelled = true }
  }, [uid])

  const loading = !ready || (!!uid && checked?.uid !== uid)
  const isCreator = !!uid && checked?.uid === uid && checked.creator
  const role: Role | null = uid ? (isCreator ? 'creator' : 'viewer') : null
  const displayName = (session?.user.user_metadata?.display_name as string | undefined) ?? null
  // This only decides what the page SHOWS. The database enforces who may write (RLS).
  return <AuthCtx.Provider value={{ session, role, isCreator, displayName, loading }}>{children}</AuthCtx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const c = useContext(AuthCtx)
  if (!c) throw new Error('useAuth must be used inside AuthProvider')
  return c
}
