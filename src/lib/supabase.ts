import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
if (!url || !key) console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env and fill them in.')

export const supabase = createClient(url ?? 'http://localhost', key ?? 'missing')

/** Signed URLs for files in the private "memories" bucket. */
export async function signedUrls(bucket: string, paths: string[]) {
  const out: Record<string, string> = {}

  for (const path of paths) {
    const { data } = supabase.storage
      .from(bucket)
      .getPublicUrl(path)

    out[path] = data.publicUrl
  }
  return out
}
export const sitePhoto = (p: string | null) => (p ? supabase.storage.from('site').getPublicUrl(p).data.publicUrl : undefined)
