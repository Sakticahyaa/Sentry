import { useState } from 'react'
import { X, Check, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import {
  addDays, addMonths, format, startOfMonth, startOfWeek, isSameMonth, isToday,
} from 'date-fns'
import type { Task, TaskInsert } from '../../types/task'
import { useBranchList } from '../../hooks/useBranches'

interface Props {
  task: Task
  onSave: (updates: Partial<TaskInsert>) => Promise<void>
  onDelete: () => Promise<void>
  onClose: () => void
}

const ymd = (d: Date) => format(d, 'yyyy-MM-dd')

/** In-app month calendar: the native date picker doesn't open reliably in the installed app */
function MonthPicker({ value, onPick }: { value: string | null; onPick: (d: string) => void }) {
  const [month, setMonth] = useState(() => startOfMonth(value ? new Date(value + 'T00:00:00') : new Date()))
  const first = startOfWeek(month, { weekStartsOn: 1 })
  const cells = Array.from({ length: 42 }, (_, i) => addDays(first, i))
  const weeks = cells[35] && isSameMonth(cells[35], month) ? 6 : 5
  return (
    <div className="m-cal">
      <div className="m-cal-head">
        <button type="button" onClick={() => setMonth(m => addMonths(m, -1))} aria-label="Previous month"><ChevronLeft size={22} /></button>
        <span className="m-display">{format(month, 'MMMM yyyy').toUpperCase()}</span>
        <button type="button" onClick={() => setMonth(m => addMonths(m, 1))} aria-label="Next month"><ChevronRight size={22} /></button>
      </div>
      <div className="m-cal-grid">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="m-cal-dow">{d}</span>)}
        {cells.slice(0, weeks * 7).map(d => {
          const key = ymd(d)
          return (
            <button
              type="button"
              key={key}
              className={`m-cal-day ${isSameMonth(d, month) ? '' : 'out'} ${isToday(d) ? 'today' : ''} ${key === value ? 'on' : ''}`}
              onClick={() => onPick(key)}
            >
              {format(d, 'd')}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function MobileTaskSheet({ task, onSave, onDelete, onClose }: Props) {
  const branches = useBranchList()
  const [title, setTitle]   = useState(task.title)
  const [branch, setBranch] = useState<string | null>(task.branch)
  const [date, setDate]     = useState<string | null>(task.assigned_date)
  const [notes, setNotes]   = useState(task.notes ?? '')
  const [confirmDel, setConfirmDel] = useState(false)
  const [saving, setSaving] = useState(false)
  const [picking, setPicking] = useState(false)

  const today = ymd(new Date())
  const tomorrow = ymd(addDays(new Date(), 1))

  const save = async () => {
    if (!title.trim() || saving) return
    setSaving(true)
    try {
      await onSave({ title: title.trim(), branch, assigned_date: date, notes: notes.trim() || null })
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

        <div className="m-section-label">BRANCH</div>
        <div className="m-chips">
          <button className={`m-chip ${branch === null ? 'on' : ''}`} onClick={() => setBranch(null)}>None</button>
          {branches.map(b => (
            <button
              key={b.id}
              className={`m-chip ${branch === b.name ? 'on' : ''}`}
              onClick={() => setBranch(b.name)}
            >
              <span className="m-dot" style={{ background: b.color }} />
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
