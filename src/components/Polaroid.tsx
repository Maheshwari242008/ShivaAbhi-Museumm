export default function Polaroid({ src, caption, alt }: { src?: string; caption: string; alt?: string }) {
  return (
    <figure className="polaroid m-0 w-full max-w-[300px]">
      <span className="tape" />
      <div className="ph">{src ? <img src={src} alt={alt ?? caption} loading="lazy" /> : 'Photo coming soon'}</div>
      <figcaption className="mt-1 font-hand text-2xl">{caption}</figcaption>
    </figure>
  )
}
