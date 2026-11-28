import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Polaroid from '../components/Polaroid'
import { signedUrls, supabase } from '../lib/supabase'
import type { Album } from '../types'

const CATS = [['all', 'All'], ['festival', 'Festivals'], ['anniversary', 'Anniversaries'], ['family', 'Family'], ['other', 'Other']]

export default function Gallery() {
  const [cat, setCat] = useState('all')
  const { data, isLoading, error } = useQuery({
    queryKey: ['albums'],
    queryFn: async () => {
      const { data, error } = await supabase.from('albums').select('*').order('event_date', { ascending: false })
      if (error) throw error
      const albums = data as Album[]
      const urls = await signedUrls('memories', albums.map((a) => a.cover_path).filter((p): p is string => !!p))
      return { albums, urls }
    },
  })
  const shown = data?.albums.filter((a) => cat === 'all' || a.category === cat) ?? []
  return (
    <section className="band px-[5vw] py-10">
      <h1 className="mb-6 text-center text-4xl">Moments Gallery</h1>
      <div className="mb-8 flex flex-wrap justify-center gap-2">
        {CATS.map(([id, label]) => (
          <button key={id} aria-pressed={cat === id} onClick={() => setCat(id)}
            className={`rounded-full px-4 py-1 text-sm text-[#3B2A33] ${cat === id ? 'bg-a1 ring-2 ring-accent' : 'bg-a2'}`}>{label}</button>
        ))}
      </div>
      {isLoading && <p className="text-center">Loading…</p>}
      {error && <p role="alert" className="text-center">Could not load albums. Check your Supabase keys and try again.</p>}
      {data && shown.length === 0 && <p className="text-center">No albums here yet.</p>}
      <div className="grid grid-cols-2 justify-items-center gap-6 md:grid-cols-3 lg:grid-cols-4">
        {shown.map((a) => (
          <Polaroid key={a.id} src={a.cover_path ? data?.urls[a.cover_path] : undefined} caption={a.title} />
        ))}
      </div>
    </section>
  )
}
