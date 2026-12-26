import { useRef, useState } from 'react'
import { Check, ChevronRight } from 'lucide-react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Task } from '../../types/task'
import { useBranchColor } from '../../hooks/useBranches'
import { BranchTag } from '../ui/BranchMark'
import { isOverdue, dueLabel } from '../../lib/due'

interface Props {
  task: Task
  showBranch?: boolean
  onToggleDone: (task: Task) => void
  onOpen: (task: Task) => void
  /** Swipe right action (e.g. move to tomorrow). Omit to disable swipe. */
  onSwipeRight?: (task: Task) => void
  swipeLabel?: string
  /** Extra muted text after the branch, e.g. a date */
  meta?: string
  /** Disable long-press reorder */
  noDrag?: boolean
}

const SWIPE_MAX = 96
const SWIPE_TRIGGER = 72

export function MobileTaskRow({ task, showBranch = true, onToggleDone, onOpen, onSwipeRight, swipeLabel, meta, noDrag }: Props) {
  const isDone = task.status === 'Done'
  const overdue = isOverdue(task)
  const color = useBranchColor(task.branch ?? null)
  const [dx, setDx] = useState(0)
  const start = useRef<{ x: number; y: number; locked: 'h' | 'v' | null } | null>(null)

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id, disabled: noDrag })

  const onTouchStart = (e: React.TouchEvent) => {
    listeners?.onTouchStart?.(e as never)
    if (!onSwipeRight) return
    start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, locked: null }
  }
  const onTouchMove = (e: React.TouchEvent) => {
    const s = start.current
    if (!s || isDragging) return
    const mx = e.touches[0].clientX - s.x
    const my = e.touches[0].clientY - s.y
    if (!s.locked) {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return
      s.locked = Math.abs(mx) > Math.abs(my) ? 'h' : 'v'
    }
    if (s.locked === 'h') setDx(Math.max(0, Math.min(mx, SWIPE_MAX)))
  }
  const onTouchEnd = () => {
    if (dx >= SWIPE_TRIGGER && onSwipeRight) onSwipeRight(task)
    setDx(0)
    start.current = null
  }

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      className={`m-row ${overdue ? 'overdue' : ''}`}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.3 : undefined,
      }}
    >
      {dx > 0 && (
        <div className="m-row-swipe" style={{ opacity: Math.min(1, dx / SWIPE_TRIGGER) }}>
          <ChevronRight size={18} />
          <span>{swipeLabel}</span>
        </div>
      )}
      <div
        className="m-row-inner"
        style={{ transform: `translateX(${dx}px)`, transition: dx > 0 ? 'none' : 'transform 0.2s ease' }}
      >
        <button
          className={`m-check ${isDone ? 'done' : ''}`}
          onClick={e => { e.stopPropagation(); onToggleDone(task) }}
          aria-label={isDone ? 'Mark not done' : 'Mark done'}
        >
          {isDone && <Check size={16} strokeWidth={3} />}
        </button>
        <div className="m-row-text" onClick={() => onOpen(task)}>
          <span className={`m-row-title ${isDone ? 'done' : ''}`}>{task.title}</span>
          {((showBranch && task.branch) || meta || task.due_date) && (
            <span className="m-row-branch">
              {showBranch && task.branch && <span>{task.branch}</span>}
              {showBranch && task.branch && meta && <span>·</span>}
              {meta && <span className="m-row-meta">{meta}</span>}
              {task.due_date && ((showBranch && task.branch) || meta) && <span>·</span>}
              {task.due_date && <span className={overdue ? 'm-due late' : 'm-due'}>{dueLabel(task.due_date)}</span>}
            </span>
          )}
        </div>
        {showBranch && task.branch && <BranchTag name={task.branch} size="bar" />}
      </div>
    </div>
  )
}
