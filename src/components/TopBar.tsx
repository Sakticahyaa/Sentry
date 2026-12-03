import { ChevronLeft, ChevronRight, Calendar, LogOut, Inbox, LayoutGrid } from 'lucide-react'
import { format, addDays } from 'date-fns'

type ColCount = 1 | 3 | 7
type ViewMode = 'columns' | 'calendar'

interface TopBarProps {
  colCount: ColCount
  setColCount: (n: ColCount) => void
  view: ViewMode
  setView: (v: ViewMode) => void
  startDate: Date
  setStartDate: (d: Date) => void
  onBacklog: () => void
  onBranches: () => void
  onSignOut: () => void
  backlogCount: number
  onLegacy: () => void
  theme?: 'light' | 'dark'
  onToggleTheme?: () => void
  onToday: () => void
}

export function TopBar({
  colCount, setColCount, view, setView,
  startDate, setStartDate, onBacklog, onBranches, onSignOut, backlogCount, onLegacy, onToday,
}: TopBarProps) {
  const step = colCount === 7 ? 7 : 1
  const prev = () => setStartDate(addDays(startDate, -step))
  const next = () => setStartDate(addDays(startDate, step))

  const dateLabel = () => {
    if (colCount === 1) return format(startDate, 'EEE, d MMM')
    const end = addDays(startDate, colCount - 1)
    return `${format(startDate, 'd MMM')} – ${format(end, 'd MMM')}`
  }

  return (
    <div className="topbar shrink-0 flex items-center gap-2 px-3 sm:px-5" style={{ height: 60 }}>
      <span className="display mr-3" style={{ fontSize: 24 }}>
        SENTRY<span style={{ color: 'var(--gold)' }}>.</span>
      </span>

      {view === 'columns' && (
        <>
          <button onClick={prev} className="icon-btn" aria-label="Previous"><ChevronLeft size={18} /></button>
          <button onClick={onToday} className="text-btn">TODAY</button>
          <button onClick={next} className="icon-btn" aria-label="Next"><ChevronRight size={18} /></button>
        </>
      )}

      <span className="display hidden md:inline" style={{ fontSize: 20, color: 'rgba(255,255,255,0.6)', marginLeft: 6 }}>
        {view === 'columns' ? dateLabel() : 'CALENDAR'}
      </span>

      <div className="flex-1" />

      {view === 'columns' && (
        <div className="hidden sm:flex items-center gap-0.5 mr-1">
          {([1, 3, 7] as ColCount[]).map(n => (
            <button key={n} onClick={() => setColCount(n)} className={`pill ${colCount === n ? 'active' : ''}`}>
              {n}D
            </button>
          ))}
        </div>
      )}

      <button
        onClick={() => setView(view === 'calendar' ? 'columns' : 'calendar')}
        className={`icon-btn ${view === 'calendar' ? 'on' : ''}`}
        title="Calendar"
      >
        <Calendar size={17} />
      </button>

      <button onClick={onBacklog} className="text-btn" title="Unscheduled to-dos">
        <Inbox size={16} className="sm:hidden" />
        <span className="hidden sm:inline">BACKLOG</span>
        {backlogCount > 0 && <span className="badge">{backlogCount}</span>}
      </button>

      <button onClick={onBranches} className="text-btn hidden sm:inline-flex">BRANCHES</button>

      <button onClick={onLegacy} className="text-btn" title="Control">
        <LayoutGrid size={16} className="sm:hidden" />
        <span className="hidden sm:inline">CONTROL</span>
      </button>

      <button onClick={onSignOut} className="icon-btn" title="Sign out"><LogOut size={16} /></button>
    </div>
  )
}
