import { useState } from 'react'
import { Trash2, Check } from 'lucide-react'
import type { BranchRecord } from '../types/task'
import { SidePanel } from './ui/SidePanel'
import { BranchMark, darken } from './ui/BranchMark'

const PRESET_COLORS = [
  '#E74C3C', '#E67E22', '#F39C12', '#C9A84C',
  '#2ECC71', '#1ABC9C', '#26A69A', '#3498DB',
  '#5B6B8A', '#2980B9', '#9B59B6', '#8E44AD',
  '#E91E63', '#795548', '#607D8B', '#111111',
]

interface BranchManagerProps {
  branches: BranchRecord[]
  onAdd: (name: string, color: string, outline?: string | null) => Promise<void>
  onDelete: (id: string, name: string) => Promise<void>
  onEdit: (id: string, updates: Partial<Pick<BranchRecord, 'name' | 'color' | 'outline'>>) => Promise<void>
  onClose: () => void
}

function Swatches({ value, onPick, size = 30 }: { value: string; onPick: (c: string) => void; size?: number }) {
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
          {value === c && <Check size={size * 0.5} strokeWidth={3} />}
        </button>
      ))}
    </div>
  )
}

const OUTLINE_COLORS = [...PRESET_COLORS, '#FFFFFF']

/** Outline picker: "Auto" (darker shade of the fill) or any preset */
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
          {value?.toLowerCase() === c.toLowerCase() && <Check size={size * 0.45} strokeWidth={3} color="#111" />}
        </button>
      ))}
    </div>
  )
}

export function BranchManager({ branches, onAdd, onDelete, onEdit, onClose }: BranchManagerProps) {
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState('#C9A84C')
  const [newOutline, setNewOutline] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const handleAdd = async () => {
    if (!newName.trim()) return
    setAdding(true)
    try { await onAdd(newName.trim(), newColor, newOutline); setNewName(''); setNewOutline(null) }
    finally { setAdding(false) }
  }

  return (
    <SidePanel
      title="BRANCHES"
      subtitle={`${branches.length} branch${branches.length !== 1 ? 'es' : ''}`}
      onClose={onClose}
      width={380}
      footer={
        <div className="px-5 py-4 space-y-3">
          <div className="section-label">New branch</div>
          <div className="flex items-center gap-2">
            <BranchMark color={newColor} outline={newOutline} size="lg" />
            <input
              className="input"
              placeholder="Branch name"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleAdd() }}
            />
          </div>
          <div className="section-label" style={{ fontSize: 10 }}>Fill</div>
          <Swatches value={newColor} onPick={setNewColor} size={26} />
          <div className="section-label" style={{ fontSize: 10 }}>Outline</div>
          <OutlineSwatches fill={newColor} value={newOutline} onPick={setNewOutline} size={26} />
          <button onClick={handleAdd} disabled={!newName.trim() || adding} className="btn-dark w-full justify-center display" style={{ height: 44, fontSize: 18 }}>
            {adding ? 'ADDING…' : 'ADD BRANCH'}
          </button>
        </div>
      }
    >
      {branches.map(b => (
        <div key={b.id} style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="flex items-center gap-3 px-5" style={{ minHeight: 60 }}>
            <button
              onClick={() => setOpenId(openId === b.id ? null : b.id)}
              className="flex items-center justify-center"
              style={{ width: 28, height: 40, flexShrink: 0 }}
              title="Change fill / outline"
            >
              <BranchMark color={b.color} outline={b.outline} size="xl" />
            </button>
            <span className="display flex-1" style={{ fontSize: 24 }}>{b.name}</span>
            {confirmId === b.id ? (
              <div className="flex items-center gap-1">
                <button className="btn-ghost text-xs" onClick={() => setConfirmId(null)}>Cancel</button>
                <button className="btn text-white text-xs" style={{ background: '#dc2626' }} onClick={() => { setConfirmId(null); onDelete(b.id, b.name) }}>Delete</button>
              </div>
            ) : (
              <button onClick={() => setConfirmId(b.id)} className="btn-danger p-2" title="Delete branch"><Trash2 size={15} /></button>
            )}
          </div>
          {confirmId === b.id && (
            <p className="px-5 pb-3 text-xs" style={{ color: 'var(--muted)' }}>Its to-dos stay, but lose their branch.</p>
          )}
          {openId === b.id && (
            <div className="px-5 pb-4 space-y-2">
              <div className="section-label" style={{ fontSize: 10 }}>Fill</div>
              <Swatches value={b.color} onPick={c => onEdit(b.id, { color: c })} />
              <div className="section-label pt-1" style={{ fontSize: 10 }}>Outline</div>
              <OutlineSwatches fill={b.color} value={b.outline} onPick={c => onEdit(b.id, { outline: c })} />
            </div>
          )}
        </div>
      ))}
      {branches.length === 0 && <p className="text-sm text-center py-16" style={{ color: 'var(--muted)' }}>No branches yet.</p>}
    </SidePanel>
  )
}
