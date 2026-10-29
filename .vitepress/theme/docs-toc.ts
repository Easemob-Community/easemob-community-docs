export interface DocsTocEntry {
  title: string
  link: string
  children?: DocsTocEntry[]
}

export interface DocsTocPosition {
  link: string
  top: number
}

export function resolveActiveTocHash(
  headings: readonly DocsTocPosition[],
  scrollY: number,
  viewportHeight: number,
  bodyHeight: number,
  headerOffset = 134,
): string | null {
  if (!headings.length || scrollY < 1) return null
  if (Math.abs(scrollY + viewportHeight - bodyHeight) < 1)
    return headings[headings.length - 1].link

  let active: string | null = null
  for (const heading of headings) {
    if (heading.top > scrollY + headerOffset + 4) break
    active = heading.link
  }
  return active
}
