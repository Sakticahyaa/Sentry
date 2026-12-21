import { useState, useEffect, useCallback } from 'react'
import type { Task, TaskInsert, TaskUpdate, Filters } from '../types/task'
import { fetchTasks, createTask, updateTask, deleteTask, bulkUpdateTasks, reorderTasks } from '../lib/supabase'

const defaultFilters: Filters = {
  branch: null,
  status: null,
  search: '',
  assigned_date_from: null,
  assigned_date_to: null,
}

export function useTasks(initialFilters?: Partial<Filters>, enabled = true) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  // True only once tasks have really been fetched (not while signed out / before auth resolves)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<Filters>({ ...defaultFilters, ...initialFilters })

  const load = useCallback(async () => {
    if (!enabled) { setLoaded(false); setLoading(false); return }
    setLoading(true)
    setError(null)
    try {
      const data = await fetchTasks(filters)
      setTasks(data)
      setLoaded(true)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [filters, enabled])

  useEffect(() => {
    load()
  }, [load])

  const addTask = async (task: Partial<TaskInsert>): Promise<void> => {
    const created = await createTask(task)
    setTasks(prev => [created, ...prev])
  }

  const editTask = async (id: string, updates: TaskUpdate): Promise<void> => {
    const updated = await updateTask(id, updates)
    setTasks(prev => prev.map(t => (t.id === id ? updated : t)))
  }

  const removeTask = async (id: string) => {
    await deleteTask(id)
    setTasks(prev => prev.filter(t => t.id !== id))
  }

  const bulkUpdate = async (ids: string[], updates: TaskUpdate) => {
    await bulkUpdateTasks(ids, updates)
    setTasks(prev =>
      prev.map(t => (ids.includes(t.id) ? { ...t, ...updates } : t))
    )
  }

  const reorder = async (updates: { id: string; order: number }[]) => {
    setTasks(prev => {
      const map = new Map(updates.map(u => [u.id, u.order]))
      return prev.map(t => map.has(t.id) ? { ...t, order: map.get(t.id)! } : t)
    })
    await reorderTasks(updates)
  }

  const updateFilter = (key: keyof Filters, value: Filters[keyof Filters]) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const clearFilters = () => setFilters(defaultFilters)

  return {
    tasks,
    loading,
    loaded,
    error,
    filters,
    reload: load,
    addTask,
    editTask,
    removeTask,
    bulkUpdate,
    reorder,
    updateFilter,
    clearFilters,
    setTasks,
  }
}
