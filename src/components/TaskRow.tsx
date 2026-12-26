import { useState } from 'react'
import { Check, GripVertical } from 'lucide-react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Task } from '../types/task'
import { useBranchColor } from '../hooks/useBranches'
import { Modal } from './ui/Modal'
import { TaskForm } from './TaskForm'
import { BranchTag } from './ui/BranchMark'
import { isOverdue, dueLabel } from '../lib/due'

interface TaskRowProps {
  task: Task
  displayId?: string
  meta?: string
  draggable?: boolean
  showBranch?: boolean
  /** Single-line row (branch shown as a dot) so lines align across day columns */
  compact?: boolean
  /** A DragOverlay draws the moving copy; fade the original instead of lifting it */
  ghost?: boolean
  onToggleDone: (task: Task) => Promise<void> | void
  onEdit: (id: string, updates: Partial<Task>) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

export function TaskRow({ task, meta, draggable = true, showBranch = true, compact = false, ghost = false, onToggleDone, onEdit, onDelete }: TaskRowProps) {
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const isDone = task.status === 'Done'
  const overdue = isOverdue(task)
  const color = useBranchColor(task.branch ?? null)

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id, disabled: !draggable })

  return (
    <>
      <div
        ref={setNodeRef}
        {...attributes}
        className="group relative flex items-center gap-3 pl-1 pr-3 select-none"
        style={{
          transform: CSS.Transform.toString(transform),
          transition,
          minHeight: 46,
          borderBottom: '1px solid var(--border)',
          background: '#fff',
          zIndex: isDragging && !ghost ? 10 : undefined,
          boxShadow: isDragging && !ghost ? '0 8px 24px rgba(0,0,0,0.15)' : undefined,
          opacity: isDragging && ghost ? 0.3 : undefined,
          ...(overdue ? { boxShadow: 'inset 0 0 0 2px #dc2626', background: '#fff7f7' } : {}),
        }}
      >
        {draggable ? (
          <span
            {...listeners}
            className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center"
            style={{ cursor: 'grab', color: '#c4c4c4', touchAction: 'none', width: 14 }}
          >
            <GripVertical size={14} />
          </span>
        ) : <span style={{ width: 14 }} />}

        <button
          className={`checkbox ${isDone ? 'done' : ''}`}
          onClick={e => { e.stopPropagation(); onToggleDone(task) }}
          aria-label={isDone ? 'Mark not done' : 'Mark done'}
        >
          {isDone && <Check size={13} strokeWidth={3} />}
        </button>

        <div className="flex-1 min-w-0 py-2.5 cursor-pointer" onClick={() => setEditing(true)}>
          <div
            className="truncate"
            style={{
              fontSize: 14.5, lineHeight: 1.35,
              color: isDone ? 'var(--muted)' : 'var(--dark)',
              textDecoration: isDone ? 'line-through' : 'none',
            }}
          >
            {task.title}
          </div>
          {!compact && ((showBranch && task.branch) || meta || task.due_date) && (
            <div className="flex items-center gap-1.5 truncate" style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 1 }}>
              {showBranch && task.branch && <span>{task.branch}</span>}
              {showBranch && task.branch && meta && <span>·</span>}
              {meta && <span>{meta}</span>}
              {task.due_date && ((showBranch && task.branch) || meta) && <span>·</span>}
              {task.due_date && <span style={overdue ? { color: '#dc2626', fontWeight: 700 } : undefined}>{dueLabel(task.due_date)}</span>}
            </div>
          )}
        </div>
        {showBranch && task.branch && (
          <BranchTag name={task.branch} size="bar" title={task.branch} />
        )}
      </div>

      <Modal open={editing} onClose={() => { setEditing(false); setDeleting(false) }} title={deleting ? 'Delete to-do' : 'Edit to-do'}>
        {deleting ? (
          <div>
            <p className="text-sm mb-6">Delete <strong>“{task.title}”</strong>? This can't be undone.</p>
            <div className="flex gap-2 justify-end">
              <button className="btn-ghost" onClick={() => setDeleting(false)}>Cancel</button>
              <button
                className="btn text-white"
                style={{ background: '#dc2626' }}
                onClick={() => { setEditing(false); setDeleting(false); onDelete(task.id) }}
              >
                Delete
              </button>
            </div>
          </div>
        ) : (
          <TaskForm
            initial={task}
            onSubmit={async u => { await onEdit(task.id, u); setEditing(false) }}
            onCancel={() => setEditing(false)}
            submitLabel="Update"
            onDelete={() => setDeleting(true)}
          />
        )}
      </Modal>
    </>
  )
}
