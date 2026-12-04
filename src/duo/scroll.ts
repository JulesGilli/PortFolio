import { useEffect, useRef, type RefObject } from 'react';

/**
 * One scroll listener for the whole page. A registered section gets its progress (0..1):
 * - 'pin': through a tall section whose child is sticky (0 = top reaches the top of the viewport,
 *   1 = bottom reaches the bottom of the viewport);
 * - 'pass': from its top entering at the bottom of the viewport to its bottom leaving at the top.
 */
type Mode = 'pin' | 'pass';
interface Item {
  el: HTMLElement;
  cb: { current: (p: number) => void };
  mode: Mode;
}

const items = new Set<Item>();
let queued = false;

function measure() {
  queued = false;
  const vh = window.innerHeight;
  items.forEach(({ el, cb, mode }) => {
    const r = el.getBoundingClientRect();
    let p: number;
    if (mode === 'pin') {
      const range = r.height - vh;
      p = range > 0 ? -r.top / range : r.top <= 0 ? 1 : 0;
    } else {
      p = (vh - r.top) / (vh + r.height);
    }
    cb.current(Math.min(1, Math.max(0, p)));
  });
}

function request() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(measure);
}

export function useScrollProgress(ref: RefObject<HTMLElement>, onProgress: (p: number) => void, mode: Mode = 'pin') {
  const cb = useRef(onProgress);
  cb.current = onProgress;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const item: Item = { el, cb, mode };
    items.add(item);
    if (items.size === 1) {
      window.addEventListener('scroll', request, { passive: true });
      window.addEventListener('resize', request);
    }
    request();
    return () => {
      items.delete(item);
      if (!items.size) {
        window.removeEventListener('scroll', request);
        window.removeEventListener('resize', request);
      }
    };
  }, [ref, mode]);
}

/** Adds .is-in once the element is on screen (line and word reveals, drawn marks). */
export function useReveal(ref: RefObject<HTMLElement | SVGSVGElement>, threshold = 0.25) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.classList.add('is-in');
          io.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -8% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, threshold]);
}

/** When the section covers the middle of the viewport, the page takes its tone (the paper fades). */
export function useTone(ref: RefObject<HTMLElement>, tone: 'light' | 'dark') {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) document.documentElement.dataset.tone = tone;
      },
      { rootMargin: '-50% 0px -50% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, tone]);
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** 0 before a, 1 after b, eased in between. */
export function step(a: number, b: number, v: number) {
  const x = clamp01((v - a) / (b - a));
  return x * x * (3 - 2 * x);
}
