import { useEffect, useRef, useState } from 'react'
import { format, addDays, isToday } from 'date-fns'
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable'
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
  onReorder: (updates: { id: string; order: number }[]) => Promise<void>
}

function DayColumn({ date, tasks, wide, onToggleDone, onEdit, onDelete, onAdd, onReorder }: DayColumnProps) {
  const key = format(date, 'yyyy-MM-dd')
  const dayTasks = sortTasks(tasks.filter(t => t.assigned_date === key))
  const today = isToday(date)
  const [adding, setAdding] = useState(false)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const moved = arrayMove(dayTasks, dayTasks.findIndex(t => t.id === active.id), dayTasks.findIndex(t => t.id === over.id))
    await onReorder(moved.map((t, i) => ({ id: t.id, order: i })))
  }

  const nextOrder = dayTasks.reduce((m, t) => Math.max(m, t.order), -1) + 1
  const fillers = Math.max(0, 14 - dayTasks.length - (adding ? 1 : 0))

  return (
    <div className="flex flex-col min-h-full" style={{ minWidth: 0, borderRight: '1px solid var(--border)' }}>
      <div className="px-4 pt-6 pb-3 shrink-0">
        <div className="display truncate" style={{ fontSize: wide ? 34 : 26, color: today ? 'var(--gold)' : 'var(--dark)' }}>
          {format(date, 'EEEE')}
        </div>
        <div className="section-label mt-1.5 truncate">{format(date, 'dd MMMM yyyy')}</div>
      </div>

      <div className="flex-1">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={dayTasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
            {dayTasks.map(task => (
              <TaskRow key={task.id} task={task} compact onToggleDone={onToggleDone} onEdit={onEdit} onDelete={onDelete} />
            ))}
          </SortableContext>
        </DndContext>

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

  return (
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
            onReorder={onReorder}
          />
        ))}
      </div>
    </div>
  )
}
