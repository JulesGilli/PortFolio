/**
 * The two marks that phones turn into emoji when written as characters (▶ and ↗): drawn instead, in the colour and
 * size of the text around them. No emoji anywhere on the site.
 */
const PATHS = {
  // play: a solid triangle
  play: <path d="M2 1.2 9 5 2 8.8Z" fill="currentColor" />,
  // leaves the site: an arrow up and to the right
  out: <path d="M2.4 7.6 7.4 2.6M3.2 2.6h4.2v4.2" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="square" />,
};

export function Glyph({ name, className = '' }: { name: keyof typeof PATHS; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 10 10" className={`inline-block h-[0.72em] w-[0.72em] align-[-0.04em] ${className}`}>
      {PATHS[name]}
    </svg>
  );
}
