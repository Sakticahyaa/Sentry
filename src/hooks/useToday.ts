import { useEffect, useState } from 'react'
import { format } from 'date-fns'

const todayKey = () => format(new Date(), 'yyyy-MM-dd')

/**
 * Today's date as 'yyyy-MM-dd' that updates when the day changes.
 * Timers don't run while an installed phone app sits in the background,
 * so it also re-checks whenever the app comes back into view.
 */
export function useToday(): string {
  const [today, setToday] = useState(todayKey)

  useEffect(() => {
    const check = () => setToday(prev => {
      const now = todayKey()
      return now === prev ? prev : now
    })
    const onVisible = () => { if (document.visibilityState === 'visible') check() }

    const timer = setInterval(check, 60_000)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', check)
    window.addEventListener('pageshow', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', check)
      window.removeEventListener('pageshow', check)
    }
  }, [])

  return today
}
