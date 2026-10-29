export const activeDrawers = new Set<HTMLElement>()

export function shouldFinishDrawerClose(
  phase: 'opening' | 'open' | 'closing',
  ratio: number,
  threshold: number,
  requestedOpen: boolean,
): boolean {
  if (ratio >= threshold) return false
  return phase === 'closing' || phase === 'open' || !requestedOpen
}

export function applyDrawerPageState(
  activeCount: number,
  shell: { inert: boolean } | null,
  body: { style: { overflow: string } },
): void {
  const open = activeCount > 0
  if (shell) shell.inert = open
  body.style.overflow = open ? 'hidden' : ''
}
