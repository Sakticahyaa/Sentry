import type { Task } from '../types/task'
import { TaskRow } from './TaskRow'
import { SidePanel } from './ui/SidePanel'
import { useBranchList } from '../hooks/useBranches'

interface BacklogProps {
  tasks: Task[]
  onToggleDone: (task: Task) => Promise<void>
  onEdit: (id: string, updates: Partial<Task>) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onClose: () => void
}

export function Backlog({ tasks, onToggleDone, onEdit, onDelete, onClose }: BacklogProps) {
  const branches = useBranchList()
  const backlog = tasks.filter(t => !t.assigned_date && t.status !== 'Done')
  const groups: { name: string | null; color?: string; items: Task[] }[] = [
    ...branches.map(b => ({ name: b.name, color: b.color, items: backlog.filter(t => t.branch === b.name) })),
    { name: null, items: backlog.filter(t => !t.branch || !branches.some(b => b.name === t.branch)) },
  ].filter(g => g.items.length > 0)

  return (
    <SidePanel
      title="BACKLOG"
      subtitle={`${backlog.length} unscheduled to-do${backlog.length !== 1 ? 's' : ''}`}
      onClose={onClose}
      width={380}
      footer={<div className="px-5 py-3 text-xs" style={{ color: 'var(--muted)' }}>Open a to-do and pick a date to schedule it.</div>}
    >
      {groups.length === 0 ? (
        <p className="text-sm text-center py-16" style={{ color: 'var(--muted)' }}>Nothing in the backlog.</p>
      ) : groups.map(g => (
        <div key={g.name ?? '__none__'} className="pt-5">
          <div className="flex items-center gap-2 px-4 pb-2">
            {g.color && <span style={{ width: 10, height: 10, borderRadius: 9999, background: g.color }} />}
            <span className="display" style={{ fontSize: 20 }}>{g.name ?? 'NO BRANCH'}</span>
            <span className="section-label ml-auto">{g.items.length}</span>
          </div>
          <div style={{ borderTop: '1px solid var(--border)' }}>
            {[...g.items].sort((a, b) => a.order - b.order).map(task => (
              <TaskRow key={task.id} task={task} draggable={false} onToggleDone={onToggleDone} onEdit={onEdit} onDelete={onDelete} />
            ))}
          </div>
        </div>
      ))}
    </SidePanel>
  )
}
