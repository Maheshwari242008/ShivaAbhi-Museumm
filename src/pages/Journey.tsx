import { useQuery } from '@tanstack/react-query'
import { sitePhoto, supabase } from '../lib/supabase'
import type { JourneyEvent } from '../types'

// "2024-02-14" -> "14 Feb 2024" (parsed by hand so time zones can't shift the day)
function formatDate(d: string) {
  const [y, m, day] = d.split('-').map(Number)
  return new Date(y, m - 1, day).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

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
    <section className="mx-auto max-w-3xl px-[5vw] py-10">
      <h1 className="mb-8 text-center text-4xl">Our Journey</h1>
      {isLoading && <p>Loading…</p>}
      {error && <p role="alert">Could not load the journey. Check your Supabase keys and try again.</p>}
      {data?.length === 0 && <p className="text-center text-muted">No milestones yet.</p>}
      <ol className="ml-6 border-l-2 border-dashed border-accent pl-6">
        {data?.map((e) => {
          const img = sitePhoto(e.image_path)
          return (
            <li key={e.id} className="paper relative mb-6 flex items-start gap-4 p-4">
              <span className="absolute -left-[3.4rem] top-3 grid h-10 w-10 place-items-center rounded-full bg-a1 text-xs text-[#3B2A33]">
                {e.event_date.slice(0, 4)}
              </span>
              <div className="min-w-0 flex-1">
                <small className="text-muted">{formatDate(e.event_date)}</small>
                <h2 className="text-2xl">{e.title}</h2>
                {e.story && <p className="whitespace-pre-line">{e.story}</p>}
              </div>
              {img && <img src={img} alt={e.title} loading="lazy" className="h-24 w-24 shrink-0 rounded border-4 border-white object-cover shadow-md sm:h-28 sm:w-28" />}
            </li>
          )
        })}
      </ol>
    </section>
  )
}