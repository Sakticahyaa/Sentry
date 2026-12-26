import { useState } from 'react'
import { X, Check, Trash2 } from 'lucide-react'
import { addDays, format } from 'date-fns'
import { MonthPicker } from '../ui/MonthPicker'
import type { Task, TaskInsert } from '../../types/task'
import { useBranchList } from '../../hooks/useBranches'
import { BranchMark } from '../ui/BranchMark'

interface Props {
  task: Task
  onSave: (updates: Partial<TaskInsert>) => Promise<void>
  onDelete: () => Promise<void>
  onClose: () => void
}

const ymd = (d: Date) => format(d, 'yyyy-MM-dd')

export function MobileTaskSheet({ task, onSave, onDelete, onClose }: Props) {
  const branches = useBranchList()
  const [title, setTitle]   = useState(task.title)
  const [branch, setBranch] = useState<string | null>(task.branch)
  const [date, setDate]     = useState<string | null>(task.assigned_date)
  const [notes, setNotes]   = useState(task.notes ?? '')
  const [confirmDel, setConfirmDel] = useState(false)
  const [saving, setSaving] = useState(false)
  const [picking, setPicking] = useState(false)
  const [due, setDue] = useState<string | null>(task.due_date ?? null)
  const [pickingDue, setPickingDue] = useState(false)

  const today = ymd(new Date())
  const tomorrow = ymd(addDays(new Date(), 1))

  const save = async () => {
    if (!title.trim() || saving) return
    setSaving(true)
    try {
      const changedDue = (due ?? null) !== (task.due_date ?? null)
      await onSave({ title: title.trim(), branch, assigned_date: date, notes: notes.trim() || null, ...(changedDue ? { due_date: due } : {}) })
      onClose()
    } finally { setSaving(false) }
  }

  return (
    <div className="m-screen m-sheet">
      <header className="m-sheet-head">
        <button onClick={onClose} aria-label="Close"><X size={26} /></button>
        <h1 className="m-display">EDIT TO-DO</h1>
        <button onClick={save} aria-label="Save"><Check size={26} /></button>
      </header>

      <div className="m-sheet-body">
        <textarea
          className="m-sheet-title"
          value={title}
          rows={2}
          onChange={e => setTitle(e.target.value)}
          placeholder="To-do"
        />

        <div className="m-section-label">WHEN</div>
        <div className="m-chips">
          <button className={`m-chip ${date === today ? 'on' : ''}`} onClick={() => { setDate(today); setPicking(false) }}>Today</button>
          <button className={`m-chip ${date === tomorrow ? 'on' : ''}`} onClick={() => { setDate(tomorrow); setPicking(false) }}>Tomorrow</button>
          <button className={`m-chip ${date === null ? 'on' : ''}`} onClick={() => { setDate(null); setPicking(false) }}>No date</button>
          <button
            type="button"
            className={`m-chip ${picking || (date && date !== today && date !== tomorrow) ? 'on' : ''}`}
            onClick={() => setPicking(v => !v)}
          >
            {date && date !== today && date !== tomorrow ? format(new Date(date + 'T00:00:00'), 'd MMM yyyy') : 'Pick date'}
          </button>
        </div>
        {picking && <MonthPicker value={date} onPick={d => { setDate(d); setPicking(false) }} />}

        <div className="m-section-label">EXPECTED DONE · OPTIONAL</div>
        <div className="m-chips">
          <button className={`m-chip ${due === null ? 'on' : ''}`} onClick={() => { setDue(null); setPickingDue(false) }}>None</button>
          <button className={`m-chip ${due || pickingDue ? 'on' : ''}`} onClick={() => setPickingDue(v => !v)}>
            {due ? format(new Date(due + 'T00:00:00'), 'd MMM yyyy') : 'Pick date'}
          </button>
        </div>
        {pickingDue && <MonthPicker value={due} onPick={d => { setDue(d); setPickingDue(false) }} />}

        <div className="m-section-label">BRANCH</div>
        <div className="m-chips">
          <button className={`m-chip ${branch === null ? 'on' : ''}`} onClick={() => setBranch(null)}>None</button>
          {branches.map(b => (
            <button
              key={b.id}
              className={`m-chip ${branch === b.name ? 'on' : ''}`}
              onClick={() => setBranch(b.name)}
            >
              <BranchMark color={b.color} outline={b.outline} size="xs" />
              {b.name}
            </button>
          ))}
        </div>

        <div className="m-section-label">NOTES</div>
        <textarea
          className="m-sheet-notes"
          rows={5}
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Add notes…"
        />

        <div style={{ padding: '24px 20px 40px' }}>
          {confirmDel ? (
            <div className="m-del-confirm">
              <span>Delete this to-do?</span>
              <button onClick={() => setConfirmDel(false)}>Cancel</button>
              <button className="danger" onClick={async () => { await onDelete(); onClose() }}>Delete</button>
            </div>
          ) : (
            <button className="m-del" onClick={() => setConfirmDel(true)}>
              <Trash2 size={16} /> Delete to-do
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
