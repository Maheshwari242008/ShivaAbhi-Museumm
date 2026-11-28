type Props = { src?: string; caption: string; alt?: string; date?: string | null; className?: string; fullPhoto?: boolean }

/** fullPhoto: show the whole picture at its own shape instead of cropping it to a 4:3 frame. */
export default function Polaroid({ src, caption, alt, date, className = 'max-w-[300px]', fullPhoto = false }: Props) {
  return (
    <figure className={`polaroid m-0 w-full ${className}`}>
      <span className="tape" />
      <div className={`ph ${fullPhoto && src ? 'ph-natural' : ''}`}>{src ? <img src={src} alt={alt ?? caption} loading="lazy" /> : 'Photo coming soon'}</div>
      <figcaption className="mt-1 font-hand text-2xl">{caption}</figcaption>
      {date && <small className="block text-muted">{date}</small>}
    </figure>
  )
}