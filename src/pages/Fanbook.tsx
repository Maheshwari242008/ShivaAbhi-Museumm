import { useState, type CSSProperties, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { FanNote } from '../types'

const COLORS = ['var(--a1)', 'var(--a2)', '#FFF1B6', '#CDEBD3']
const TILTS = ['-2deg', '1.5deg', '-1deg', '2.2deg', '-1.6deg']
const DECO: [string, number, number, number, number][] = [['♥', 4, 12, 2, 0], ['✦', 93, 22, 1.6, 1], ['♥', 91, 80, 2.4, 2], ['✦', 6, 72, 1.5, 1.4]]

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
    <div className="page-glow pb-16">
      <div className="deco" aria-hidden="true">
        {DECO.map(([ch, left, top, size, delay], i) => (
          <span key={i} style={{ left: `${left}%`, top: `${top}%`, fontSize: `${size}rem`, animationDelay: `${delay}s` }}>{ch}</span>
        ))}
      </div>
      <header className="page-title">
        <p className="hand">words from the people who love you</p>
        <h1>The Fanbook</h1>
        <div className="heart-rule"><span>♥</span></div>
        <p className="mt-3 text-muted">A digital guestbook of love, memories and shared stories.</p>
      </header>

      <div className="mx-auto grid max-w-6xl items-start gap-10 px-[5vw] pt-6 lg:grid-cols-[22rem_1fr]">
        <form onSubmit={submit} className="paper rise space-y-3 p-6 lg:sticky lg:top-6">
          <span className="tape" />
          <h2 className="text-2xl">💌 Leave a heartfelt note</h2>
          <p className="text-sm text-muted">Say hello, share a memory or send your wishes.</p>
          <input className="field" placeholder="Your name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} aria-label="Your name" />
          <input className="field" placeholder="Your city" maxLength={60} value={city} onChange={(e) => setCity(e.target.value)} aria-label="Your city" />
          <textarea className="field lined-field" rows={5} placeholder="Write your message here…" maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} aria-label="Your message" />
          <small className="block text-right text-muted">{message.length}/500</small>
          <input className="hidden" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} aria-hidden="true" />
          <button className="btn w-full" disabled={busy}>{busy ? 'Sending…' : 'Send note ♥'}</button>
          {msg && <p role="status" className="text-sm">{msg}</p>}
        </form>

        <div>
          {!!data?.length && <p className="mb-5 font-hand text-2xl" style={{ color: 'var(--accent)' }}>{data.length} love note{data.length === 1 ? '' : 's'} on the wall</p>}
          {data?.length === 0 && (
            <div className="paper p-8 text-center">
              <p className="font-hand text-3xl">The wall is waiting for its first note…</p>
              <p className="text-muted">Be the first to leave one ♥</p>
            </div>
          )}
          <div className="notes-wall">
            {data?.map((n, i) => (
              <div key={n.id} className="note-card" style={{ background: COLORS[i % COLORS.length], '--r': TILTS[i % TILTS.length], animationDelay: `${Math.min(i, 8) * 0.07}s` } as CSSProperties}>
                {n.message}
                <small className="note-who">— {n.name}{n.city ? `, ${n.city}` : ''}</small>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}