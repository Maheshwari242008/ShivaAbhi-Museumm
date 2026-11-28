import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { JourneyEvent } from '../types'

export default function Journey() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['journey'],
    queryFn: async () => {
      const { data, error } = await supabase.from('journey_events').select('*').order('event_date')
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
        {data?.map((e) => (
          <li key={e.id} className="paper relative mb-6 p-4">
            <span className="absolute -left-[3.4rem] top-3 grid h-10 w-10 place-items-center rounded-full bg-a1 text-xs text-[#3B2A33]">
              {new Date(e.event_date).getFullYear()}
            </span>
            <small className="text-muted">{new Date(e.event_date).toLocaleDateString()}</small>
            <h2 className="text-2xl">{e.title}</h2>
            <p>{e.story}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
