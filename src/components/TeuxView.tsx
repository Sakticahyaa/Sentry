import { useEffect, useRef, useState } from 'react'
import { format, addDays, isToday } from 'date-fns'
import {
  DndContext, DragOverlay, PointerSensor, useSensor, useSensors, useDroppable,
  type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable'
import { taskOrDay, dayId, dayFromId } from '../lib/dnd'
import type { Task } from '../types/task'
import { TaskRow } from './TaskRow'

interface TeuxViewProps {
  colCount: 1 | 3 | 7
  startDate: Date
  tasks: Task[]
  onToggleDone: (task: Task) => Promise<void>
  onEdit: (id: string, updates: Partial<Task>) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onAdd: (data: Partial<Task>) => Promise<void>
  onReorder: (updates: { id: string; order: number }[]) => Promise<void>
}

function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const d = (a.status === 'Done' ? 1 : 0) - (b.status === 'Done' ? 1 : 0)
    return d !== 0 ? d : a.order - b.order
  })
}

/** Inline "type and press Enter" row, TeuxDeux style */
export function InlineAdd({ onCommit, onClose }: { onCommit: (title: string) => Promise<void> | void; onClose: () => void }) {
  const [draft, setDraft] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  const commit = (keepOpen: boolean) => {
    const t = draft.trim()
    setDraft('')
    if (!keepOpen) onClose()
    if (t) onCommit(t)
  }
  return (
    <div className="flex items-center gap-3 pl-1 pr-3" style={{ minHeight: 46, borderBottom: '1px solid var(--border)' }}>
      <span style={{ width: 14 }} />
      <span className="checkbox" />
      <input
        ref={ref}
        value={draft}
        placeholder="New to-do"
        className="flex-1 min-w-0 bg-transparent outline-none"
        style={{ fontSize: 14.5 }}
        onChange={e => setDraft(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter') { e.preventDefault(); commit(!!draft.trim()) }
          if (e.key === 'Escape') { setDraft(''); onClose() }
        }}
        onBlur={() => commit(false)}
      />
    </div>
  )
}

interface DayColumnProps {
  date: Date
  tasks: Task[]
  wide: boolean
  onToggleDone: (task: Task) => Promise<void>
  onEdit: (id: string, updates: Partial<Task>) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onAdd: (data: Partial<Task>) => Promise<void>
}

function DayColumn({ date, tasks, wide, onToggleDone, onEdit, onDelete, onAdd }: DayColumnProps) {
  const key = format(date, 'yyyy-MM-dd')
  const dayTasks = sortTasks(tasks.filter(t => t.assigned_date === key))
  const today = isToday(date)
  const [adding, setAdding] = useState(false)
  const { setNodeRef, isOver } = useDroppable({ id: dayId(key) })

  const nextOrder = dayTasks.reduce((m, t) => Math.max(m, t.order), -1) + 1
  const fillers = Math.max(0, 14 - dayTasks.length - (adding ? 1 : 0))

  return (
    <div
      ref={setNodeRef}
      className="flex flex-col min-h-full transition-colors"
      style={{ minWidth: 0, borderRight: '1px solid var(--border)', background: isOver ? 'rgba(201,168,76,0.07)' : undefined }}
    >
      <div className="px-4 pt-6 pb-3 shrink-0">
        <div className="display truncate" style={{ fontSize: wide ? 34 : 26, color: today ? 'var(--gold)' : 'var(--dark)' }}>
          {format(date, 'EEEE')}
        </div>
        <div className="section-label mt-1.5 truncate">{format(date, 'dd MMMM yyyy')}</div>
      </div>

      <div className="flex-1">
        <SortableContext items={dayTasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          {dayTasks.map(task => (
            <TaskRow key={task.id} task={task} compact ghost onToggleDone={onToggleDone} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </SortableContext>

        {adding && (
          <InlineAdd
            onClose={() => setAdding(false)}
            onCommit={title => onAdd({ title, assigned_date: key, status: 'Not Yet', order: nextOrder })}
          />
        )}

        {Array.from({ length: fillers }, (_, i) => (
          <div
            key={i}
            onClick={() => setAdding(true)}
            className="cursor-text transition-colors hover:bg-[#fafafa]"
            style={{ height: 46, borderBottom: '1px solid var(--border)' }}
          />
        ))}
      </div>
    </div>
  )
}

export function TeuxView({ colCount, startDate, tasks, onToggleDone, onEdit, onDelete, onAdd, onReorder }: TeuxViewProps) {
  const days = Array.from({ length: colCount }, (_, i) => addDays(startDate, i))
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))
  const [dragId, setDragId] = useState<string | null>(null)
  const dragTask = dragId ? tasks.find(t => t.id === dragId) ?? null : null

  const onDragStart = ({ active }: DragStartEvent) => setDragId(String(active.id))
  const onDragEnd = async ({ active, over }: DragEndEvent) => {
    setDragId(null)
    if (!over || active.id === over.id) return
    const task = tasks.find(t => t.id === active.id)
    if (!task) return
    const overTask = tasks.find(t => t.id === over.id)
    const target = dayFromId(over.id) ?? overTask?.assigned_date ?? null
    if (!target) return
    const column = sortTasks(tasks.filter(t => t.assigned_date === target && t.id !== task.id))

    if (task.assigned_date === target) {
      // Reorder inside the same day
      const own = sortTasks(tasks.filter(t => t.assigned_date === target))
      const from = own.findIndex(t => t.id === task.id)
      const to = overTask ? own.findIndex(t => t.id === overTask.id) : own.length - 1
      if (from < 0 || to < 0 || from === to) return
      await onReorder(arrayMove(own, from, to).map((t, i) => ({ id: t.id, order: i })))
      return
    }

    // Move to another day: drop above the row it landed on, or at the bottom
    const at = overTask ? column.findIndex(t => t.id === overTask.id) : column.length
    const next = [...column.slice(0, at), task, ...column.slice(at)]
    await onEdit(task.id, { assigned_date: target, order: at })
    await onReorder(next.map((t, i) => ({ id: t.id, order: i })))
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={taskOrDay}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragId(null)}
    >
    <div className="flex-1 overflow-auto bg-white">
      <div
        className="grid min-h-full"
        style={{ gridTemplateColumns: `repeat(${colCount}, minmax(${colCount === 7 ? 170 : 240}px, 1fr))` }}
      >
        {days.map(day => (
          <DayColumn
            key={format(day, 'yyyy-MM-dd')}
            date={day}
            tasks={tasks}
            wide={colCount === 1}
            onToggleDone={onToggleDone}
            onEdit={onEdit}
            onDelete={onDelete}
            onAdd={onAdd}
          />
        ))}
      </div>
    </div>
    <DragOverlay dropAnimation={null}>
      {dragTask && (
        <div
          className="flex items-center gap-3 pl-1 pr-3 bg-white"
          style={{ minHeight: 46, boxShadow: '0 10px 28px rgba(0,0,0,0.18)', border: '1px solid var(--border)', cursor: 'grabbing' }}
        >
          <span style={{ width: 14 }} />
          <span className={`checkbox ${dragTask.status === 'Done' ? 'done' : ''}`} />
          <span className="truncate" style={{ fontSize: 14.5 }}>{dragTask.title}</span>
        </div>
      )}
    </DragOverlay>
    </DndContext>
  )
}
