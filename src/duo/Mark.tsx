import { forwardRef, type CSSProperties, type ReactNode } from 'react';

/**
 * Jules's mark: a d-pad, with its four arrows cut out. Drawn on a 30 x 30 grid.
 * `part` crops it down the middle, so the two halves can slide apart (see Reel).
 */
const D =
  'M10 0H20V10H30V20H20V30H10V20H0V10H10Z' +
  'M3 15L6.5 12V18Z' + // left arrow
  'M27 15L23.5 12V18Z' + // right arrow
  'M15 3L12 6.5H18Z' + // up arrow
  'M15 27L12 23.5H18Z'; // down arrow

const VIEW = { full: '0 0 30 30', left: '0 0 15 30', right: '15 0 15 30' } as const;

interface Props {
  part?: keyof typeof VIEW;
  outline?: boolean;
  className?: string;
  style?: CSSProperties;
  title?: string;
}

export const Mark = forwardRef<SVGSVGElement, Props>(function Mark({ part = 'full', outline, className, style, title }, ref) {
  return (
    <svg
      ref={ref}
      viewBox={VIEW[part]}
      className={className}
      style={style}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      preserveAspectRatio="xMidYMid meet"
    >
      {outline ? (
        <path d={D} fill="none" stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      ) : (
        <path d={D} fill="currentColor" fillRule="evenodd" />
      )}
    </svg>
  );
});

/** Lines that rise from under a mask when their block (.d-rise) comes on screen. */
export function Lines({ lines, offset = 0 }: { lines: ReactNode[]; offset?: number }) {
  return (
    <>
      {lines.map((line, i) => (
        <span key={i} className="d-line">
          <span style={{ '--i': i + offset } as CSSProperties}>{line}</span>
        </span>
      ))}
    </>
  );
}

/** A paragraph whose words rise one after another. */
export function Words({ text }: { text: string }) {
  const words = text.split(/\s+/);
  return (
    <>
      {words.map((w, i) => (
        <span key={i}>
          <span className="d-word">
            <span style={{ '--i': i } as CSSProperties}>{w}</span>
          </span>{' '}
        </span>
      ))}
    </>
  );
}
