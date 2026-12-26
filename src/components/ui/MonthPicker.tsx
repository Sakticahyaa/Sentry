import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { addDays, addMonths, format, startOfMonth, startOfWeek, isSameMonth, isToday } from 'date-fns'

const ymd = (d: Date) => format(d, 'yyyy-MM-dd')

/** In-app month calendar: the native date picker doesn't open reliably in the installed app */
export function MonthPicker({ value, onPick }: { value: string | null; onPick: (d: string) => void }) {
  const [month, setMonth] = useState(() => startOfMonth(value ? new Date(value + 'T00:00:00') : new Date()))
  const first = startOfWeek(month, { weekStartsOn: 1 })
  const cells = Array.from({ length: 42 }, (_, i) => addDays(first, i))
  const weeks = cells[35] && isSameMonth(cells[35], month) ? 6 : 5
  return (
    <div className="m-cal">
      <div className="m-cal-head">
        <button type="button" onClick={() => setMonth(m => addMonths(m, -1))} aria-label="Previous month"><ChevronLeft size={22} /></button>
        <span className="m-display">{format(month, 'MMMM yyyy').toUpperCase()}</span>
        <button type="button" onClick={() => setMonth(m => addMonths(m, 1))} aria-label="Next month"><ChevronRight size={22} /></button>
      </div>
      <div className="m-cal-grid">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="m-cal-dow">{d}</span>)}
        {cells.slice(0, weeks * 7).map(d => {
          const key = ymd(d)
          return (
            <button
              type="button"
              key={key}
              className={`m-cal-day ${isSameMonth(d, month) ? '' : 'out'} ${isToday(d) ? 'today' : ''} ${key === value ? 'on' : ''}`}
              onClick={() => onPick(key)}
            >
              {format(d, 'd')}
            </button>
          )
        })}
      </div>
    </div>
  )
}
