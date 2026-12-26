import { useContext } from 'react'
import { BranchesContext } from '../../hooks/useBranches'

/** Darker shade of a hex colour, used as the default outline */
export function darken(hex: string, amount = 0.35): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return hex
  const n = parseInt(m[1], 16)
  const ch = (v: number) => Math.round(v * (1 - amount)).toString(16).padStart(2, '0')
  return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`
}

export const outlineOf = (color: string, outline?: string | null) => outline || darken(color)

const SIZES = {
  xs: { w: 5, h: 11, r: 2, b: 1.5 },
  sm: { w: 7, h: 15, r: 3, b: 2 },
  md: { w: 9, h: 19, r: 3, b: 2 },
  lg: { w: 12, h: 24, r: 4, b: 2.5 },
  xl: { w: 16, h: 30, r: 5, b: 3 },
} as const
export type MarkSize = keyof typeof SIZES

/** Tall rounded rectangle marking a branch: fill = branch colour, border = its outline colour */
export function BranchMark({ color, outline, size = 'sm', title }: { color: string; outline?: string | null; size?: MarkSize; title?: string }) {
  const s = SIZES[size]
  return (
    <span
      title={title}
      aria-hidden={title ? undefined : true}
      style={{
        display: 'inline-block', flexShrink: 0, boxSizing: 'border-box',
        width: s.w, height: s.h, borderRadius: s.r,
        background: color, border: `${s.b}px solid ${outlineOf(color, outline)}`,
      }}
    />
  )
}

/** Same mark, looked up by branch name */
export function BranchTag({ name, size = 'sm', title }: { name: string | null; size?: MarkSize; title?: string }) {
  const { branches, getColor } = useContext(BranchesContext)
  const b = name ? branches.find(x => x.name === name) : undefined
  return <BranchMark color={b?.color ?? getColor(name)} outline={b?.outline} size={size} title={title} />
}
