import { useContext, useState } from 'react'
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, addMonths, isSameMonth, isToday } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Task } from '../types/task'
import { BranchesContext } from '../hooks/useBranches'

interface CalendarViewProps {
  tasks: Task[]
  onDayClick: (date: string) => void
}

export function CalendarView({ tasks, onDayClick }: CalendarViewProps) {
  const [month, setMonth] = useState(new Date())
  const { getColor } = useContext(BranchesContext)

  const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 })
  const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
  const days: Date[] = []
  for (let d = start; d <= end; d = addDays(d, 1)) days.push(d)

  const byDay = new Map<string, Task[]>()
  for (const t of tasks) {
    if (!t.assigned_date) continue
    byDay.set(t.assigned_date, [...(byDay.get(t.assigned_date) ?? []), t])
  }

  return (
    <div className="flex-1 overflow-auto bg-white">
      <div className="flex items-center gap-2 px-6 pt-6 pb-4">
        <span className="display" style={{ fontSize: 40 }}>
          {format(month, 'MMMM')} <span style={{ color: 'var(--muted)' }}>{format(month, 'yyyy')}</span>
        </span>
        <div className="flex-1" />
        <button onClick={() => setMonth(m => addMonths(m, -1))} className="btn-ghost p-2"><ChevronLeft size={18} /></button>
        <button onClick={() => setMonth(new Date())} className="btn-ghost display" style={{ fontSize: 18 }}>TODAY</button>
        <button onClick={() => setMonth(m => addMonths(m, 1))} className="btn-ghost p-2"><ChevronRight size={18} /></button>
      </div>

      <div className="grid grid-cols-7" style={{ borderTop: '1px solid var(--border)' }}>
        {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map(d => (
          <div key={d} className="section-label px-3 py-2.5" style={{ borderBottom: '1px solid var(--border)' }}>{d}</div>
        ))}

        {days.map(day => {
          const key = format(day, 'yyyy-MM-dd')
          const list = byDay.get(key) ?? []
          const today = isToday(day)
          return (
            <div
              key={key}
              onClick={() => onDayClick(key)}
              className="cursor-pointer transition-colors hover:bg-[#fafafa]"
              style={{
                minHeight: 110, padding: '8px 10px',
                borderBottom: '1px solid var(--border)', borderRight: '1px solid var(--border)',
                opacity: isSameMonth(day, month) ? 1 : 0.35,
              }}
            >
              <div className="mb-1.5">
                <span
                  className="display inline-flex items-center justify-center"
                  style={{
                    fontSize: 20, minWidth: 30, height: 30, borderRadius: 9999,
                    background: today ? '#111' : 'transparent',
                    color: today ? 'var(--gold)' : 'var(--dark)',
                  }}
                >
                  {format(day, 'd')}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                {list.slice(0, 3).map(t => (
                  <div key={t.id} className="flex items-center gap-1.5 text-xs truncate"
                    style={{ color: t.status === 'Done' ? 'var(--muted)' : 'var(--dark)' }}>
                    <span style={{ width: 6, height: 6, borderRadius: 9999, background: getColor(t.branch), flexShrink: 0 }} />
                    <span className="truncate" style={{ textDecoration: t.status === 'Done' ? 'line-through' : 'none' }}>{t.title}</span>
                  </div>
                ))}
                {list.length > 3 && <div className="text-xs font-bold" style={{ color: 'var(--gold)' }}>+{list.length - 3} more</div>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
