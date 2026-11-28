import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import Polaroid from '../components/Polaroid'
import { sitePhoto, supabase } from '../lib/supabase'
import type { SiteSettings } from '../types'

const DEFAULT_ABOUT =
  'Shivani and Abhishek’s story is made of laughter, quiet everyday moments and big family celebrations. This museum keeps all of it in one place: every festival, anniversary and trip, kept like a page in a well-loved album.'

const EXPLORE = [
  { to: '/journey', icon: '📖', title: 'Our Journey', text: 'Walk through every milestone, from the very first hello.' },
  { to: '/gallery', icon: '📸', title: 'Moments Gallery', text: 'Festivals, trips and everyday joy, kept like a photo album.' },
  { to: '/fanbook', icon: '💌', title: 'The Fanbook', text: 'Read the love notes, or leave one of your own.' },
]

// Hearts and sparkles floating in the background: [symbol, left %, top %, size rem, delay s]
const DECO: [string, number, number, number, number][] = [
  ['♥', 6, 14, 2.2, 0], ['✦', 90, 10, 1.6, 1.2], ['♥', 82, 78, 2.8, .6], ['✦', 12, 82, 1.8, 2], ['♥', 48, 4, 1.4, 3], ['✦', 60, 92, 1.5, 1.8],
]

async function countRows(table: string, column: string, value: string | boolean) {
  const { count } = await supabase.from(table).select('*', { count: 'exact', head: true }).eq(column, value)
  return count ?? 0
}

export default function Home() {
  const { data } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const { data, error } = await supabase.from('site_settings').select('*').eq('id', 1).single()
      if (error) throw error
      return data as SiteSettings
    },
  })
  const { data: stats } = useQuery({
    queryKey: ['home-stats'],
    queryFn: async () => ({
      moments: await countRows('memories', 'is_public', true),
      milestones: await countRows('journey_events', 'is_public', true),
      notes: await countRows('fanbook_notes', 'status', 'approved'),
    }),
  })
  // Photo: the one uploaded in Dashboard > Settings, otherwise the file public/hero.jpg.
  const candidate = sitePhoto(data?.hero_photo ?? null) ?? '/hero.jpg'
  const [photo, setPhoto] = useState<string | null>(null)
  useEffect(() => {
    setPhoto(null)
    const img = new Image()
    img.onload = () => setPhoto(candidate)
    img.src = candidate
  }, [candidate])

  const title = data?.site_title ?? 'Welcome to the Digital Museum of Shivabhi Stories'
  return (
    <>
      <section className="page-glow px-[5vw] py-14">
        <div className="deco" aria-hidden="true">
          {DECO.map(([ch, left, top, size, delay], i) => (
            <span key={i} style={{ left: `${left}%`, top: `${top}%`, fontSize: `${size}rem`, animationDelay: `${delay}s` }}>{ch}</span>
          ))}
        </div>
        <div className="hero-box paper rise mx-auto grid max-w-5xl items-center gap-8 p-6 sm:p-10 md:grid-cols-2">
          <span className="tape" />
          <div className="order-last md:order-first">
            <p className="hero-eyebrow">♥ A digital museum of love ♥</p>
            <h1 className="mt-3 text-3xl sm:text-4xl"><span className="hero-title-mark">{title}</span></h1>
            <p className="mt-3 font-hand text-3xl" style={{ color: 'var(--accent)' }}>{data?.tagline ?? 'Where love, laughter and memories are forever preserved'}</p>
            <p className="hero-text mt-4 whitespace-pre-line">{data?.about_text || DEFAULT_ABOUT}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/gallery" className="btn">Explore the Museum</Link>
              <Link to="/journey" className="btn-ghost">Our Journey</Link>
            </div>
            <div className="stat-strip">
              <div><b>{stats?.moments ?? '…'}</b><small>Moments</small></div>
              <div><b>{stats?.milestones ?? '…'}</b><small>Milestones</small></div>
              <div><b>{stats?.notes ?? '…'}</b><small>Love notes</small></div>
            </div>
          </div>
          <div className="order-first md:order-last">
            {photo
              ? <figure className="hero-frame m-0"><img src={photo} alt="Shivani and Abhishek" /></figure>
              : <Polaroid caption="Shivani & Abhishek" />}
          </div>
        </div>
      </section>

      <section className="px-[5vw] pb-16 pt-4">
        <h2 className="mb-2 text-center text-4xl">Wander through the museum</h2>
        <div className="heart-rule mb-8"><span>♥</span></div>
        <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-3">
          {EXPLORE.map((c, i) => (
            <Link key={c.to} to={c.to} className="paper explore-card rise" style={{ animationDelay: `${i * 0.12}s` }}>
              <span className="tape" />
              <span className="icon" aria-hidden="true">{c.icon}</span>
              <h3>{c.title}</h3>
              <p>{c.text}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="band scallop px-[5vw] pb-16 pt-20">
        <h2 className="text-center text-4xl">Meet the Family</h2>
        <div className="heart-rule mb-10"><span>♥</span></div>
        <div className="flex flex-wrap justify-center gap-10">
          <Polaroid fullPhoto className="max-w-[400px]" src={sitePhoto(data?.family_photo_1 ?? null)} caption="Shirole Family.." />
          <Polaroid fullPhoto className="max-w-[400px]" src={sitePhoto(data?.family_photo_2 ?? null)} caption="Waghmale Family.." />
        </div>
      </section>
    </>
  )
}