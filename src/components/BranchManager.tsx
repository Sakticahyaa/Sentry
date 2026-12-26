import { useEffect, useRef, useState } from 'react'
import { Trash2, Check, ChevronDown } from 'lucide-react'
import type { BranchRecord } from '../types/task'
import { SidePanel } from './ui/SidePanel'
import { BranchMark, darken } from './ui/BranchMark'

const PRESET_COLORS = [
  '#E74C3C', '#E67E22', '#F39C12', '#C9A84C',
  '#2ECC71', '#1ABC9C', '#26A69A', '#3498DB',
  '#5B6B8A', '#2980B9', '#9B59B6', '#8E44AD',
  '#E91E63', '#795548', '#607D8B', '#111111',
]
const OUTLINE_COLORS = [...PRESET_COLORS, '#FFFFFF']
const same = (a?: string | null, b?: string | null) => !!a && !!b && a.toLowerCase() === b.toLowerCase()

type Updates = Partial<Pick<BranchRecord, 'name' | 'color' | 'outline'>>

interface BranchManagerProps {
  branches: BranchRecord[]
  onAdd: (name: string, color: string, outline?: string | null) => Promise<void>
  onDelete: (id: string, name: string) => Promise<void>
  onEdit: (id: string, updates: Updates) => Promise<void>
  onClose: () => void
}

/** Free colour picker shown as a rainbow swatch. Changes preview live; saves after a short pause. */
function CustomColor({ value, active, onChange, size, ring }: { value: string; active: boolean; onChange: (c: string) => void; size: number; ring?: boolean }) {
  const [draft, setDraft] = useState(value)
  const timer = useRef<number | null>(null)
  useEffect(() => setDraft(value), [value])
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current) }, [])
  const isCustom = active
  return (
    <label
      title="Custom colour"
      className="relative flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
      style={{
        width: size, height: size, borderRadius: 9999, flexShrink: 0,
        background: isCustom
          ? (ring ? '#fff' : draft)
          : 'conic-gradient(#E74C3C, #F39C12, #2ECC71, #3498DB, #9B59B6, #E74C3C)',
        border: isCustom && ring ? `4px solid ${draft}` : undefined,
      }}
    >
      {isCustom && <Check size={size * 0.45} strokeWidth={3} color={ring ? '#111' : '#fff'} />}
      <input
        type="color"
        value={/^#[0-9a-f]{6}$/i.test(draft) ? draft : '#c9a84c'}
        onChange={e => {
          const c = e.target.value
          setDraft(c)
          if (timer.current) window.clearTimeout(timer.current)
          timer.current = window.setTimeout(() => onChange(c), 350)
        }}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer', border: 0, padding: 0 }}
      />
    </label>
  )
}

function FillSwatches({ value, onPick, size = 30 }: { value: string; onPick: (c: string) => void; size?: number }) {
  return (
    <div className="flex flex-wrap gap-2">
      {PRESET_COLORS.map(c => (
        <button
          key={c}
          type="button"
          onClick={() => onPick(c)}
          className="flex items-center justify-center transition-transform hover:scale-105"
          style={{ width: size, height: size, borderRadius: 9999, background: c, color: '#fff' }}
          aria-label={c}
        >
          {same(value, c) && <Check size={size * 0.5} strokeWidth={3} />}
        </button>
      ))}
      <CustomColor value={value} active={!PRESET_COLORS.some(c => same(c, value))} onChange={onPick} size={size} />
    </div>
  )
}

/** Outline picker: "Auto" (darker shade of the fill), presets, or a custom colour */
function OutlineSwatches({ fill, value, onPick, size = 30 }: { fill: string; value: string | null | undefined; onPick: (c: string | null) => void; size?: number }) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => onPick(null)}
        className="flex items-center justify-center text-[10px] font-bold transition-transform hover:scale-105"
        style={{ height: size, padding: '0 10px', borderRadius: 9999, border: `2px solid ${darken(fill)}`, color: '#111', outline: !value ? '2px solid #111' : undefined, outlineOffset: 2 }}
      >
        AUTO
      </button>
      {OUTLINE_COLORS.map(c => (
        <button
          key={c}
          type="button"
          onClick={() => onPick(c)}
          className="flex items-center justify-center transition-transform hover:scale-105"
          style={{ width: size, height: size, borderRadius: 9999, background: '#fff', border: `4px solid ${c}`, boxShadow: c === '#FFFFFF' ? 'inset 0 0 0 1px #ddd, 0 0 0 1px #ddd' : undefined }}
          aria-label={`Outline ${c}`}
        >
          {same(value, c) && <Check size={size * 0.45} strokeWidth={3} color="#111" />}
        </button>
      ))}
      <CustomColor value={value ?? darken(fill)} active={!!value && !OUTLINE_COLORS.some(c => same(c, value))} onChange={onPick} size={size} ring />
    </div>
  )
}

const errText = (e: unknown) => {
  const m = (e as { message?: string })?.message ?? String(e)
  if (/outline/i.test(m) && /column|schema/i.test(m)) return 'Outline needs the new database column. Run the SQL: alter table branches add column if not exists outline text;'
  return `Couldn't save: ${m}`
}

export function BranchManager({ branches, onAdd, onDelete, onEdit, onClose }: BranchManagerProps) {
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState('#C9A84C')
  const [newOutline, setNewOutline] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const save = async (id: string, updates: Updates) => {
    setError(null)
    try { await onEdit(id, updates) } catch (e) { setError(errText(e)) }
  }

  const handleAdd = async () => {
    if (!newName.trim()) return
    setAdding(true); setError(null)
    try { await onAdd(newName.trim(), newColor, newOutline); setNewName(''); setNewOutline(null) }
    catch (e) { setError(errText(e)) }
    finally { setAdding(false) }
  }

  return (
    <SidePanel
      title="BRANCHES"
      subtitle={`${branches.length} branch${branches.length !== 1 ? 'es' : ''} · tap one to change its colours`}
      onClose={onClose}
      width={380}
      footer={
        <div className="px-5 py-4 space-y-3">
          <div className="section-label">New branch</div>
          <div className="flex items-center gap-2" style={{ height: 44 }}>
            <BranchMark color={newColor} outline={newOutline} size="bar-lg" />
            <input
              className="input"
              placeholder="Branch name"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleAdd() }}
            />
          </div>
          <div className="section-label" style={{ fontSize: 10 }}>Fill</div>
          <FillSwatches value={newColor} onPick={setNewColor} size={26} />
          <div className="section-label" style={{ fontSize: 10 }}>Outline</div>
          <OutlineSwatches fill={newColor} value={newOutline} onPick={setNewOutline} size={26} />
          <button onClick={handleAdd} disabled={!newName.trim() || adding} className="btn-dark w-full justify-center display" style={{ height: 44, fontSize: 18 }}>
            {adding ? 'ADDING…' : 'ADD BRANCH'}
          </button>
        </div>
      }
    >
      {error && (
        <div className="mx-5 mt-4 px-3 py-2 text-xs rounded-md" style={{ background: '#fdecea', color: '#b42318' }}>{error}</div>
      )}
      {branches.map(b => {
        const open = openId === b.id
        return (
          <div key={b.id} style={{ borderBottom: '1px solid var(--border)' }}>
            <div className="flex items-stretch gap-3 pl-5 pr-3" style={{ height: 60 }}>
              <button
                type="button"
                onClick={() => setOpenId(open ? null : b.id)}
                className="flex-1 min-w-0 flex items-stretch gap-3 text-left"
                title="Change colours"
              >
                <BranchMark color={b.color} outline={b.outline} size="bar-lg" />
                <span className="display flex-1 truncate self-center" style={{ fontSize: 24 }}>{b.name}</span>
                <ChevronDown size={18} className="self-center" style={{ color: 'var(--muted)', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
              </button>
              <div className="flex items-center gap-1">
                {confirmId === b.id ? (
                  <>
                    <button className="btn-ghost text-xs" onClick={() => setConfirmId(null)}>Cancel</button>
                    <button className="btn text-white text-xs" style={{ background: '#dc2626' }} onClick={() => { setConfirmId(null); onDelete(b.id, b.name) }}>Delete</button>
                  </>
                ) : (
                  <button onClick={() => setConfirmId(b.id)} className="btn-danger p-2" title="Delete branch"><Trash2 size={15} /></button>
                )}
              </div>
            </div>
            {confirmId === b.id && (
              <p className="px-5 pb-3 text-xs" style={{ color: 'var(--muted)' }}>Its to-dos stay, but lose their branch.</p>
            )}
            {open && (
              <div className="px-5 pb-4 space-y-2">
                <div className="section-label" style={{ fontSize: 10 }}>Fill</div>
                <FillSwatches value={b.color} onPick={c => save(b.id, { color: c })} />
                <div className="section-label pt-1" style={{ fontSize: 10 }}>Outline</div>
                <OutlineSwatches fill={b.color} value={b.outline} onPick={c => save(b.id, { outline: c })} />
              </div>
            )}
          </div>
        )
      })}
      {branches.length === 0 && <p className="text-sm text-center py-16" style={{ color: 'var(--muted)' }}>No branches yet.</p>}
    </SidePanel>
  )
}
