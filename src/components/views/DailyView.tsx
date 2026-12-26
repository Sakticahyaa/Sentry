import { useState, useMemo } from 'react'
import { format, addDays, parseISO, isToday } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable'
import type { Task } from '../../types/task'
import { TaskRow } from '../TaskRow'
import { InlineAdd } from '../TeuxView'
import { reorderTasks } from '../../lib/supabase'
import { MonthPicker } from '../ui/MonthPicker'

interface DailyViewProps {
  tasks: Task[]
  onEdit: (id: string, updates: Partial<Task>) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onAdd: (data: Partial<Task>) => Promise<void>
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>
}

export function DailyView({ tasks, onEdit, onDelete, onAdd, setTasks }: DailyViewProps) {
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [adding, setAdding] = useState(false)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const dayTasks = useMemo(() =>
    tasks.filter(t => t.assigned_date === date).sort((a, b) => {
      const d = (a.status === 'Done' ? 1 : 0) - (b.status === 'Done' ? 1 : 0)
      return d !== 0 ? d : a.order - b.order
    }), [tasks, date])

  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const ids = dayTasks.map(t => t.id)
    const reordered = arrayMove(dayTasks, ids.indexOf(active.id as string), ids.indexOf(over.id as string))
    setTasks(prev => {
      const map = new Map(reordered.map((t, i) => [t.id, i]))
      return prev.map(t => map.has(t.id) ? { ...t, order: map.get(t.id)! } : t)
    })
    await reorderTasks(reordered.map((t, i) => ({ id: t.id, order: i })))
  }

  const d = parseISO(date)
  const [picking, setPicking] = useState(false)
  const shift = (n: number) => setDate(format(addDays(d, n), 'yyyy-MM-dd'))
  const done = dayTasks.filter(t => t.status === 'Done').length
  const fillers = Math.max(0, 10 - dayTasks.length - (adding ? 1 : 0))
  const nextOrder = dayTasks.reduce((m, t) => Math.max(m, t.order), -1) + 1

  return (
    <div className="flex-1 overflow-y-auto bg-white">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-8 pb-16">
        <div className="flex items-end gap-2 mb-5">
          <div className="flex-1 min-w-0">
            <div className="relative">
              <button type="button" onClick={() => setPicking(v => !v)} className="block text-left max-w-full" title="Pick a date">
                <span className="display block truncate" style={{ fontSize: 40, color: isToday(d) ? 'var(--gold)' : 'var(--dark)' }}>
                  {format(d, 'EEEE')}
                </span>
              </button>
              {picking && (
                <div className="cal-pop">
                  <MonthPicker value={date} onPick={v => { setDate(v); setPicking(false) }} />
                </div>
              )}
            </div>
            <div className="section-label mt-2">{format(d, 'dd MMMM yyyy')} · {done}/{dayTasks.length} done</div>
          </div>
          <button onClick={() => shift(-1)} className="btn-ghost p-2"><ChevronLeft size={18} /></button>
          <button onClick={() => setDate(format(new Date(), 'yyyy-MM-dd'))} className="btn-ghost display" style={{ fontSize: 18 }}>TODAY</button>
          <button onClick={() => shift(1)} className="btn-ghost p-2"><ChevronRight size={18} /></button>
        </div>

        <div style={{ borderTop: '1px solid var(--border)' }}>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={dayTasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
              {dayTasks.map(task => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onToggleDone={t => onEdit(t.id, { status: t.status === 'Done' ? 'Not Yet' : 'Done' })}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </SortableContext>
          </DndContext>
          {adding && (
            <InlineAdd onClose={() => setAdding(false)} onCommit={title => onAdd({ title, assigned_date: date, status: 'Not Yet', order: nextOrder })} />
          )}
          {Array.from({ length: fillers }, (_, i) => (
            <div key={i} onClick={() => setAdding(true)} className="cursor-text hover:bg-[#fafafa]" style={{ height: 46, borderBottom: '1px solid var(--border)' }} />
          ))}
        </div>
      </div>
    </div>
  )
}
