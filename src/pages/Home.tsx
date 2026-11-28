import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import Polaroid from '../components/Polaroid'
import { sitePhoto, supabase } from '../lib/supabase'
import type { SiteSettings } from '../types'

export default function Home() {
  const { data } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const { data, error } = await supabase.from('site_settings').select('*').eq('id', 1).single()
      if (error) throw error
      return data as SiteSettings
    },
  })
  return (
    <>
      <section className="px-[5vw] py-14 text-center">
        <div className="paper mx-auto max-w-2xl -rotate-1 px-6 py-10">
          <span className="tape" />
          <h1 className="text-3xl sm:text-5xl">{data?.site_title ?? 'Welcome to the Digital Museum of Shivabhi Stories'}</h1>
          <p className="mt-3 font-hand text-2xl">{data?.tagline ?? 'Where love, laughter and memories are forever preserved'}</p>
          <Link to="/gallery" className="btn mt-5">Explore the Museum</Link>
        </div>
      </section>
      <section className="band px-[5vw] py-14">
        <h2 className="mb-8 text-center text-4xl">Meet the Family</h2>
        <div className="flex flex-wrap justify-center gap-8">
          <Polaroid src={sitePhoto(data?.family_photo_1 ?? null)} caption="The Heart of Shivabhi" />
          <Polaroid src={sitePhoto(data?.family_photo_2 ?? null)} caption="Our Journey & Milestones" />
        </div>
      </section>
    </>
  )
}
