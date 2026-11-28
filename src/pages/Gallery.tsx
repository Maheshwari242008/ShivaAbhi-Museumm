import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Polaroid from '../components/Polaroid'
import { signedUrls, supabase } from '../lib/supabase'
import type { Album, Memory } from '../types'
import { CATEGORIES, isKnownCategory } from '../lib/categories'
import GapIcons from '../components/GapIcons'

const CATS: [string, string][] = [['all', 'All'], ...CATEGORIES.map(([id, label]) => [id, label] as [string, string])]

// "2024-02-14" -> "14 Feb 2024" (parsed by hand so time zones can't shift the day)
function formatDate(d: string | null) {
  if (!d) return null
  const [y, m, day] = d.split('-').map(Number)
  return new Date(y, m - 1, day).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function Gallery() {
  const [cat, setCat] = useState('all')
  const { data, isLoading, error } = useQuery({
    queryKey: ['gallery-photos'],
    queryFn: async () => {
      // Oldest first: the photo uploaded first is shown first.
      const { data, error } = await supabase.from('memories').select('*')
        .eq('type', 'photo').eq('is_public', true)
        .order('created_at', { ascending: true })
      if (error) throw error
      const photos = data as Memory[]
      // Albums are only used to work out each photo's category; they are not displayed.
      const { data: albumRows } = await supabase.from('albums').select('id, category')
      const categories: Record<string, string> = {}
      ;(albumRows as Pick<Album, 'id' | 'category'>[] | null)?.forEach((a) => { categories[a.id] = a.category })
      const urls = await signedUrls('memories', photos.map((p) => p.storage_path))
      return { photos, urls, categories }
    },
  })
  const categoryOf = (p: Memory) => {
    const c = p.album_id ? data?.categories[p.album_id] : undefined
    return c && isKnownCategory(c) ? c : 'other'
  }
  const shown = data?.photos.filter((p) => cat === 'all' || categoryOf(p) === cat) ?? []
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
      {error && <p role="alert" className="text-center">Could not load photos. Check your Supabase keys and try again.</p>}
      {data && shown.length === 0 && <p className="text-center">No photos here yet.</p>}
      <div className="grid grid-cols-2 justify-items-center gap-x-8 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
        {shown.map((p, i) => (
          <div key={p.id} className="gap-cell">
            <Polaroid fullPhoto className="max-w-none" src={data?.urls[p.storage_path]} caption={p.title ?? ''} date={formatDate(p.taken_on)} />
            <GapIcons seed={i} />
          </div>
        ))}
      </div>
    </section>
  )
}