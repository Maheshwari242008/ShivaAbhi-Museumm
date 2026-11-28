import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { FanNote } from '../types'

const COLORS = ['var(--a1)', 'var(--a2)', '#FFF1B6']

export default function Fanbook() {
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [message, setMessage] = useState('')
  const [trap, setTrap] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const { data } = useQuery({
    queryKey: ['fanbook'],
    queryFn: async () => {
      const { data, error } = await supabase.from('fanbook_notes').select('*').eq('status', 'approved').order('created_at', { ascending: false })
      if (error) throw error
      return data as FanNote[]
    },
  })

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (trap) return // honeypot filled: likely a bot
    if (!name.trim() || message.trim().length < 3) { setMsg('Please add your name and a short message.'); return }
    setBusy(true)
    const { error } = await supabase.from('fanbook_notes').insert({ name: name.trim(), city: city.trim() || null, message: message.trim() })
    setBusy(false)
    if (error) { setMsg('Could not send your note. Please try again.'); return }
    setName(''); setCity(''); setMessage('')
    setMsg('Thank you! Your note will appear after Shivani and Abhishek approve it.')
  }

  return (
    <section className="mx-auto max-w-5xl px-[5vw] py-10">
      <h1 className="text-center text-4xl">The Fanbook</h1>
      <p className="mb-8 text-center text-muted">A digital guestbook of love, memories and shared stories.</p>
      <form onSubmit={submit} className="paper mx-auto mb-10 max-w-xl space-y-3 p-5">
        <span className="tape" />
        <h2 className="text-2xl">Leave a heartfelt note</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="field" placeholder="Your name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} aria-label="Your name" />
          <input className="field" placeholder="Your city" maxLength={60} value={city} onChange={(e) => setCity(e.target.value)} aria-label="Your city" />
        </div>
        <textarea className="field" rows={3} placeholder="Your message" maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} aria-label="Your message" />
        <input className="hidden" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} aria-hidden="true" />
        <button className="btn" disabled={busy}>Send note</button>
        {msg && <p role="status">{msg}</p>}
      </form>
      {data?.length === 0 && <p className="text-center text-muted">Be the first to leave a note.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data?.map((n, i) => (
          <div key={n.id} className="note" style={{ background: COLORS[i % 3] }}>
            {n.message}
            <small className="mt-2 block font-body text-xs">{n.name}{n.city ? `, ${n.city}` : ''}</small>
          </div>
        ))}
      </div>
    </section>
  )
}
