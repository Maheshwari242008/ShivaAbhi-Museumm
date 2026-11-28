import { useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { signedUrls, sitePhoto, supabase } from '../lib/supabase'
import { THEMES } from '../lib/themes'
import { CATEGORIES, DEFAULT_CATEGORY, categoryLabel, isKnownCategory } from '../lib/categories'
import type { Album, FanNote, JourneyEvent, Memory, SiteSettings } from '../types'

const TABS = ['Overview', 'Upload', 'Albums', 'Photos', 'Journey', 'Fanbook', 'Settings'] as const
type Tab = (typeof TABS)[number]

export default function Dashboard() {
  const [tab, setTab] = useState<Tab>('Overview')
  return (
    <section className="mx-auto max-w-4xl px-[5vw] py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Creator dashboard</h1>
        <button className="btn" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}
            className={`rounded-full px-4 py-1 text-sm text-[#3B2A33] ${tab === t ? 'bg-a1 ring-2 ring-accent' : 'bg-a2'}`}>{t}</button>
        ))}
      </div>
      <div className="paper p-5">
        {tab === 'Overview' && <Overview go={setTab} />}
        {tab === 'Upload' && <Upload />}
        {tab === 'Albums' && <Albums />}
        {tab === 'Photos' && <Photos />}
        {tab === 'Journey' && <JourneyAdmin />}
        {tab === 'Fanbook' && <FanbookApproval />}
        {tab === 'Settings' && <Settings />}
      </div>
    </section>
  )
}

async function count(table: string, filter?: [string, string]) {
  let q = supabase.from(table).select('*', { count: 'exact', head: true })
  if (filter) q = q.eq(filter[0], filter[1])
  return (await q).count ?? 0
}

function Overview({ go }: { go: (t: Tab) => void }) {
  const { data } = useQuery({
    queryKey: ['counts'],
    queryFn: async () => ({
      photos: await count('memories'), albums: await count('albums'), journey: await count('journey_events'), pending: await count('fanbook_notes', ['status', 'pending']),
    }),
  })
  const { data: recent } = useQuery({
    queryKey: ['recent-photos'],
    queryFn: async () => {
      const { data, error } = await supabase.from('memories').select('*').eq('type', 'photo').order('created_at', { ascending: false }).limit(6)
      if (error) throw error
      const rows = data as Memory[]
      return { rows, urls: await signedUrls('memories', rows.map((r) => r.storage_path)) }
    },
  })
  const stats: [string, number | undefined, Tab, string][] = [
    ['Photos & files', data?.photos, 'Photos', 'var(--a1)'], ['Albums', data?.albums, 'Albums', 'var(--a2)'],
    ['Journey milestones', data?.journey, 'Journey', 'var(--a1)'], ['Pending fan notes', data?.pending, 'Fanbook', 'var(--a2)'],
  ]
  const actions: [string, Tab][] = [['Upload photos', 'Upload'], ['New album', 'Albums'], ['Add milestone', 'Journey'], ['Edit home page', 'Settings']]
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl">Welcome back ♥</h2>
        <p className="text-muted">Here is a quick look at your museum.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([label, n, target, bg]) => (
          <button key={label} onClick={() => go(target)} className="rounded p-4 text-left text-[#3B2A33] transition hover:-translate-y-0.5 hover:shadow-md" style={{ background: bg }}>
            <b className="block font-head text-4xl">{n ?? '…'}</b>{label}
          </button>
        ))}
      </div>
      {!!data?.pending && (
        <p className="rounded border border-dashed border-accent p-3">
          You have {data.pending} fan note(s) waiting. <button className="underline" onClick={() => go('Fanbook')}>Review them</button>
        </p>
      )}
      <div>
        <h3 className="mb-3 text-xl">Quick actions</h3>
        <div className="flex flex-wrap gap-2">
          {actions.map(([label, target]) => <button key={label} className="btn" onClick={() => go(target)}>{label}</button>)}
        </div>
      </div>
      <div>
        <h3 className="mb-3 text-xl">Recent uploads</h3>
        {recent?.rows.length === 0 && <p className="text-muted">No photos yet. Add some in the Upload tab.</p>}
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {recent?.rows.map((m) => (
            <figure key={m.id} className="m-0 text-center text-xs">
              <img src={recent.urls[m.storage_path]} alt={m.title ?? 'Photo'} loading="lazy" className="aspect-square w-full rounded object-cover" />
              <figcaption className="mt-1 truncate">{m.title}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  )
}

function useAlbums() {
  return useQuery({
    queryKey: ['dash-albums'],
    queryFn: async () => {
      const { data, error } = await supabase.from('albums').select('*').order('created_at', { ascending: false })
      if (error) throw error
      return data as Album[]
    },
  })
}

function Upload() {
  const { data: albums } = useAlbums()
  const qc = useQueryClient()
  const [albumId, setAlbumId] = useState('')
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [isPublic, setIsPublic] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const [fileKey, setFileKey] = useState(0) // changing this key empties the file box
  const [status, setStatus] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!files.length) { setStatus('Choose at least one file.'); return }
    setStatus('Uploading…')
    for (const file of files) {
      const path = `${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, '_')}`
      const up = await supabase.storage.from('memories').upload(path, file)
      if (up.error) { setStatus(`Upload failed for ${file.name}: ${up.error.message}`); return }
      const type = file.type.startsWith('video') ? 'video' : file.type.startsWith('audio') ? 'audio' : 'photo'
      const ins = await supabase.from('memories').insert({
        album_id: albumId || null, type, storage_path: path, title: title || file.name, taken_on: date || null, is_public: isPublic,
      })
      if (ins.error) { setStatus(`Saved file but not its details: ${ins.error.message}`); return }
      if (albumId && type === 'photo') await supabase.from('albums').update({ cover_path: path }).eq('id', albumId).is('cover_path', null)
    }
    setStatus(`Uploaded ${files.length} file(s).`)
    setFiles([]); setTitle(''); setDate(''); setFileKey((k) => k + 1)
    qc.invalidateQueries()
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <select className="field" value={albumId} onChange={(e) => setAlbumId(e.target.value)} aria-label="Album">
        <option value="">No album</option>
        {albums?.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
      </select>
      <input className="field" placeholder="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" />
      <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
      <input key={fileKey} className="field" type="file" multiple accept="image/*,video/*,audio/*" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} aria-label="Files" />
      {files.length > 0 && <p className="text-sm text-muted">{files.length} file(s) ready: {files.map((f) => f.name).join(', ')}</p>}
      <label className="flex items-center gap-2"><input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} /> Show publicly</label>
      <button className="btn">Upload</button>
      {status && <p role="status">{status}</p>}
    </form>
  )
}

/** Category dropdown. If an album still has an old category that is no longer in the list, it is shown as-is instead of silently looking like "Festival". */
function CategorySelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select className="field" value={value} onChange={(e) => onChange(e.target.value)} aria-label="Category">
      {!isKnownCategory(value) && <option value={value}>{categoryLabel(value)} (old)</option>}
      {CATEGORIES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
    </select>
  )
}

function Albums() {
  const { data: albums } = useAlbums()
  const qc = useQueryClient()
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<string>(DEFAULT_CATEGORY)
  const [date, setDate] = useState('')
  const [description, setDescription] = useState('')
  const [err, setErr] = useState('')

  async function create(e: FormEvent) {
    e.preventDefault()
    const { error } = await supabase.from('albums').insert({ title, category, event_date: date || null, description: description || null })
    setErr(error ? error.message : '')
    if (!error) { setTitle(''); setDescription(''); qc.invalidateQueries() }
  }
  return (
    <div className="space-y-6">
      <form onSubmit={create} className="space-y-3">
        <input className="field" placeholder="Album title" value={title} onChange={(e) => setTitle(e.target.value)} required aria-label="Album title" />
        <div className="grid gap-3 sm:grid-cols-2">
          <CategorySelect value={category} onChange={setCategory} />
          <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
        </div>
        <textarea className="field" rows={2} placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} aria-label="Description" />
        <button className="btn">Create album</button>
        {err && <p role="alert">{err}</p>}
      </form>
      <ul>
        {albums?.map((a) => <AlbumRow key={a.id} album={a} />)}
        {albums?.length === 0 && <li className="text-muted">No albums yet. Create your first one above.</li>}
      </ul>
    </div>
  )
}

function AlbumRow({ album }: { album: Album }) {
  const qc = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(album.title)
  const [category, setCategory] = useState(album.category)
  const [date, setDate] = useState(album.event_date ?? '')
  const [description, setDescription] = useState(album.description ?? '')
  const [msg, setMsg] = useState('')

  function cancel() {
    setTitle(album.title); setCategory(album.category); setDate(album.event_date ?? ''); setDescription(album.description ?? '')
    setMsg(''); setEditing(false)
  }
  async function save(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) { setMsg('The title cannot be empty.'); return }
    const { error } = await supabase.from('albums')
      .update({ title: title.trim(), category, event_date: date || null, description: description.trim() || null }).eq('id', album.id)
    if (error) { setMsg(error.message); return }
    setMsg(''); setEditing(false); qc.invalidateQueries()
  }
  async function togglePublic() {
    const { error } = await supabase.from('albums').update({ is_public: !album.is_public }).eq('id', album.id)
    if (error) setMsg(error.message)
    qc.invalidateQueries()
  }
  async function remove() {
    if (!window.confirm(`Delete the album "${album.title}"? Its photos are kept in the Photos tab, but they will no longer belong to an album.`)) return
    const { error } = await supabase.from('albums').delete().eq('id', album.id)
    if (error) { setMsg(error.message); return }
    qc.invalidateQueries()
  }

  if (editing) return (
    <li className="border-t py-3">
      <form onSubmit={save} className="space-y-3">
        <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} required aria-label="Album title" />
        <div className="grid gap-3 sm:grid-cols-2">
          <CategorySelect value={category} onChange={setCategory} />
          <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
        </div>
        <textarea className="field" rows={2} placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} aria-label="Description" />
        <div className="flex gap-2">
          <button className="btn">Save</button>
          <button type="button" className="btn" onClick={cancel}>Cancel</button>
        </div>
        {msg && <p role="alert">{msg}</p>}
      </form>
    </li>
  )
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 border-t py-2">
      <span>
        {album.title} <small className="text-muted">({categoryLabel(album.category)}{album.event_date ? `, ${album.event_date}` : ''})</small>
        {msg && <small role="alert" className="block">{msg}</small>}
      </span>
      <span className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={album.is_public} onChange={togglePublic} /> Public</label>
        <button className="btn" onClick={() => setEditing(true)}>Edit</button>
        <button className="btn" onClick={remove}>Delete</button>
      </span>
    </li>
  )
}

function Photos() {
  const { data: albums } = useAlbums()
  const [filter, setFilter] = useState('all') // 'all', 'none' (no album) or an album id
  const { data, isLoading, error } = useQuery({
    queryKey: ['dash-photos'],
    queryFn: async () => {
      const { data, error } = await supabase.from('memories').select('*').order('created_at', { ascending: false }).limit(200)
      if (error) throw error
      const rows = data as Memory[]
      const urls = await signedUrls('memories', rows.filter((r) => r.type === 'photo').map((r) => r.storage_path))
      return { rows, urls }
    },
  })
  const shown = data?.rows.filter((r) => filter === 'all' || (filter === 'none' ? !r.album_id : r.album_id === filter)) ?? []
  return (
    <div className="space-y-4">
      <select className="field" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Show photos from">
        <option value="all">All photos</option>
        <option value="none">Not in an album</option>
        {albums?.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
      </select>
      {isLoading && <p>Loading…</p>}
      {error && <p role="alert">Could not load photos.</p>}
      {data && shown.length === 0 && <p className="text-muted">Nothing here yet. Add files in the Upload tab.</p>}
      <ul>
        {shown.map((m) => <PhotoRow key={m.id} m={m} url={data?.urls[m.storage_path]} albums={albums ?? []} />)}
      </ul>
    </div>
  )
}

function PhotoRow({ m, url, albums }: { m: Memory; url?: string; albums: Album[] }) {
  const qc = useQueryClient()
  const [title, setTitle] = useState(m.title ?? '')
  const [date, setDate] = useState(m.taken_on ?? '')
  const [albumId, setAlbumId] = useState(m.album_id ?? '')
  const [isPublic, setIsPublic] = useState(m.is_public)
  const [msg, setMsg] = useState('')
  const albumChanged = albumId !== (m.album_id ?? '')
  const dirty = albumChanged || title !== (m.title ?? '') || date !== (m.taken_on ?? '') || isPublic !== m.is_public
  const isCover = !!m.album_id && albums.find((a) => a.id === m.album_id)?.cover_path === m.storage_path

  async function save() {
    const { error } = await supabase.from('memories')
      .update({ title: title.trim() || null, taken_on: date || null, album_id: albumId || null, is_public: isPublic }).eq('id', m.id)
    if (error) { setMsg(error.message); return }
    if (albumChanged) {
      // A photo that left an album can no longer be that album's cover.
      let q = supabase.from('albums').update({ cover_path: null }).eq('cover_path', m.storage_path)
      if (albumId) q = q.neq('id', albumId)
      await q
    }
    setMsg('Saved.'); qc.invalidateQueries()
  }
  async function makeCover() {
    if (!m.album_id) return
    const { error } = await supabase.from('albums').update({ cover_path: m.storage_path }).eq('id', m.album_id)
    setMsg(error ? error.message : 'Now the album cover.')
    qc.invalidateQueries()
  }
  async function remove() {
    if (!window.confirm(`Delete "${m.title || 'this file'}" for good? This cannot be undone.`)) return
    const del = await supabase.from('memories').delete().eq('id', m.id)
    if (del.error) { setMsg(del.error.message); return }
    await supabase.from('albums').update({ cover_path: null }).eq('cover_path', m.storage_path)
    await supabase.storage.from('memories').remove([m.storage_path])
    qc.invalidateQueries()
  }

  return (
    <li className="flex flex-wrap gap-3 border-t py-3">
      {m.type === 'photo' && url
        ? <img src={url} alt={m.title ?? 'Photo'} loading="lazy" className="h-24 w-24 rounded object-cover" />
        : <div className="grid h-24 w-24 place-items-center rounded bg-a1 text-sm text-[#3B2A33]">{m.type}</div>}
      <div className="min-w-[14rem] flex-1 space-y-2">
        <input className="field" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" />
        <div className="grid gap-2 sm:grid-cols-2">
          <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
          <select className="field" value={albumId} onChange={(e) => setAlbumId(e.target.value)} aria-label="Album">
            <option value="">No album</option>
            {albums.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
          </select>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} /> Show publicly</label>
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn" disabled={!dirty} onClick={save}>Save</button>
          {isCover
            ? <span className="text-sm">✓ Album cover</span>
            : <button className="btn" disabled={m.type !== 'photo' || !m.album_id || albumChanged} onClick={makeCover}>Make album cover</button>}
          <button className="btn" onClick={remove}>Delete</button>
        </div>
        {msg && <p role="status" className="text-sm">{msg}</p>}
      </div>
    </li>
  )
}

// ---- Journey (timeline milestones) ----
const IMG_TYPES = 'image/jpeg,image/png,image/webp'

async function uploadSiteImage(file: File, prefix: string): Promise<{ path?: string; error?: string }> {
  const path = `${prefix}-${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`
  const up = await supabase.storage.from('site').upload(path, file)
  return up.error ? { error: up.error.message } : { path }
}

function JourneyAdmin() {
  const qc = useQueryClient()
  const { data, isLoading, error } = useQuery({
    queryKey: ['dash-journey'],
    queryFn: async () => {
      const { data, error } = await supabase.from('journey_events').select('*').order('event_date')
      if (error) throw error
      return data as JourneyEvent[]
    },
  })
  const [date, setDate] = useState('')
  const [title, setTitle] = useState('')
  const [story, setStory] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [file, setFile] = useState<File | null>(null)
  const [fileKey, setFileKey] = useState(0)
  const [msg, setMsg] = useState('')

  async function add(e: FormEvent) {
    e.preventDefault()
    if (!date || !title.trim()) { setMsg('Please add a date and a title.'); return }
    let image_path: string | null = null
    if (file) {
      const up = await uploadSiteImage(file, 'journey')
      if (up.error) { setMsg(`Image upload failed: ${up.error}`); return }
      image_path = up.path ?? null
    }
    const { error } = await supabase.from('journey_events')
      .insert({ event_date: date, title: title.trim(), story: story.trim() || null, image_path, is_public: isPublic })
    if (error) { setMsg(error.message); return }
    setMsg('Milestone added.'); setDate(''); setTitle(''); setStory(''); setFile(null); setFileKey((k) => k + 1)
    qc.invalidateQueries()
  }
  return (
    <div className="space-y-6">
      <form onSubmit={add} className="space-y-3">
        <h2 className="text-xl">Add a milestone</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} required aria-label="Date" />
          <input className="field" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} required aria-label="Title" />
        </div>
        <textarea className="field" rows={3} placeholder="Story (optional)" value={story} onChange={(e) => setStory(e.target.value)} aria-label="Story" />
        <label className="block text-sm">Small photo (optional)
          <input key={fileKey} className="field mt-1" type="file" accept={IMG_TYPES} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} /> Show publicly</label>
        <button className="btn">Add milestone</button>
        {msg && <p role="status">{msg}</p>}
      </form>
      {isLoading && <p>Loading…</p>}
      {error && <p role="alert">Could not load the journey.</p>}
      {data?.length === 0 && <p className="text-muted">No milestones yet. Add your first one above.</p>}
      <ul>{data?.map((ev) => <JourneyRow key={ev.id} ev={ev} />)}</ul>
    </div>
  )
}

function JourneyRow({ ev }: { ev: JourneyEvent }) {
  const qc = useQueryClient()
  const [title, setTitle] = useState(ev.title)
  const [date, setDate] = useState(ev.event_date)
  const [story, setStory] = useState(ev.story ?? '')
  const [isPublic, setIsPublic] = useState(ev.is_public)
  const [file, setFile] = useState<File | null>(null)
  const [fileKey, setFileKey] = useState(0)
  const [removeImg, setRemoveImg] = useState(false)
  const [msg, setMsg] = useState('')
  const dirty = title !== ev.title || date !== ev.event_date || story !== (ev.story ?? '') || isPublic !== ev.is_public || !!file || removeImg
  const current = removeImg ? undefined : sitePhoto(ev.image_path)

  async function save() {
    if (!title.trim() || !date) { setMsg('Date and title are required.'); return }
    let image_path = ev.image_path
    if (file) {
      const up = await uploadSiteImage(file, 'journey')
      if (up.error) { setMsg(`Image upload failed: ${up.error}`); return }
      image_path = up.path ?? null
    } else if (removeImg) image_path = null
    const { error } = await supabase.from('journey_events')
      .update({ title: title.trim(), event_date: date, story: story.trim() || null, image_path, is_public: isPublic }).eq('id', ev.id)
    if (error) { setMsg(error.message); return }
    if (ev.image_path && image_path !== ev.image_path) await supabase.storage.from('site').remove([ev.image_path])
    setFile(null); setRemoveImg(false); setFileKey((k) => k + 1)
    setMsg('Saved.'); qc.invalidateQueries()
  }
  async function remove() {
    if (!window.confirm(`Delete the milestone "${ev.title}"? This cannot be undone.`)) return
    const { error } = await supabase.from('journey_events').delete().eq('id', ev.id)
    if (error) { setMsg(error.message); return }
    if (ev.image_path) await supabase.storage.from('site').remove([ev.image_path])
    qc.invalidateQueries()
  }
  return (
    <li className="flex flex-wrap gap-3 border-t py-3">
      {current
        ? <img src={current} alt="" className="h-20 w-20 rounded object-cover" />
        : <div className="grid h-20 w-20 place-items-center rounded bg-a1 text-xs text-[#3B2A33]">No photo</div>}
      <div className="min-w-[14rem] flex-1 space-y-2">
        <div className="grid gap-2 sm:grid-cols-2">
          <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
          <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" />
        </div>
        <textarea className="field" rows={2} placeholder="Story" value={story} onChange={(e) => setStory(e.target.value)} aria-label="Story" />
        <label className="block text-sm">{ev.image_path && !removeImg ? 'Replace photo' : 'Add photo'}
          <input key={fileKey} className="field mt-1" type="file" accept={IMG_TYPES} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        {ev.image_path && (
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={removeImg} onChange={(e) => setRemoveImg(e.target.checked)} /> Remove photo</label>
        )}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} /> Show publicly</label>
        <div className="flex flex-wrap gap-2">
          <button className="btn" disabled={!dirty} onClick={save}>Save</button>
          <button className="btn" onClick={remove}>Delete</button>
        </div>
        {msg && <p role="status" className="text-sm">{msg}</p>}
      </div>
    </li>
  )
}

function FanbookApproval() {
  const qc = useQueryClient()
  const { data } = useQuery({
    queryKey: ['pending-notes'],
    queryFn: async () => {
      const { data, error } = await supabase.from('fanbook_notes').select('*').eq('status', 'pending').order('created_at')
      if (error) throw error
      return data as FanNote[]
    },
  })
  async function decide(id: string, status: 'approved' | 'rejected') {
    await supabase.from('fanbook_notes').update({ status }).eq('id', id)
    qc.invalidateQueries()
  }
  if (data?.length === 0) return <p className="text-muted">No notes waiting for approval.</p>
  return (
    <ul className="space-y-3">
      {data?.map((n) => (
        <li key={n.id} className="border-b pb-3">
          <p>{n.message}</p>
          <small className="text-muted">{n.name}{n.city ? `, ${n.city}` : ''}</small>
          <div className="mt-2 flex gap-2">
            <button className="btn" onClick={() => decide(n.id, 'approved')}>Approve</button>
            <button className="btn" onClick={() => decide(n.id, 'rejected')}>Reject</button>
          </div>
        </li>
      ))}
    </ul>
  )
}

type PhotoSlotKey = 'hero_photo' | 'family_photo_1' | 'family_photo_2'

/** A photo upload with a preview of the current picture and a clear status line. */
function PhotoSlot({ label, current, onUpload }: { label: string; current?: string; onUpload: (file: File) => Promise<string | null> }) {
  const [status, setStatus] = useState('')
  async function pick(file?: File) {
    if (!file) return
    setStatus(`Uploading ${file.name}…`)
    const err = await onUpload(file)
    setStatus(err ? `Failed: ${err}` : `Uploaded ✓ ${file.name}`)
  }
  return (
    <div className="flex flex-wrap items-center gap-4 border-t pt-4">
      {current
        ? <img src={current} alt="" className="h-20 w-20 rounded object-cover" />
        : <div className="grid h-20 w-20 place-items-center rounded bg-a1 text-xs text-[#3B2A33]">No photo</div>}
      <div className="min-w-[14rem] flex-1">
        <b className="block">{label}</b>
        <input className="field mt-1" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => pick(e.target.files?.[0])} />
        {status && <p role="status" className="mt-1 text-sm">{status}</p>}
      </div>
    </div>
  )
}

function Settings() {
  const qc = useQueryClient()
  const { data } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => (await supabase.from('site_settings').select('*').eq('id', 1).single()).data as SiteSettings,
  })
  const [msg, setMsg] = useState('')
  /** Returns an error message, or null when saved. */
  async function save(patch: Partial<SiteSettings>): Promise<string | null> {
    const { data: rows, error } = await supabase.from('site_settings').update(patch).eq('id', 1).select('id')
    let err: string | null = error?.message ?? null
    if (!err && !rows?.length) err = 'Nothing was saved. Are you signed in as the creator?'
    if (err && /hero_photo|about_text|column/i.test(err)) err += ' (Run 004_home_hero_and_categories.sql in the Supabase SQL Editor first.)'
    setMsg(err ?? 'Saved.')
    qc.invalidateQueries({ queryKey: ['settings'] })
    return err
  }
  function photoUploader(slot: PhotoSlotKey) {
    return async (file: File) => {
      const up = await uploadSiteImage(file, slot)
      if (up.error) return up.error
      return save({ [slot]: up.path })
    }
  }
  return (
    <div className="space-y-4">
      <label className="block">Default theme for visitors
        <select className="field mt-1" value={data?.default_theme ?? 'lavender'} onChange={(e) => save({ default_theme: e.target.value })}>
          {THEMES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </label>
      <label className="block">Home page tagline
        <input className="field mt-1" defaultValue={data?.tagline} key={data?.tagline} onBlur={(e) => save({ tagline: e.target.value })} />
      </label>
      <label className="block">Home page description
        <textarea className="field mt-1" rows={4} defaultValue={data?.about_text ?? ''} key={data?.about_text ?? 'about'} onBlur={(e) => save({ about_text: e.target.value.trim() || null })} />
      </label>
      <PhotoSlot label="Home page photo (next to the description)" current={sitePhoto(data?.hero_photo ?? null)} onUpload={photoUploader('hero_photo')} />
      <PhotoSlot label="Family photo 1" current={sitePhoto(data?.family_photo_1 ?? null)} onUpload={photoUploader('family_photo_1')} />
      <PhotoSlot label="Family photo 2" current={sitePhoto(data?.family_photo_2 ?? null)} onUpload={photoUploader('family_photo_2')} />
      {msg && <p role="status">{msg}</p>}
    </div>
  )
}