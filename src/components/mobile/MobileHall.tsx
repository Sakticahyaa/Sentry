import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { addDays, format, isToday, isSameDay, startOfDay, differenceInCalendarDays } from 'date-fns'
import { Plus, Menu, X, Check, ChevronLeft, ChevronRight, User, LogOut } from 'lucide-react'
import {
  DndContext, DragOverlay, MouseSensor, TouchSensor, useSensor, useSensors, useDroppable, useDndMonitor,
  type DragEndEvent, type DragStartEvent, type Modifier,
} from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable'
import { taskOrDay, dayId, dayFromId } from '../../lib/dnd'
import type { Task, TaskInsert, BranchRecord } from '../../types/task'
import { MobileTaskRow } from './MobileTaskRow'
import { MobileTaskSheet } from './MobileTaskSheet'
import { MobileControl } from './MobileControl'
import { useToday } from '../../hooks/useToday'
import { BranchMark, outlineOf } from '../ui/BranchMark'

type Tab = 'today' | 'someday' | 'menu' | 'control'
const NO_BRANCH = '__none__'
const ymd = (d: Date) => format(d, 'yyyy-MM-dd')
const restrictToVerticalAxis: Modifier = ({ transform }) => ({ ...transform, x: 0 })

interface Props {
  initialTab?: Tab
  email: string
  tasks: Task[]
  branches: BranchRecord[]
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  onToggleDone: (task: Task) => Promise<void>
  onEdit: (id: string, updates: Partial<Task>) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onAdd: (data: Partial<TaskInsert>) => Promise<void>
  onReorder: (updates: { id: string; order: number }[]) => Promise<void>
  onManageBranches: () => void
  onOpenControl: () => void
  onSignOut: () => void
}

function sortTasks(list: Task[]) {
  return [...list].sort((a, b) => {
    const d = (a.status === 'Done' ? 1 : 0) - (b.status === 'Done' ? 1 : 0)
    return d !== 0 ? d : a.order - b.order
  })
}

// ─── Task list: sortable rows + ruled empty lines + inline add ──────────────

interface ListProps {
  tasks: Task[]
  adding: boolean
  setAdding: (v: boolean) => void
  newTask: Partial<TaskInsert>
  showBranch?: boolean
  swipeLabel: string
  onSwipeRight: (t: Task) => void
  onToggleDone: (t: Task) => void
  onOpen: (t: Task) => void
  onAdd: (data: Partial<TaskInsert>) => Promise<void>
}

/** Rendered inside MobileHall's DndContext */
function TaskList({ tasks, adding, setAdding, newTask, showBranch, swipeLabel, onSwipeRight, onToggleDone, onOpen, onAdd }: ListProps) {
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { if (adding) inputRef.current?.focus() }, [adding])

  const nextOrder = tasks.reduce((m, t) => Math.max(m, t.order), -1) + 1

  const commit = async (keepOpen: boolean) => {
    const title = draft.trim()
    setDraft('')
    if (!keepOpen) setAdding(false)
    if (title) await onAdd({ ...newTask, title, status: 'Not Yet', order: nextOrder })
  }

  const fillers = Math.max(0, 9 - tasks.length - (adding ? 1 : 0))

  return (
    <div className="m-list">
      <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
        {tasks.map(t => (
          <MobileTaskRow
            key={t.id}
            task={t}
            showBranch={showBranch}
            onToggleDone={onToggleDone}
            onOpen={onOpen}
            onSwipeRight={onSwipeRight}
            swipeLabel={swipeLabel}
          />
        ))}
      </SortableContext>

      {adding && (
        <div className="m-row">
          <div className="m-row-inner">
            <span className="m-check" />
            <input
              ref={inputRef}
              className="m-add-input"
              value={draft}
              placeholder="New to-do"
              enterKeyHint="done"
              onChange={e => setDraft(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') { e.preventDefault(); commit(!!draft.trim()) }
                if (e.key === 'Escape') { setDraft(''); setAdding(false) }
              }}
              onBlur={() => commit(false)}
            />
          </div>
        </div>
      )}

      {Array.from({ length: fillers }, (_, i) => (
        <div key={i} className="m-row m-row-empty" onClick={() => setAdding(true)} />
      ))}
    </div>
  )
}

// ─── Day strip ──────────────────────────────────────────────────────────────

function StripDay({ d, selected, onSelect }: { d: Date; selected: Date; onSelect: (d: Date) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: dayId(ymd(d)) })
  return (
    <button
      ref={setNodeRef}
      className={`m-day ${isSameDay(d, selected) ? 'on' : ''} ${isToday(d) ? 'today' : ''} ${isOver ? 'drop' : ''}`}
      onClick={() => onSelect(d)}
    >
      <span className="m-day-circle">
        <span className="m-day-date">{format(d, 'd/M')}</span>
        <span className="m-day-name">{format(d, 'EEE').toUpperCase()}</span>
      </span>
    </button>
  )
}

/** While a to-do is dragged near the strip's left/right edge, scroll the strip */
function useEdgeScroll(ref: React.RefObject<HTMLDivElement | null>) {
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const raf = useRef<number | null>(null)
  const stop = () => {
    pointer.current = null
    if (raf.current !== null) cancelAnimationFrame(raf.current)
    raf.current = null
  }
  const loop = () => {
    const el = ref.current, p = pointer.current
    if (el && p) {
      const r = el.getBoundingClientRect()
      if (p.y >= r.top - 20 && p.y <= r.bottom + 20) {
        const edge = r.width * 0.12
        if (p.x < r.left + edge) el.scrollLeft -= 6
        else if (p.x > r.right - edge) el.scrollLeft += 6
      }
    }
    raf.current = requestAnimationFrame(loop)
  }
  useDndMonitor({
    onDragStart: () => { if (raf.current === null) raf.current = requestAnimationFrame(loop) },
    onDragMove: ({ activatorEvent, delta }) => {
      const e = activatorEvent as TouchEvent & MouseEvent
      const start = 'touches' in e && e.touches?.length ? e.touches[0] : e
      pointer.current = { x: start.clientX + delta.x, y: start.clientY + delta.y }
    },
    onDragEnd: stop,
    onDragCancel: stop,
  })
  useEffect(() => stop, [])
}

function DayStrip({ selected, onSelect }: { selected: Date; onSelect: (d: Date) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEdgeScroll(ref)
  const first = useRef(true)
  const anchor = useMemo(() => startOfDay(new Date()), [])
  // Range grows to include whatever day is selected
  const from = Math.min(-60, differenceInCalendarDays(selected, anchor) - 30)
  const to = Math.max(180, differenceInCalendarDays(selected, anchor) + 60)
  const days = Array.from({ length: to - from + 1 }, (_, i) => addDays(anchor, from + i))

  // Keep the selected day in the 2nd slot, like TeuxDeux
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const w = el.clientWidth / 5
    const idx = differenceInCalendarDays(selected, anchor) - from
    el.scrollTo({ left: Math.max(0, (idx - 1) * w), behavior: first.current ? 'auto' : 'smooth' })
    first.current = false
  }, [selected])

  return (
    <div className="m-daystrip" ref={ref}>
      {days.map(d => <StripDay key={ymd(d)} d={d} selected={selected} onSelect={onSelect} />)}
    </div>
  )
}

// ─── Toggle ─────────────────────────────────────────────────────────────────

function Toggle({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button className={`m-toggle ${on ? 'on' : ''}`} onClick={onChange} role="switch" aria-checked={on}>
      <span />
    </button>
  )
}

// ─── Main ───────────────────────────────────────────────────────────────────

export function MobileHall(props: Props) {
  const { email, tasks, branches, onToggleDone, onEdit, onDelete, onAdd, onReorder, onManageBranches, onOpenControl, onSignOut } = props

  const [tab, setTab] = useState<Tab>(props.initialTab ?? 'today')
  const [prevTab, setPrevTab] = useState<Tab>('today')
  const [day, setDay] = useState<Date>(() => new Date())
  // If you were looking at "today" and the date changes, follow it to the new today
  const todayKey = useToday()
  const prevTodayKey = useRef(todayKey)
  useEffect(() => {
    if (prevTodayKey.current === todayKey) return
    if (ymd(day) === prevTodayKey.current) setDay(new Date())
    prevTodayKey.current = todayKey
  }, [todayKey])
  const [list, setList] = useState<string | null>(null)       // branch name / NO_BRANCH
  const [adding, setAdding] = useState(false)
  const [openTask, setOpenTask] = useState<Task | null>(null)
  const [hideDone, setHideDone] = useState(() => localStorage.getItem('sentry-hide-done') === '1')

  useEffect(() => { localStorage.setItem('sentry-hide-done', hideDone ? '1' : '0') }, [hideDone])
  useEffect(() => { setAdding(false) }, [tab, day, list])

  const visible = (l: Task[]) => sortTasks(hideDone ? l.filter(t => t.status !== 'Done') : l)

  const go = (t: Tab) => {
    if (t === 'menu') { if (tab !== 'menu') setPrevTab(tab) }
    else if (t === 'today' && tab === 'today') setDay(new Date())
    else if (t === 'someday' && tab === 'someday') setList(null)
    setTab(t)
  }

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { delay: 300, tolerance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 300, tolerance: 6 } }),
  )
  const [dragId, setDragId] = useState<string | null>(null)
  const dragTask = dragId ? tasks.find(t => t.id === dragId) ?? null : null

  const toggle = (t: Task) => { onToggleDone(t) }
  const moveTo = (date: string | null) => (t: Task) => { onEdit(t.id, { assigned_date: date }) }

  // ── Screens ──
  let body: React.ReactNode
  let fab: (() => void) | null = null
  let sortable: Task[] | null = null   // the list currently shown, for drag & drop

  if (tab === 'today') {
    const key = ymd(day)
    const dayTasks = visible(tasks.filter(t => t.assigned_date === key))
    sortable = dayTasks
    fab = () => setAdding(true)
    body = (
      <>
        <div className="m-scroll">
          <h1 className="m-display m-page-title">
            <span className={isToday(day) ? 'gold' : ''}>{format(day, 'EEEE').toUpperCase()}</span>, {format(day, 'dd MMMM').toUpperCase()}
          </h1>
          <TaskList
            tasks={dayTasks}
            adding={adding}
            setAdding={setAdding}
            newTask={{ assigned_date: key }}
            swipeLabel="Tomorrow"
            onSwipeRight={moveTo(ymd(addDays(day, 1)))}
            onToggleDone={toggle}
            onOpen={setOpenTask}
            onAdd={onAdd}
          />
        </div>
        <DayStrip selected={day} onSelect={setDay} />
      </>
    )
  } else if (tab === 'someday' && list === null) {
    const backlog = tasks.filter(t => !t.assigned_date && t.status !== 'Done')
    const count = (name: string | null) => backlog.filter(t => t.branch === name).length
    const unsorted = count(null)
    fab = onManageBranches
    body = (
      <div className="m-scroll m-someday">
        <div className="m-lists">
          {branches.map(b => (
            <button key={b.id} className="m-list-item" onClick={() => setList(b.name)}>
              <span className="m-display">{b.name.toUpperCase()}</span>
              <span className="m-list-meta">
                {count(b.name) > 0 && <span className="m-count">{count(b.name)}</span>}
                <BranchMark color={b.color} outline={b.outline} size="bar-lg" />
              </span>
            </button>
          ))}
          {unsorted > 0 && (
            <button className="m-list-item" onClick={() => setList(NO_BRANCH)}>
              <span className="m-display">NO BRANCH</span>
              <span className="m-list-meta"><span className="m-count">{unsorted}</span></span>
            </button>
          )}
          {branches.length === 0 && unsorted === 0 && (
            <div className="m-empty">No branches yet. Tap + to add one.</div>
          )}
        </div>
      </div>
    )
  } else if (tab === 'someday' && list !== null) {
    const branchName = list === NO_BRANCH ? null : list
    const branch = branches.find(b => b.name === branchName)
    const listTasks = visible(tasks.filter(t => !t.assigned_date && t.branch === branchName))
    sortable = listTasks
    fab = () => setAdding(true)
    body = (
      <div className="m-scroll">
        <div className="m-list-head">
          <button onClick={() => setList(null)} aria-label="Back"><ChevronLeft size={28} /></button>
          {branch && <BranchMark color={branch.color} outline={branch.outline} size="lg" />}
          <h1 className="m-display">{(branchName ?? 'No branch').toUpperCase()}</h1>
        </div>
        <TaskList
          tasks={listTasks}
          adding={adding}
          setAdding={setAdding}
          newTask={{ assigned_date: null, branch: branchName }}
          showBranch={false}
          swipeLabel="Today"
          onSwipeRight={moveTo(ymd(new Date()))}
          onToggleDone={toggle}
          onOpen={setOpenTask}
          onAdd={onAdd}
        />
      </div>
    )
  } else if (tab === 'control') {
    body = (
      <MobileControl
        tasks={tasks}
        branches={branches}
        onToggleDone={toggle}
        onOpen={setOpenTask}
        onEdit={onEdit}
      />
    )
  } else {
    const close = () => setTab(prevTab)
    body = (
      <div className="m-scroll m-settings">
        <header className="m-sheet-head">
          <button onClick={close} aria-label="Close"><X size={26} /></button>
          <h1 className="m-display">SETTINGS</h1>
          <button onClick={close} aria-label="Done"><Check size={26} /></button>
        </header>

        <div className="m-section-label">ACCOUNT</div>
        <div className="m-group">
          <div className="m-item"><User size={22} /><span className="m-item-grow">{email}</span></div>
          <button className="m-item" onClick={onSignOut}>
            <span className="m-item-grow">Sign out</span><LogOut size={20} />
          </button>
        </div>

        <div className="m-section-label">BRANCHES</div>
        <div className="m-group">
          <div className="m-swatches">
            {branches.map(b => (
              <span key={b.id} className="m-swatch" style={{ background: b.color, border: `3px solid ${outlineOf(b.color, b.outline)}` }} title={b.name}>
                {b.name.slice(0, 1).toUpperCase()}
              </span>
            ))}
          </div>
          <button className="m-item" onClick={onManageBranches}>
            <span className="m-item-grow">Manage branches</span><ChevronRight size={20} />
          </button>
        </div>

        <div className="m-section-label">PREFERENCES</div>
        <div className="m-group">
          <div className="m-item">
            <span className="m-item-grow">Hide completed to-dos</span>
            <Toggle on={hideDone} onChange={() => setHideDone(v => !v)} />
          </div>
        </div>

        <div className="m-section-label">VIEWS</div>
        <div className="m-group">
          <button className="m-item" onClick={() => setTab('control')}>
            <span className="m-item-grow">Control board</span><ChevronRight size={20} />
          </button>
          <button className="m-item" onClick={onOpenControl}>
            <span className="m-item-grow">Desktop Control view</span><ChevronRight size={20} />
          </button>
        </div>

        <p className="m-hint">
          Tap a to-do to edit · swipe right to push it forward · long-press to reorder, or drag it onto a day below to move it.
          Unfinished to-dos roll over to today at midnight.
        </p>
      </div>
    )
  }

  const list_ = sortable
  const onDragStart = ({ active }: DragStartEvent) => setDragId(String(active.id))
  const onDragEnd = async ({ active, over }: DragEndEvent) => {
    setDragId(null)
    if (!over || !list_) return
    const task = tasks.find(t => t.id === active.id)
    if (!task) return
    const date = dayFromId(over.id)
    if (date) {
      // Dropped on a day in the strip → move it there, at the bottom
      if (task.assigned_date === date) return
      const last = tasks.filter(t => t.assigned_date === date).reduce((m, t) => Math.max(m, t.order), -1)
      await onEdit(task.id, { assigned_date: date, order: last + 1 })
      return
    }
    if (active.id === over.id) return
    const from = list_.findIndex(t => t.id === active.id)
    const to = list_.findIndex(t => t.id === over.id)
    if (from < 0 || to < 0) return
    await onReorder(arrayMove(list_, from, to).map((t, i) => ({ id: t.id, order: i })))
  }

  const main = <main className="m-main">{body}</main>

  return (
    <div className="m-app">
      {sortable ? (
        <DndContext
          sensors={sensors}
          collisionDetection={taskOrDay}
          modifiers={tab === 'today' ? [] : [restrictToVerticalAxis]}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          onDragCancel={() => setDragId(null)}
        >
          {main}
          <DragOverlay dropAnimation={null}>
            {dragTask && (
              <div className="m-row m-row-overlay">
                <div className="m-row-inner">
                  <span className={`m-check ${dragTask.status === 'Done' ? 'done' : ''}`} />
                  <div className="m-row-text"><span className="m-row-title">{dragTask.title}</span></div>
                </div>
              </div>
            )}
          </DragOverlay>
        </DndContext>
      ) : main}

      {fab && !adding && (
        <button className="m-fab" onClick={fab} aria-label="Add"><Plus size={30} strokeWidth={2} /></button>
      )}

      <nav className="m-nav">
        <button className={`m-display ${tab === 'today' ? 'on' : ''}`} onClick={() => go('today')}>TODAY</button>
        <button className={tab === 'menu' ? 'on' : ''} onClick={() => go('menu')} aria-label="Menu"><Menu size={30} /></button>
        <button className={`m-display ${tab === 'someday' ? 'on' : ''}`} onClick={() => go('someday')}>BRANCH</button>
      </nav>

      {openTask && (
        <MobileTaskSheet
          task={openTask}
          onSave={updates => onEdit(openTask.id, updates)}
          onDelete={() => onDelete(openTask.id)}
          onClose={() => setOpenTask(null)}
        />
      )}
    </div>
  )
}
