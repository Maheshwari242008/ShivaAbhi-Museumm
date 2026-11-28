import { useQuery } from '@tanstack/react-query'
import { sitePhoto, supabase } from '../lib/supabase'
import type { JourneyEvent } from '../types'

// "2024-02-14" -> "14 Feb 2024" (parsed by hand so time zones can't shift the day)
function formatDate(d: string) {
  const [y, m, day] = d.split('-').map(Number)
  return new Date(y, m - 1, day).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
}

const DECO: [string, number, number, number, number][] = [['♥', 5, 20, 2, 0], ['✦', 92, 35, 1.6, 1], ['♥', 90, 75, 2.4, 2], ['✦', 8, 70, 1.5, 1.5]]

export default function Journey() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['journey'],
    queryFn: async () => {
      const { data, error } = await supabase.from('journey_events').select('*').eq('is_public', true).order('event_date')
      if (error) throw error
      return data as JourneyEvent[]
    },
  })
  return (
    <div className="page-glow pb-16">
      <div className="deco" aria-hidden="true">
        {DECO.map(([ch, left, top, size, delay], i) => (
          <span key={i} style={{ left: `${left}%`, top: `${top}%`, fontSize: `${size}rem`, animationDelay: `${delay}s` }}>{ch}</span>
        ))}
      </div>
      <header className="page-title">
        <p className="hand">every chapter of us</p>
        <h1>Our Journey</h1>
        <div className="heart-rule"><span>♥</span></div>
      </header>
      <section className="px-[5vw]">
        {isLoading && <p className="text-center">Loading…</p>}
        {error && <p role="alert" className="text-center">Could not load the journey. Check your Supabase keys and try again.</p>}
        {data?.length === 0 && <p className="text-center text-muted">No milestones yet.</p>}
        <ol className="tl m-0 list-none p-0">
          {data?.map((e, i) => {
            const img = sitePhoto(e.image_path)
            return (
              <li key={e.id} className="tl-item" style={{ animationDelay: `${Math.min(i, 8) * 0.08}s` }}>
                <span className="tl-dot" aria-hidden="true">{e.event_date.slice(0, 4)}</span>
                <article className="paper tl-card flex items-start gap-4">
                  <span className="tape" />
                  <div className="min-w-0 flex-1">
                    <span className="tl-date">{formatDate(e.event_date)}</span>
                    <h2 className="mt-2 text-2xl">{e.title}</h2>
                    {e.story && <p className="mt-1 whitespace-pre-line">{e.story}</p>}
                  </div>
                  {img && <div className="tl-photo"><img src={img} alt={e.title} loading="lazy" /></div>}
                </article>
              </li>
            )
          })}
        </ol>
        {!!data?.length && <p className="tl-end mt-6">…and the story goes on ♥</p>}
      </section>
    </div>
  )
}