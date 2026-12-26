import { format } from 'date-fns'
import type { Task, Branch } from '../../types/task'
import { TaskRow } from '../TaskRow'
import { useBranchList } from '../../hooks/useBranches'
import { BranchMark } from '../ui/BranchMark'

interface BranchViewProps {
  tasks: Task[]
  activeBranch: Branch | null
  onEdit: (id: string, updates: Partial<Task>) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

export function BranchView({ tasks, activeBranch, onEdit, onDelete }: BranchViewProps) {
  const all = useBranchList()
  const list = activeBranch ? all.filter(b => b.name === activeBranch) : all
  const today = format(new Date(), 'yyyy-MM-dd')

  const meta = (t: Task) => !t.assigned_date ? 'No date' : t.assigned_date === today ? 'Today' : format(new Date(t.assigned_date + 'T00:00:00'), 'EEE d MMM')

  return (
    <div className="flex-1 overflow-y-auto bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 pb-16 space-y-10">
        {list.map(b => {
          const items = tasks.filter(t => t.branch === b.name)
          const done = items.filter(t => t.status === 'Done').length
          const pct = items.length ? Math.round((done / items.length) * 100) : 0
          const sorted = [...items].sort((x, y) => {
            const d = (x.status === 'Done' ? 1 : 0) - (y.status === 'Done' ? 1 : 0)
            return d !== 0 ? d : (x.assigned_date ?? '9999').localeCompare(y.assigned_date ?? '9999') || x.order - y.order
          })
          if (!activeBranch && items.length === 0) return null
          return (
            <section key={b.id}>
              <div className="flex items-center gap-3 mb-2">
                <BranchMark color={b.color} outline={b.outline} size="lg" />
                <h2 className="display flex-1" style={{ fontSize: activeBranch ? 44 : 32 }}>{b.name}</h2>
                <span className="text-sm font-black" style={{ color: 'var(--muted)' }}>{done}/{items.length}</span>
              </div>
              <div className="h-1 rounded-full mb-4 overflow-hidden" style={{ background: 'var(--hover)' }}>
                <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: 'var(--gold)' }} />
              </div>
              <div style={{ borderTop: '1px solid var(--border)' }}>
                {sorted.map(t => (
                  <TaskRow
                    key={t.id}
                    task={t}
                    showBranch={false}
                    draggable={false}
                    meta={meta(t)}
                    onToggleDone={x => onEdit(x.id, { status: x.status === 'Done' ? 'Not Yet' : 'Done' })}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                ))}
                {items.length === 0 && <p className="text-sm py-8 text-center" style={{ color: 'var(--muted)' }}>No to-dos in this branch.</p>}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
