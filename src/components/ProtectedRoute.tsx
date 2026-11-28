import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { session, isCreator, loading } = useAuth()
  if (loading) return <p className="p-8">Loading…</p>
  if (!session) return <Navigate to="/login" replace />
  if (!isCreator) return (
    <div className="p-8">
      <p>This account is not a creator account. Ask the site owner to add it to the creators table.</p>
      <button className="btn mt-4" onClick={() => supabase.auth.signOut()}>Sign out</button>
    </div>
  )
  return <>{children}</>
}
