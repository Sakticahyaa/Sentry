import { useEffect } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg'
}

export function Modal({ open, onClose, title, children, size = 'md' }: ModalProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    if (open) document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onClose])

  if (!open) return null

  const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0" style={{ background: 'rgba(0,0,0,0.35)' }} onClick={onClose} />
      <div
        className={`relative w-full ${widths[size]} rounded-t-2xl sm:rounded-2xl overflow-hidden`}
        style={{ background: '#ffffff', boxShadow: '0 20px 60px rgba(0,0,0,0.25)' }}
      >
        <div className="panel-head">
          <h2 className="display" style={{ fontSize: 24 }}>{title}</h2>
          <button onClick={onClose} className="btn-ghost p-1.5" aria-label="Close"><X size={20} /></button>
        </div>
        <div className="px-5 py-5 overflow-y-auto" style={{ maxHeight: '80dvh' }}>{children}</div>
      </div>
    </div>
  )
}
