const ICONS = ['♥', '✦', '✿', '★', '❀', '♡']
const COLORS = ['var(--accent)', 'var(--a2)', '#ffffff']

/** Small moving icons that fill the empty space under a shorter photo. */
export default function GapIcons({ seed }: { seed: number }) {
  return (
    <div className="filler" aria-hidden="true">
      {Array.from({ length: 5 }, (_, k) => {
        const n = seed * 5 + k
        return (
          <span
            key={k}
            style={{
              left: `${((n * 29 + 8) % 80) + 4}%`,
              top: `${k * 20 + 4}%`,
              fontSize: `${18 + ((n * 7) % 14)}px`,
              color: COLORS[n % 3],
              animationDuration: `${4 + (n % 4)}s`,
              animationDelay: `-${(n * 1.3) % 5}s`,
            }}
          >
            {ICONS[n % 6]}
          </span>
        )
      })}
    </div>
  )
}