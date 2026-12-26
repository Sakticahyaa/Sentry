import { useState } from 'react'
import { format, addDays } from 'date-fns'
import { ChevronDown } from 'lucide-react'
import { DndContext } from '@dnd-kit/core'
import { SortableContext } from '@dnd-kit/sortable'
import type { Task, BranchRecord } from '../../types/task'
import { MobileTaskRow } from './MobileTaskRow'
import { BranchMark } from '../ui/BranchMark'

type Mode = 'board' | 'branches'
type Col = 'backlog' | 'upcoming' | 'today' | 'done'

const COLS: { key: Col; label: string }[] = [
  { key: 'today',    label: 'TODAY' },
  { key: 'upcoming', label: 'UPCOMING' },
  { key: 'backlog',  label: 'BACKLOG' },
  { key: 'done',     label: 'DONE' },
]

interface Props {
  tasks: Task[]
  branches: BranchRecord[]
  onToggleDone: (t: Task) => void
  onOpen: (t: Task) => void
  onEdit: (id: string, updates: Partial<Task>) => Promise<void>
}

const ymd = (d: Date) => format(d, 'yyyy-MM-dd')
const shortDate = (d: string) => format(new Date(d + 'T00:00:00'), 'EEE d MMM')

function RowList({ tasks, onToggleDone, onOpen, metaFor, swipe }: {
  tasks: Task[]
  onToggleDone: (t: Task) => void
  onOpen: (t: Task) => void
  metaFor?: (t: Task) => string | undefined
  swipe?: { label: string; fn: (t: Task) => void }
}) {
  if (tasks.length === 0) return <div className="m-empty">Nothing here.</div>
  return (
    <DndContext>
      <SortableContext items={tasks.map(t => t.id)}>
        {tasks.map(t => (
          <MobileTaskRow
            key={t.id}
            task={t}
            noDrag
            meta={metaFor?.(t)}
            onToggleDone={onToggleDone}
            onOpen={onOpen}
            onSwipeRight={swipe?.fn}
            swipeLabel={swipe?.label}
          />
        ))}
      </SortableContext>
    </DndContext>
  )
}

export function MobileControl({ tasks, branches, onToggleDone, onOpen, onEdit }: Props) {
  const [mode, setMode] = useState<Mode>('board')
  const [col, setCol] = useState<Col>('today')
  const [filter, setFilter] = useState<string | null>(null)
  const [open, setOpen] = useState<Set<string>>(new Set())

  const today = ymd(new Date())
  const tomorrow = ymd(addDays(new Date(), 1))
  const filtered = filter ? tasks.filter(t => t.branch === filter) : tasks

  const colTasks = (k: Col): Task[] => {
    if (k === 'backlog')  return filtered.filter(t => !t.assigned_date && t.status !== 'Done').sort((a, b) => (a.branch ?? '').localeCompare(b.branch ?? '') || a.order - b.order)
    if (k === 'upcoming') return filtered.filter(t => t.assigned_date && t.assigned_date > today && t.status !== 'Done').sort((a, b) => a.assigned_date!.localeCompare(b.assigned_date!) || a.order - b.order)
    if (k === 'today')    return filtered.filter(t => t.assigned_date === today && t.status !== 'Done').sort((a, b) => a.order - b.order)
    return filtered.filter(t => t.status === 'Done').sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  }

  const swipeFor = (k: Col) =>
    k === 'today'    ? { label: 'Tomorrow', fn: (t: Task) => { onEdit(t.id, { assigned_date: tomorrow }) } } :
    k === 'upcoming' || k === 'backlog' ? { label: 'Today', fn: (t: Task) => { onEdit(t.id, { assigned_date: today }) } } :
    undefined

  const toggleOpen = (name: string) => setOpen(prev => {
    const n = new Set(prev)
    if (n.has(name)) n.delete(name); else n.add(name)
    return n
  })

  return (
    <div className="m-scroll">
      <h1 className="m-display m-page-title">CONTROL</h1>

      {/* Mode switch */}
      <div className="m-seg">
        <button className={mode === 'board' ? 'on' : ''} onClick={() => setMode('board')}>BOARD</button>
        <button className={mode === 'branches' ? 'on' : ''} onClick={() => setMode('branches')}>BRANCHES</button>
      </div>

      {mode === 'board' && (
        <>
          {/* Branch filter */}
          <div className="m-chips m-chips-scroll">
            <button className={`m-chip ${filter === null ? 'on' : ''}`} onClick={() => setFilter(null)}>All</button>
            {branches.map(b => (
              <button key={b.id} className={`m-chip ${filter === b.name ? 'on' : ''}`} onClick={() => setFilter(b.name)}>
                <BranchMark color={b.color} outline={b.outline} size="xs" />{b.name}
              </button>
            ))}
          </div>

          {/* Column tabs */}
          <div className="m-coltabs">
            {COLS.map(c => (
              <button key={c.key} className={col === c.key ? 'on' : ''} onClick={() => setCol(c.key)}>
                <span className="m-display">{c.label}</span>
                <span className="m-coltab-count">{colTasks(c.key).length}</span>
              </button>
            ))}
          </div>

          <RowList
            tasks={colTasks(col)}
            onToggleDone={onToggleDone}
            onOpen={onOpen}
            swipe={swipeFor(col)}
            metaFor={col === 'upcoming' ? t => shortDate(t.assigned_date!) :
                     col === 'done' ? t => t.assigned_date ? shortDate(t.assigned_date) : undefined : undefined}
          />
        </>
      )}

      {mode === 'branches' && (
        <div>
          {branches.map(b => {
            const all = tasks.filter(t => t.branch === b.name)
            const done = all.filter(t => t.status === 'Done').length
            const pct = all.length ? Math.round((done / all.length) * 100) : 0
            const pending = all
              .filter(t => t.status !== 'Done')
              .sort((x, y) => (x.assigned_date ?? '9999').localeCompare(y.assigned_date ?? '9999') || x.order - y.order)
            const isOpen = open.has(b.name)
            return (
              <div key={b.id} className="m-branch-card">
                <button className="m-branch-head" onClick={() => toggleOpen(b.name)}>
                  <BranchMark color={b.color} outline={b.outline} size="bar" />
                  <span className="m-display m-branch-name">{b.name.toUpperCase()}</span>
                  <span className="m-branch-stat">{done}/{all.length}</span>
                  <ChevronDown size={20} style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
                </button>
                <div className="m-progress"><span style={{ width: `${pct}%` }} /></div>
                {isOpen && (
                  <RowList
                    tasks={pending}
                    onToggleDone={onToggleDone}
                    onOpen={onOpen}
                    metaFor={t => t.assigned_date ? (t.assigned_date === today ? 'Today' : shortDate(t.assigned_date)) : 'No date'}
                  />
                )}
              </div>
            )
          })}
          {branches.length === 0 && <div className="m-empty">No branches yet.</div>}
        </div>
      )}
    </div>
  )
}
