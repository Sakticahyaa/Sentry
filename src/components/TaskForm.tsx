import { useState } from 'react'
import { addDays, format } from 'date-fns'
import type { Task, TaskInsert } from '../types/task'
import { useBranchList } from '../hooks/useBranches'
import { BranchMark } from './ui/BranchMark'
import { MonthPicker } from './ui/MonthPicker'

interface TaskFormProps {
  initial?: Partial<Task>
  onSubmit: (data: Partial<TaskInsert>) => Promise<void>
  onCancel: () => void
  submitLabel?: string
  onDelete?: () => void
}

const ymd = (d: Date) => format(d, 'yyyy-MM-dd')

export function TaskForm({ initial, onSubmit, onCancel, submitLabel = 'Save', onDelete }: TaskFormProps) {
  const branches = useBranchList()
  const [form, setForm] = useState<Partial<TaskInsert>>({
    title:         initial?.title         ?? '',
    branch:        initial?.branch        ?? null,
    notes:         initial?.notes         ?? '',
    assigned_date: initial?.assigned_date ?? null,
    status:        initial?.status        ?? 'Not Yet',
  })
  const [submitting, setSubmitting] = useState(false)
  const [picking, setPicking] = useState(false)
  const [due, setDue] = useState<string | null>(initial?.due_date ?? null)
  const [pickingDue, setPickingDue] = useState(false)

  const set = <K extends keyof TaskInsert>(key: K, value: TaskInsert[K] | null) =>
    setForm(prev => ({ ...prev, [key]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title?.trim()) return
    setSubmitting(true)
    // Only send due_date when it changed, so saving works even before the column exists
    const changedDue = (due ?? null) !== (initial?.due_date ?? null)
    try { await onSubmit(changedDue ? { ...form, due_date: due } : form) }
    finally { setSubmitting(false) }
  }

  const today = ymd(new Date())
  const tomorrow = ymd(addDays(new Date(), 1))
  const d = form.assigned_date ?? null
  const custom = d && d !== today && d !== tomorrow

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="label">To-do</label>
        <input
          className="input"
          style={{ fontSize: 16 }}
          placeholder="What needs doing?"
          value={form.title ?? ''}
          onChange={e => set('title', e.target.value)}
          required
          autoFocus
        />
      </div>

      <div>
        <label className="label">When</label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`chip ${d === today ? 'on' : ''}`} onClick={() => { set('assigned_date', today); setPicking(false) }}>Today</button>
          <button type="button" className={`chip ${d === tomorrow ? 'on' : ''}`} onClick={() => { set('assigned_date', tomorrow); setPicking(false) }}>Tomorrow</button>
          <button type="button" className={`chip ${d === null ? 'on' : ''}`} onClick={() => { set('assigned_date', null); setPicking(false) }}>No date</button>
          <button type="button" className={`chip ${custom || picking ? 'on' : ''}`} onClick={() => setPicking(v => !v)}>
            {custom ? format(new Date(d + 'T00:00:00'), 'd MMM yyyy') : 'Pick date'}
          </button>
        </div>
        {picking && (
          <div className="mt-2 cal-flat" style={{ maxWidth: 340 }}>
            <MonthPicker value={d ?? null} onPick={v => { set('assigned_date', v); setPicking(false) }} />
          </div>
        )}
      </div>

      <div>
        <label className="label">Expected done <span style={{ textTransform: 'none', fontWeight: 400, letterSpacing: 0 }}>(optional)</span></label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`chip ${due === null ? 'on' : ''}`} onClick={() => { setDue(null); setPickingDue(false) }}>None</button>
          <button type="button" className={`chip ${due || pickingDue ? 'on' : ''}`} onClick={() => setPickingDue(v => !v)}>
            {due ? format(new Date(due + 'T00:00:00'), 'd MMM yyyy') : 'Pick date'}
          </button>
        </div>
        {pickingDue && (
          <div className="mt-2 cal-flat" style={{ maxWidth: 340 }}>
            <MonthPicker value={due} onPick={v => { setDue(v); setPickingDue(false) }} />
          </div>
        )}
      </div>

      <div>
        <label className="label">Branch</label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`chip ${form.branch === null ? 'on' : ''}`} onClick={() => set('branch', null)}>None</button>
          {branches.map(b => (
            <button
              key={b.id}
              type="button"
              className={`chip ${form.branch === b.name ? 'on' : ''}`}
              onClick={() => set('branch', b.name)}
            >
              <BranchMark color={b.color} outline={b.outline} size="xs" />
              {b.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label">Notes</label>
        <textarea
          className="input resize-none"
          rows={3}
          placeholder="Add notes…"
          value={form.notes ?? ''}
          onChange={e => set('notes', e.target.value || null)}
        />
      </div>

      <div className="flex items-center gap-2 pt-2">
        {onDelete && (
          <button type="button" className="btn-danger mr-auto" onClick={onDelete}>Delete</button>
        )}
        <button type="button" className="btn-ghost ml-auto" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary px-5" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
