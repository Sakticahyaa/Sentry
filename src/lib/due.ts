import { format } from 'date-fns'
import type { Task } from '../types/task'

const todayKey = () => format(new Date(), 'yyyy-MM-dd')

/** Past its expected-done date and still not done */
export const isOverdue = (t: Pick<Task, 'due_date' | 'status'>) =>
  !!t.due_date && t.status !== 'Done' && t.due_date < todayKey()

export const dueLabel = (d: string) => 'Due ' + format(new Date(d + 'T00:00:00'), 'd MMM')
