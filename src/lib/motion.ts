function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Duration for a transition: 0 when the system asks for reduced motion. */
export function dur(ms: number): number {
  return prefersReducedMotion() ? 0 : ms;
}
