import { useState, useEffect } from 'react'
import { LogOut, Settings, PanelLeftClose, PanelLeftOpen, X, Plus, Columns } from 'lucide-react'
import type { Branch, ViewType } from '../types/task'
import { useBranchList } from '../hooks/useBranches'
import { BranchMark } from './ui/BranchMark'

interface SidebarProps {
  view: ViewType
  onViewChange: (v: ViewType) => void
  activeBranch: Branch | null
  onBranchChange: (b: Branch | null) => void
  onAddTask: () => void
  onManageBranches: () => void
  onSwitchToTeux: () => void
  onSignOut: () => void
  mobileOpen?: boolean
  onMobileClose?: () => void
}

const VIEWS: { id: ViewType; label: string; short: string }[] = [
  { id: 'daily',  label: 'DAILY',  short: 'D' },
  { id: 'board',  label: 'BOARD',  short: 'B' },
  { id: 'branch', label: 'BRANCH', short: 'R' },
]

const GOLD = 'var(--gold)'

export function Sidebar({
  view, onViewChange, activeBranch, onBranchChange,
  onAddTask, onManageBranches, onSwitchToTeux, onSignOut,
  mobileOpen = false, onMobileClose,
}: SidebarProps) {
  const branches = useBranchList()
  const [expanded, setExpanded] = useState(true)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    setIsMobile(mq.matches)
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  const open = isMobile ? true : expanded
  const W = isMobile ? 240 : (expanded ? 200 : 56)
  const after = () => { if (isMobile) onMobileClose?.() }

  const item = (active: boolean): React.CSSProperties => ({
    display: 'flex', alignItems: 'center', gap: 10, width: '100%',
    justifyContent: open ? 'flex-start' : 'center',
    padding: open ? '8px 12px' : '8px 0', borderRadius: 10,
    color: active ? GOLD : 'rgba(255,255,255,0.75)',
    background: active ? 'rgba(255,255,255,0.08)' : 'transparent',
    transition: 'all 0.15s ease',
  })

  const inner = (
    <div className="flex flex-col h-full text-white" style={{ width: W, background: '#000' }}>
      <div className="flex items-center shrink-0 px-4" style={{ height: 60, justifyContent: open ? 'space-between' : 'center' }}>
        {open && <span className="display" style={{ fontSize: 24 }}>SENTRY<span style={{ color: GOLD }}>.</span></span>}
        <button
          onClick={isMobile ? onMobileClose : () => setExpanded(e => !e)}
          className="p-1 rounded-full hover:bg-white/10"
          style={{ color: 'rgba(255,255,255,0.6)' }}
        >
          {isMobile ? <X size={18} /> : expanded ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
        </button>
      </div>

      <div className="px-3 space-y-1.5">
        <button onClick={onSwitchToTeux} style={item(false)} title="Hall" className="hover:bg-white/10">
          <Columns size={16} />
          {open && <span className="display" style={{ fontSize: 19 }}>HALL</span>}
        </button>
        <button
          onClick={() => { onAddTask(); after() }}
          className="w-full flex items-center justify-center gap-2 rounded-full transition-opacity hover:opacity-90"
          style={{ height: 40, background: GOLD, color: '#000' }}
          title="New to-do"
        >
          <Plus size={17} strokeWidth={2.5} />
          {open && <span className="display" style={{ fontSize: 18 }}>NEW TO-DO</span>}
        </button>
      </div>

      <div className="px-3 mt-5">
        {open && <div className="section-label px-3 mb-1.5" style={{ color: 'rgba(255,255,255,0.4)' }}>Control</div>}
        {VIEWS.map(v => {
          const active = view === v.id && (v.id !== 'branch' || activeBranch === null)
          return (
            <button key={v.id} onClick={() => { onViewChange(v.id); if (v.id === 'branch') onBranchChange(null); after() }} style={item(active)} className={active ? '' : 'hover:bg-white/10'} title={v.label}>
              <span className="display" style={{ fontSize: open ? 20 : 18 }}>{open ? v.label : v.short}</span>
            </button>
          )
        })}
      </div>

      <div className="px-3 mt-5 flex-1 overflow-y-auto">
        <div className="flex items-center justify-between px-3 mb-1.5">
          {open && <span className="section-label" style={{ color: 'rgba(255,255,255,0.4)' }}>Branches</span>}
          <button onClick={() => { onManageBranches(); after() }} title="Manage branches" className="p-1 rounded-full hover:bg-white/10" style={{ color: 'rgba(255,255,255,0.5)' }}>
            <Settings size={13} />
          </button>
        </div>
        {branches.map(b => {
          const active = view === 'branch' && activeBranch === b.name
          return (
            <button
              key={b.id}
              onClick={() => { onBranchChange(b.name); onViewChange('branch'); after() }}
              style={item(active)}
              className={active ? '' : 'hover:bg-white/10'}
              title={b.name}
            >
              <BranchMark color={b.color} outline={b.outline} size="sm" />
              {open && <span className="truncate text-sm font-bold">{b.name}</span>}
            </button>
          )
        })}
      </div>

      <div className="p-3">
        <button onClick={onSignOut} style={item(false)} className="hover:bg-white/10" title="Sign out">
          <LogOut size={15} />
          {open && <span className="text-sm font-bold">Sign out</span>}
        </button>
      </div>
    </div>
  )

  if (isMobile) {
    if (!mobileOpen) return null
    return (
      <>
        <div className="fixed inset-0 z-40" style={{ background: 'rgba(0,0,0,0.4)' }} onClick={onMobileClose} />
        <div className="fixed inset-y-0 left-0 z-50 flex flex-col">{inner}</div>
      </>
    )
  }

  return (
    <aside className="shrink-0 flex flex-col h-screen sticky top-0 overflow-hidden" style={{ width: W, transition: 'width 0.2s ease', background: '#000' }}>
      {inner}
    </aside>
  )
}
