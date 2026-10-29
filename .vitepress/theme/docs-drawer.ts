export const activeDrawers = new Set<HTMLElement>()

export function applyDrawerPageState(
  activeCount: number,
  shell: { inert: boolean } | null,
  body: { style: { overflow: string } },
): void {
  const open = activeCount > 0
  if (shell) shell.inert = open
  body.style.overflow = open ? 'hidden' : ''
}
