import { closestCenter, pointerWithin, type CollisionDetection } from '@dnd-kit/core'

/** Droppable ids for whole days look like `day:yyyy-MM-dd` */
export const DAY_PREFIX = 'day:'
export const dayId = (key: string) => DAY_PREFIX + key
export const dayFromId = (id: unknown) =>
  typeof id === 'string' && id.startsWith(DAY_PREFIX) ? id.slice(DAY_PREFIX.length) : null

/** Prefer the task row under the pointer, then the day under it, then the nearest row */
export const taskOrDay: CollisionDetection = args => {
  const hits = pointerWithin(args)
  const rows = hits.filter(h => dayFromId(h.id) === null)
  if (rows.length) return rows
  if (hits.length) return hits
  return closestCenter({
    ...args,
    droppableContainers: args.droppableContainers.filter(c => dayFromId(c.id) === null),
  })
}
