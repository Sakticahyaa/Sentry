import { useMemo, useState } from 'react'
import { format, addDays } from 'date-fns'
import type { Task, Branch } from '../../types/task'
import { TaskRow } from '../TaskRow'
import { InlineAdd } from '../TeuxView'
import { useBranchList } from '../../hooks/useBranches'
import { BranchMark } from '../ui/BranchMark'

interface BoardViewProps {
  tasks: Task[]
  onEdit: (id: string, updates: Partial<Task>) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onAdd: (data: Partial<Task>) => Promise<void>
}

type Col = 'backlog' | 'upcoming' | 'today' | 'done'
const COLUMNS: { key: Col; label: string }[] = [
  { key: 'backlog',  label: 'BACKLOG' },
  { key: 'upcoming', label: 'UPCOMING' },
  { key: 'today',    label: 'TODAY' },
  { key: 'done',     label: 'DONE' },
]

export function BoardView({ tasks, onEdit, onDelete, onAdd }: BoardViewProps) {
  const branches = useBranchList()
  const [filter, setFilter] = useState<Branch | null>(null)
  const [addingCol, setAddingCol] = useState<Col | null>(null)

  const filtered = useMemo(() => filter ? tasks.filter(t => t.branch === filter) : tasks, [tasks, filter])
  const today = format(new Date(), 'yyyy-MM-dd')
  const tomorrow = format(addDays(new Date(), 1), 'yyyy-MM-dd')

  const colTasks = (k: Col) => {
    if (k === 'backlog')  return filtered.filter(t => !t.assigned_date && t.status !== 'Done').sort((a, b) => (a.branch ?? '').localeCompare(b.branch ?? ''))
    if (k === 'upcoming') return filtered.filter(t => t.assigned_date && t.assigned_date > today && t.status !== 'Done').sort((a, b) => a.assigned_date!.localeCompare(b.assigned_date!))
    if (k === 'today')    return filtered.filter(t => t.assigned_date === today && t.status !== 'Done').sort((a, b) => a.order - b.order)
    return filtered.filter(t => t.status === 'Done').sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  }
  const dateFor = (k: Col) => k === 'today' ? today : k === 'upcoming' ? tomorrow : null
  const meta = (k: Col, t: Task) =>
    (k === 'upcoming' || k === 'done') && t.assigned_date ? format(new Date(t.assigned_date + 'T00:00:00'), 'EEE d MMM') : undefined

  return (
    <div className="flex flex-col h-full overflow-hidden bg-white">
      <div className="flex items-center gap-2 px-6 py-3 shrink-0 overflow-x-auto" style={{ borderBottom: '1px solid var(--border)' }}>
        <button className={`chip ${filter === null ? 'on' : ''}`} onClick={() => setFilter(null)}>All</button>
        {branches.map(b => (
          <button key={b.id} className={`chip shrink-0 ${filter === b.name ? 'on' : ''}`} onClick={() => setFilter(b.name)}>
            <BranchMark color={b.color} outline={b.outline} size="xs" />{b.name}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-auto">
        <div className="grid h-full" style={{ gridTemplateColumns: 'repeat(4, minmax(240px, 1fr))' }}>
          {COLUMNS.map(col => {
            const list = colTasks(col.key)
            return (
              <div key={col.key} className="flex flex-col min-h-0" style={{ borderRight: '1px solid var(--border)' }}>
                <div className="flex items-baseline gap-2 px-4 pt-6 pb-3 shrink-0">
                  <span className="display" style={{ fontSize: 28, color: col.key === 'today' ? 'var(--gold)' : 'var(--dark)' }}>{col.label}</span>
                  <span className="text-xs font-black" style={{ color: 'var(--muted)' }}>{list.length}</span>
                </div>
                <div className="flex-1 overflow-y-auto" style={{ borderTop: '1px solid var(--border)' }}>
                  {list.map(task => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      draggable={false}
                      meta={meta(col.key, task)}
                      onToggleDone={t => onEdit(t.id, { status: t.status === 'Done' ? 'Not Yet' : 'Done' })}
                      onEdit={onEdit}
                      onDelete={onDelete}
                    />
                  ))}
                  {col.key !== 'done' && (addingCol === col.key ? (
                    <InlineAdd
                      onClose={() => setAddingCol(null)}
                      onCommit={title => onAdd({ title, assigned_date: dateFor(col.key), branch: filter, status: 'Not Yet', order: list.length })}
                    />
                  ) : (
                    <div onClick={() => setAddingCol(col.key)} className="cursor-text hover:bg-[#fafafa] px-[46px] flex items-center text-sm" style={{ height: 46, color: '#c4c4c4', borderBottom: '1px solid var(--border)' }}>
                      Add a to-do…
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
