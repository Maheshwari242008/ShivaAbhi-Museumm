import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { signedUrls, sitePhoto, supabase } from '../lib/supabase'
import { THEMES } from '../lib/themes'
import { CATEGORIES, DEFAULT_CATEGORY, categoryLabel, isKnownCategory } from '../lib/categories'
import type { Album, FanNote, JourneyEvent, Memory, SiteSettings } from '../types'
import '../dashboard.css'

// ---- Icons (simple line icons, drawn here so no extra package is needed) ----
const ICONS = {
  overview: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  upload: <><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></>,
  albums: <><path d="M4 5a2 2 0 0 1 2-2h12v15H6a2 2 0 0 0-2 2V5z" /><path d="M18 18v3H6" /></>,
  photos: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="1.7" /><path d="m21 16-5-5-8 9" /></>,
  journey: <><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></>,
  fanbook: <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />,
  settings: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
} satisfies Record<string, ReactNode>
type IconName = keyof typeof ICONS

function Icon({ name }: { name: IconName }) {
  return <svg className="ico" viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>
}

function Empty({ icon, text, children }: { icon: IconName; text: string; children?: ReactNode }) {
  return <div className="empty"><Icon name={icon} /><p>{text}</p>{children}</div>
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="switch">
      <input className="sr-only" type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch-track" aria-hidden="true" />
      {label}
    </label>
  )
}

// ---- Page shell ----
const TABS = [
  ['Overview', 'overview'], ['Upload', 'upload'], ['Albums', 'albums'], ['Photos', 'photos'],
  ['Journey', 'journey'], ['Fanbook', 'fanbook'], ['Settings', 'settings'],
] as const
type Tab = (typeof TABS)[number][0]

const INTRO: Record<Tab, [string, string]> = {
  Overview: ['At a glance', 'A quick look at your museum and what needs your attention.'],
  Upload: ['Upload memories', 'Add photos, videos or audio. Only items marked public are shown on the website.'],
  Albums: ['Albums', 'Group your memories into albums. Edit the details, choose who can see each one, or remove it.'],
  Photos: ['Photos and files', 'Rename, re-date, move between albums, pick album covers, or delete.'],
  Journey: ['Our journey', 'The milestones shown on the Journey page, in date order.'],
  Fanbook: ['Fanbook notes', 'Read what visitors wrote and choose which notes appear on the site.'],
  Settings: ['Site settings', 'Theme, wording and photos for the Home page.'],
}

function useCounts() {
  return useQuery({
    queryKey: ['counts'],
    queryFn: async () => {
      const [memories, albums, milestones, pending] = await Promise.all([
        count('memories'), count('albums'), count('journey_events'), count('fanbook_notes', ['status', 'pending']),
      ])
      return { memories, albums, milestones, pending }
    },
  })
}

export default function Dashboard() {
  const [tab, setTab] = useState<Tab>('Overview')
  const { data: counts } = useCounts()
  // The site header is sticky, so tell the CSS how tall it is. The side menu then sticks just below it.
  useEffect(() => {
    const header = document.querySelector('.site-header')
    if (!header) return
    const update = () => document.documentElement.style.setProperty('--header-h', `${header.getBoundingClientRect().height}px`)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(header)
    return () => ro.disconnect()
  }, [])
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <section className="dash">
      <header className="dash-hello">
        <div>
          <span className="dash-hand">Welcome back,</span>
          <h1>ShivAbhi</h1>
        </div>
        <div className="dash-meta">
          <span className="mode-badge"><span aria-hidden="true">✦</span> Creator mode</span>
          <span className="dash-date">{today}</span>
        </div>
      </header>
      <div className="dash-shell">
        <nav className="paper dash-nav" aria-label="Dashboard sections">
          {TABS.map(([t, icon]) => (
            <button key={t} className="dash-tab" aria-current={tab === t ? 'page' : undefined} onClick={() => setTab(t)}>
              <Icon name={icon} />{t}
              {t === 'Fanbook' && !!counts?.pending && <span className="badge" aria-label={`${counts.pending} waiting`}>{counts.pending}</span>}
            </button>
          ))}
        </nav>
        <div className="paper panel">
          <div className="panel-head"><h2>{INTRO[tab][0]}</h2><p>{INTRO[tab][1]}</p></div>
          {tab === 'Overview' && <Overview go={setTab} />}
          {tab === 'Upload' && <Upload />}
          {tab === 'Albums' && <Albums />}
          {tab === 'Photos' && <Photos />}
          {tab === 'Journey' && <JourneyAdmin />}
          {tab === 'Fanbook' && <FanbookApproval />}
          {tab === 'Settings' && <Settings />}
        </div>
      </div>
    </section>
  )
}

async function count(table: string, filter?: [string, string]) {
  let q = supabase.from(table).select('*', { count: 'exact', head: true })
  if (filter) q = q.eq(filter[0], filter[1])
  return (await q).count ?? 0
}

// ---- Overview ----
function Overview({ go }: { go: (t: Tab) => void }) {
  const { data } = useCounts()
  const { data: recent } = useQuery({
    queryKey: ['dash-recent'],
    queryFn: async () => {
      const { data, error } = await supabase.from('memories').select('id, title, storage_path')
        .eq('type', 'photo').order('created_at', { ascending: false }).limit(8)
      if (error) throw error
      const rows = data as { id: string; title: string | null; storage_path: string }[]
      const urls = await signedUrls('memories', rows.map((r) => r.storage_path))
      return rows.map((r) => ({ id: r.id, title: r.title, url: urls[r.storage_path] }))
    },
  })
  const stats: [IconName, string, number | undefined, boolean][] = [
    ['photos', 'Memories', data?.memories, false],
    ['albums', 'Albums', data?.albums, false],
    ['journey', 'Milestones', data?.milestones, false],
    ['fanbook', 'Notes waiting', data?.pending, !!data?.pending],
  ]
  return (
    <div className="stack">
      <div className="stat-grid">
        {stats.map(([icon, label, n, alert]) => (
          <div key={label} className={`stat ${alert ? 'stat-alert' : ''}`}>
            <span className="stat-ico"><Icon name={icon} /></span>
            <div><b>{n ?? '…'}</b><small>{label}</small></div>
          </div>
        ))}
      </div>
      <div>
        <h3 className="section-title">Quick actions</h3>
        <div className="quick">
          <button onClick={() => go('Upload')}><Icon name="upload" />Upload photos</button>
          <button onClick={() => go('Albums')}><Icon name="albums" />New album</button>
          <button onClick={() => go('Journey')}><Icon name="journey" />Add milestone</button>
          <button onClick={() => go('Fanbook')}><Icon name="fanbook" />Review notes</button>
        </div>
      </div>
      <div>
        <h3 className="section-title">Latest uploads</h3>
        {recent?.length === 0 && (
          <Empty icon="photos" text="No photos yet. Your first upload will show up here.">
            <button className="btn btn-sm" onClick={() => go('Upload')}>Upload your first photo</button>
          </Empty>
        )}
        <div className="thumbs">
          {recent?.map((r) => r.url
            ? <img key={r.id} src={r.url} alt={r.title ?? 'Photo'} loading="lazy" />
            : <div key={r.id} className="thumb-empty">Photo</div>)}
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

// ---- Upload ----
interface Picked { key: string; file: File; url?: string }
const pickKey = (f: File) => `${f.name}-${f.size}-${f.lastModified}`

function Upload() {
  const { data: albums } = useAlbums()
  const qc = useQueryClient()
  const [albumId, setAlbumId] = useState('')
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [isPublic, setIsPublic] = useState(false)
  const [picked, setPicked] = useState<Picked[]>([])
  const files = picked.map((p) => p.file)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  function addFiles(list: FileList | null) {
    const have = new Set(picked.map((p) => p.key))
    const fresh: Picked[] = []
    for (const file of Array.from(list ?? [])) {
      const key = pickKey(file)
      if (have.has(key)) continue
      have.add(key)
      fresh.push({ key, file, url: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined })
    }
    if (fresh.length) setPicked((prev) => [...prev, ...fresh])
  }
  function removeFile(key: string) {
    const gone = picked.find((p) => p.key === key)
    if (gone?.url) URL.revokeObjectURL(gone.url)
    setPicked((prev) => prev.filter((p) => p.key !== key))
  }
  function clearAll() {
    picked.forEach((p) => { if (p.url) URL.revokeObjectURL(p.url) })
    setPicked([])
  }

  async function run(): Promise<string> {
    const n = files.length
    for (const file of files) {
      const path = `${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, '_')}`
      const up = await supabase.storage.from('memories').upload(path, file)
      if (up.error) return `Upload failed for ${file.name}: ${up.error.message}`
      const type = file.type.startsWith('video') ? 'video' : file.type.startsWith('audio') ? 'audio' : 'photo'
      const ins = await supabase.from('memories').insert({
        album_id: albumId || null, type, storage_path: path, title: title || file.name, taken_on: date || null, is_public: isPublic,
      })
      if (ins.error) return `Saved file but not its details: ${ins.error.message}`
      if (albumId && type === 'photo') await supabase.from('albums').update({ cover_path: path }).eq('id', albumId).is('cover_path', null)
    }
    clearAll(); setTitle('')
    return `Uploaded ${n} file(s).`
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!files.length) { setStatus('Choose at least one file.'); return }
    setBusy(true); setStatus('Uploading…')
    setStatus(await run())
    setBusy(false)
    qc.invalidateQueries()
  }
  return (
    <form onSubmit={submit} className="stack">
      <label className="drop">
        <input className="sr-only" type="file" multiple accept="image/*,video/*,audio/*" onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} aria-label="Files" />
        <Icon name="upload" />
        <strong>{files.length ? 'Add more files' : 'Choose photos, videos or audio'}</strong>
        <small>Click here to browse. You can pick many files at once.</small>
      </label>
      {picked.length > 0 && (
        <div className="stack-sm">
          <div className="pick-head">
            <span>{picked.length} file{picked.length > 1 ? 's' : ''} ready to upload. Chose one by mistake? Remove it with the ✕.</span>
            <button type="button" className="btn btn-sm btn-quiet" disabled={busy} onClick={clearAll}>Clear all</button>
          </div>
          <ul className="pick-grid">
            {picked.map((p) => (
              <li key={p.key} className="pick">
                {p.url
                  ? <img src={p.url} alt="" />
                  : <span className="pick-type">{p.file.type.startsWith('video') ? 'Video' : p.file.type.startsWith('audio') ? 'Audio' : 'File'}</span>}
                <button type="button" className="pick-x" disabled={busy} aria-label={`Remove ${p.file.name}`} onClick={() => removeFile(p.key)}>✕</button>
                <small title={p.file.name}>{p.file.name}</small>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="form-grid">
        <label className="lbl">Album
          <select className="field" value={albumId} onChange={(e) => setAlbumId(e.target.value)}>
            <option value="">No album</option>
            {albums?.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
          </select>
        </label>
        <label className="lbl">Title (optional)
          <input className="field" placeholder="e.g. Diwali dinner" value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="lbl">Date
          <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      <Switch checked={isPublic} onChange={setIsPublic} label="Show publicly on the website" />
      <div className="row-actions"><button className="btn" disabled={busy}>{busy ? 'Uploading…' : 'Upload'}</button></div>
      {status && <p role="status" className="msg">{status}</p>}
    </form>
  )
}

// ---- Albums ----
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
  const coverPaths = (albums ?? []).map((a) => a.cover_path).filter((p): p is string => !!p)
  const { data: covers } = useQuery({
    queryKey: ['dash-covers', coverPaths],
    queryFn: () => signedUrls('memories', coverPaths),
    enabled: coverPaths.length > 0,
  })

  async function create(e: FormEvent) {
    e.preventDefault()
    const { error } = await supabase.from('albums').insert({ title, category, event_date: date || null, description: description || null })
    setErr(error ? error.message : '')
    if (!error) { setTitle(''); setDescription(''); qc.invalidateQueries() }
  }
  return (
    <div className="stack">
      <form onSubmit={create} className="stack-sm">
        <h3 className="section-title">Create an album</h3>
        <div className="form-grid">
          <label className="lbl">Title
            <input className="field" placeholder="e.g. Diwali 2025" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
          <label className="lbl">Category
            <CategorySelect value={category} onChange={setCategory} />
          </label>
          <label className="lbl">Date
            <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>
        <label className="lbl">Description
          <textarea className="field" rows={2} placeholder="A line or two about this album" value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <div className="row-actions"><button className="btn">Create album</button></div>
        {err && <p role="alert" className="msg msg-err">{err}</p>}
      </form>
      <div>
        <h3 className="section-title">Your albums{albums ? ` (${albums.length})` : ''}</h3>
        {albums?.length === 0 && <Empty icon="albums" text="No albums yet. Create your first one above." />}
        <div className="card-grid">
          {albums?.map((a) => <AlbumCard key={a.id} album={a} cover={a.cover_path ? covers?.[a.cover_path] : undefined} />)}
        </div>
      </div>
    </div>
  )
}

function AlbumCard({ album, cover }: { album: Album; cover?: string }) {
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

  return (
    <article className="card">
      <div className="card-img">
        {cover ? <img src={cover} alt="" loading="lazy" /> : <span>No cover yet</span>}
        <span className={`pill ${album.is_public ? 'pill-ok' : ''}`}>{album.is_public ? 'Public' : 'Private'}</span>
      </div>
      {editing ? (
        <form onSubmit={save} className="card-body">
          <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} required aria-label="Album title" />
          <CategorySelect value={category} onChange={setCategory} />
          <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
          <textarea className="field" rows={2} placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} aria-label="Description" />
          <div className="card-actions">
            <button className="btn btn-sm">Save</button>
            <button type="button" className="btn btn-sm btn-quiet" onClick={cancel}>Cancel</button>
          </div>
          {msg && <p role="alert" className="msg msg-err">{msg}</p>}
        </form>
      ) : (
        <div className="card-body">
          <h3>{album.title}</h3>
          <div className="card-meta">
            <span className="pill">{categoryLabel(album.category)}</span>
            {album.event_date && <span>{album.event_date}</span>}
          </div>
          {album.description && <p className="card-meta">{album.description}</p>}
          <Switch checked={album.is_public} onChange={togglePublic} label="Public" />
          <div className="card-actions">
            <button className="btn btn-sm" onClick={() => setEditing(true)}>Edit</button>
            <button className="btn btn-sm btn-danger" onClick={remove}>Delete</button>
          </div>
          {msg && <p role="alert" className="msg msg-err">{msg}</p>}
        </div>
      )}
    </article>
  )
}

// ---- Photos ----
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
    <div className="stack">
      <div className="form-grid">
        <label className="lbl">Show photos from
          <select className="field" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All photos</option>
            <option value="none">Not in an album</option>
            {albums?.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
          </select>
        </label>
      </div>
      {isLoading && <p className="empty">Loading…</p>}
      {error && <p role="alert" className="msg msg-err">Could not load photos.</p>}
      {data && shown.length === 0 && <Empty icon="photos" text="Nothing here yet. Add files in the Upload tab." />}
      <div className="card-grid">
        {shown.map((m) => <PhotoCard key={m.id} m={m} url={data?.urls[m.storage_path]} albums={albums ?? []} />)}
      </div>
    </div>
  )
}

function PhotoCard({ m, url, albums }: { m: Memory; url?: string; albums: Album[] }) {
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
    <article className="card">
      <div className="card-img">
        {m.type === 'photo' && url ? <img src={url} alt={m.title ?? 'Photo'} loading="lazy" /> : <span>{m.type}</span>}
        {isCover && <span className="pill pill-ok">Album cover</span>}
      </div>
      <div className="card-body">
        <input className="field" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" />
        <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
        <select className="field" value={albumId} onChange={(e) => setAlbumId(e.target.value)} aria-label="Album">
          <option value="">No album</option>
          {albums.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
        </select>
        <Switch checked={isPublic} onChange={setIsPublic} label="Show publicly" />
        <div className="card-actions">
          <button className="btn btn-sm" disabled={!dirty} onClick={save}>Save</button>
          {!isCover && (
            <button className="btn btn-sm btn-quiet" disabled={m.type !== 'photo' || !m.album_id || albumChanged} onClick={makeCover}>Make cover</button>
          )}
          <button className="btn btn-sm btn-danger" onClick={remove}>Delete</button>
        </div>
        {msg && <p role="status" className="msg">{msg}</p>}
      </div>
    </article>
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
    <div className="stack">
      <form onSubmit={add} className="stack-sm">
        <h3 className="section-title">Add a milestone</h3>
        <div className="form-grid">
          <label className="lbl">Date
            <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label className="lbl">Title
            <input className="field" placeholder="e.g. Our first meeting" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
        </div>
        <label className="lbl">Story (optional)
          <textarea className="field" rows={3} placeholder="Tell the story behind this moment" value={story} onChange={(e) => setStory(e.target.value)} />
        </label>
        <label className="lbl">Small photo (optional)
          <input key={fileKey} className="field" type="file" accept={IMG_TYPES} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        {file && <div className="row-actions"><button type="button" className="btn btn-sm btn-quiet" onClick={() => { setFile(null); setFileKey((k) => k + 1) }}>✕ Clear chosen photo</button></div>}
        <Switch checked={isPublic} onChange={setIsPublic} label="Show publicly" />
        <div className="row-actions"><button className="btn">Add milestone</button></div>
        {msg && <p role="status" className="msg">{msg}</p>}
      </form>
      <div>
        <h3 className="section-title">Milestones{data ? ` (${data.length})` : ''}</h3>
        {isLoading && <p className="empty">Loading…</p>}
        {error && <p role="alert" className="msg msg-err">Could not load the journey.</p>}
        {data?.length === 0 && <Empty icon="journey" text="No milestones yet. Add your first one above." />}
        <div className="rows">{data?.map((ev) => <JourneyRow key={ev.id} ev={ev} />)}</div>
      </div>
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
    <article className="row-card">
      {current
        ? <img className="row-img" src={current} alt="" />
        : <div className="row-img">No photo</div>}
      <div className="stack-sm">
        <div className="form-grid">
          <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
          <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" />
        </div>
        <textarea className="field" rows={2} placeholder="Story" value={story} onChange={(e) => setStory(e.target.value)} aria-label="Story" />
        <label className="lbl">{ev.image_path && !removeImg ? 'Replace photo' : 'Add photo'}
          <input key={fileKey} className="field" type="file" accept={IMG_TYPES} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        {file && <div className="row-actions"><button type="button" className="btn btn-sm btn-quiet" onClick={() => { setFile(null); setFileKey((k) => k + 1) }}>✕ Clear chosen photo</button></div>}
        <div className="row-actions">
          {ev.image_path && <Switch checked={removeImg} onChange={setRemoveImg} label="Remove photo" />}
          <Switch checked={isPublic} onChange={setIsPublic} label="Show publicly" />
        </div>
        <div className="row-actions">
          <button className="btn btn-sm" disabled={!dirty} onClick={save}>Save</button>
          <button className="btn btn-sm btn-danger" onClick={remove}>Delete</button>
        </div>
        {msg && <p role="status" className="msg">{msg}</p>}
      </div>
    </article>
  )
}

// ---- Fanbook approval ----
function FanbookApproval() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({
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
  return (
    <div className="stack-sm">
      {isLoading && <p className="empty">Loading…</p>}
      {data?.length === 0 && <Empty icon="fanbook" text="No notes waiting for approval. You are all caught up!" />}
      <div className="sticky-grid">
        {data?.map((n) => (
          <article key={n.id} className="sticky">
            <p>{n.message}</p>
            <small>{n.name}{n.city ? `, ${n.city}` : ''}</small>
            <div className="row-actions">
              <button className="btn btn-sm" onClick={() => decide(n.id, 'approved')}>Approve</button>
              <button className="btn btn-sm btn-quiet" onClick={() => decide(n.id, 'rejected')}>Reject</button>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

// ---- Settings ----
function PhotoSetting({ label, path, accept, onPick }: { label: string; path: string | null | undefined; accept: string; onPick: (f?: File) => void }) {
  const url = sitePhoto(path ?? null)
  return (
    <div className="setting-photo">
      {url ? <img src={url} alt="" /> : <div className="thumb-empty">No photo</div>}
      <label className="lbl">{label}
        <input className="field" type="file" accept={accept} onChange={(e) => onPick(e.target.files?.[0])} />
      </label>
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
  async function save(patch: Partial<SiteSettings>) {
    const { error } = await supabase.from('site_settings').update(patch).eq('id', 1)
    setMsg(error ? error.message : 'Saved.')
    qc.invalidateQueries({ queryKey: ['settings'] })
  }
  async function photo(slot: 'hero_photo' | 'family_photo_1' | 'family_photo_2', file?: File) {
    if (!file) return
    const path = `${slot}-${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`
    const up = await supabase.storage.from('site').upload(path, file)
    if (up.error) { setMsg(up.error.message); return }
    save({ [slot]: path })
  }
  return (
    <div>
      <div className="setting">
        <h3 className="section-title">Appearance</h3>
        <label className="lbl">Default theme for visitors
          <select className="field" value={data?.default_theme ?? 'lavender'} onChange={(e) => save({ default_theme: e.target.value })}>
            {THEMES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </label>
      </div>
      <div className="setting">
        <h3 className="section-title">Home page</h3>
        <label className="lbl">Tagline
          <input className="field" defaultValue={data?.tagline} key={data?.tagline} onBlur={(e) => save({ tagline: e.target.value })} />
        </label>
        <label className="lbl">Description (shown over the main photo)
          <textarea className="field" rows={4} defaultValue={data?.about_text ?? ''} key={data?.about_text ?? 'about'} onBlur={(e) => save({ about_text: e.target.value.trim() || null })} />
        </label>
        <PhotoSetting label="Background photo" path={data?.hero_photo} accept={IMG_TYPES} onPick={(f) => photo('hero_photo', f)} />
      </div>
      <div className="setting">
        <h3 className="section-title">Family photos</h3>
        <PhotoSetting label="Family photo 1" path={data?.family_photo_1} accept="image/*" onPick={(f) => photo('family_photo_1', f)} />
        <PhotoSetting label="Family photo 2" path={data?.family_photo_2} accept="image/*" onPick={(f) => photo('family_photo_2', f)} />
      </div>
      {msg && <p role="status" className="msg">{msg}</p>}
    </div>
  )
}
