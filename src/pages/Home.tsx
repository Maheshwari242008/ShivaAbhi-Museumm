import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import Polaroid from '../components/Polaroid'
import { sitePhoto, supabase } from '../lib/supabase'
import type { SiteSettings } from '../types'

const DEFAULT_ABOUT =
  'Shivani and Abhishek’s story is made of laughter, quiet everyday moments and big family celebrations. This museum keeps all of it in one place: every festival, anniversary and trip, kept like a page in a well-loved album.'

export default function Home() {
  const { data } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const { data, error } = await supabase.from('site_settings').select('*').eq('id', 1).single()
      if (error) throw error
      return data as SiteSettings
    },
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

  return (
    <>
      <section className="px-[5vw] py-12">
        <div className="paper mx-auto grid max-w-5xl items-center gap-8 p-6 sm:p-10 md:grid-cols-2">
          <div className="order-last md:order-first">
            <p className="hero-eyebrow">A digital museum of love</p>
            <h1 className="mt-3 text-3xl sm:text-4xl">{data?.site_title ?? 'Welcome to the Digital Museum of Shivabhi Stories'}</h1>
            <p className="mt-3 font-hand text-3xl">{data?.tagline ?? 'Where love, laughter and memories are forever preserved'}</p>
            <p className="hero-text mt-4 whitespace-pre-line">{data?.about_text || DEFAULT_ABOUT}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/gallery" className="btn">Explore the Museum</Link>
              <Link to="/journey" className="btn-ghost">Our Journey</Link>
            </div>
          </div>
          <div className="order-first md:order-last">
            {photo
              ? <figure className="hero-frame m-0"><img src={photo} alt="Shivani and Abhishek" /></figure>
              : <Polaroid caption="Shivani & Abhishek" />}
          </div>
        </div>
      </section>
      <section className="band px-[5vw] py-14">
        <h2 className="mb-8 text-center text-4xl">Meet the Family</h2>
        <div className="flex flex-wrap justify-center gap-10">
          <Polaroid fullPhoto className="max-w-[400px]" src={sitePhoto(data?.family_photo_1 ?? null)} caption="The Heart of Shivabhi" />
          <Polaroid fullPhoto className="max-w-[400px]" src={sitePhoto(data?.family_photo_2 ?? null)} caption="Our Journey & Milestones" />
        </div>
      </section>
    </>
  )
}