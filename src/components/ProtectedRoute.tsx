import type { ReactNode } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'

/** Creators only. Signed-out visitors go to login; signed-in viewers get a polite "not for you". */
export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { session, isCreator, loading } = useAuth()
  if (loading) return <p className="p-8">Loading…</p>
  if (!session) return <Navigate to="/creator-login" replace />
  if (!isCreator) return (
    <div className="paper mx-auto my-12 max-w-md space-y-3 p-6">
      <h1 className="text-3xl">Creators only</h1>
      <p>You are signed in as a viewer, so the dashboard is not available to this account.</p>
      <div className="flex gap-2">
        <Link to="/" className="btn">Back home</Link>
        <button className="btn" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>
    </div>
  )
  return <>{children}</>
}
