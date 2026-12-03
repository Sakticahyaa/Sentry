import { useEffect } from 'react'
import { X } from 'lucide-react'

interface Props {
  title: string
  subtitle?: string
  width?: number
  onClose: () => void
  children: React.ReactNode
  footer?: React.ReactNode
}

/** Right-hand panel on desktop, full screen on phones. */
export function SidePanel({ title, subtitle, width = 360, onClose, children, footer }: Props) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [onClose])

  return (
    <>
      <div className="fixed inset-0 z-[70]" style={{ background: 'rgba(0,0,0,0.35)' }} onClick={onClose} />
      <div
        className="fixed top-0 right-0 h-full z-[71] flex flex-col bg-white"
        style={{ width: `min(${width}px, 100vw)`, boxShadow: '-12px 0 40px rgba(0,0,0,0.15)', paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="panel-head shrink-0">
          <div>
            <div className="display" style={{ fontSize: 26 }}>{title}</div>
            {subtitle && <div className="section-label mt-1">{subtitle}</div>}
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5" aria-label="Close"><X size={22} /></button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="shrink-0" style={{ borderTop: '1px solid var(--border)', paddingBottom: 'env(safe-area-inset-bottom)' }}>{footer}</div>}
      </div>
    </>
  )
}
