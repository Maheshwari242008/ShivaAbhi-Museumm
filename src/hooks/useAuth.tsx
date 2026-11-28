import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

interface Ctx { session: Session | null; isCreator: boolean; loading: boolean }
const AuthCtx = createContext<Ctx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [creatorFor, setCreatorFor] = useState<string | null>(null)
  const [checkedFor, setCheckedFor] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const uid = session?.user.id ?? null
  useEffect(() => {
    if (!uid) return
    supabase.from('creators').select('user_id').eq('user_id', uid).maybeSingle()
      .then(({ data }) => { setCreatorFor(data ? uid : null); setCheckedFor(uid) })
  }, [uid])

  const loading = !ready || (!!uid && checkedFor !== uid)
  const isCreator = !!uid && creatorFor === uid
  return <AuthCtx.Provider value={{ session, isCreator, loading }}>{children}</AuthCtx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const c = useContext(AuthCtx)
  if (!c) throw new Error('useAuth must be used inside AuthProvider')
  return c
}
