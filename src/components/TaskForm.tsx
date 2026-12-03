import { useState } from 'react'
import { addDays, format } from 'date-fns'
import type { Task, TaskInsert } from '../types/task'
import { useBranchList } from '../hooks/useBranches'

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

  const set = <K extends keyof TaskInsert>(key: K, value: TaskInsert[K] | null) =>
    setForm(prev => ({ ...prev, [key]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title?.trim()) return
    setSubmitting(true)
    try { await onSubmit(form) }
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
          <button type="button" className={`chip ${d === today ? 'on' : ''}`} onClick={() => set('assigned_date', today)}>Today</button>
          <button type="button" className={`chip ${d === tomorrow ? 'on' : ''}`} onClick={() => set('assigned_date', tomorrow)}>Tomorrow</button>
          <button type="button" className={`chip ${d === null ? 'on' : ''}`} onClick={() => set('assigned_date', null)}>No date</button>
          <label className={`chip relative overflow-hidden ${custom ? 'on' : ''}`}>
            {custom ? format(new Date(d + 'T00:00:00'), 'd MMM yyyy') : 'Pick date'}
            <input
              type="date"
              value={d ?? ''}
              onChange={e => set('assigned_date', e.target.value || null)}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </label>
        </div>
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
              <span style={{ width: 8, height: 8, borderRadius: 9999, background: b.color }} />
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
