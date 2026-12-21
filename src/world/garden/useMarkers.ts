import { useCallback, useEffect, useRef, useState } from 'react'
import { updateProgress } from '@/data'
import type { Flags } from '../mail/logic'

// Keep the two actions that cannot wait for the next screen durable across an immediate reload.
export function useMarkers(id: string) {
  const key = 'jardin-pendiente:' + id
  const [initial] = useState<Flags>(() => {
    try {
      const keys = JSON.parse(localStorage.getItem(key) ?? '[]')
      return Object.fromEntries(
        keys.filter((k: string) => /^(pausa:\d+:\d+|ayuda:\d+:\d+:\d+)$/.test(k)).map((k: string) => [k, true]),
      )
    } catch {
      return {}
    }
  })
  const pending = useRef(new Set(Object.keys(initial)))
  const [markers, set] = useState(initial)
  const [failed, error] = useState(false)
  const flush = useCallback(async () => {
    const keys = [...pending.current]
    if (!keys.length) return
    const save = () => {
      try {
        if (pending.current.size) localStorage.setItem(key, JSON.stringify([...pending.current]))
        else localStorage.removeItem(key)
      } catch {
        /* IndexedDB remains available */
      }
    }
    save()
    try {
      await updateProgress(id, (p) => ({
        ...p,
        flags: { ...p.flags, ...Object.fromEntries(keys.map((k) => [k, true])) },
      }))
      for (const k of keys) pending.current.delete(k)
      save()
      error(false)
    } catch {
      error(true)
    }
  }, [id, key])
  useEffect(() => {
    if (pending.current.size) queueMicrotask(() => void flush())
  }, [flush])
  function mark(k: string) {
    if (markers[k]) return
    pending.current.add(k)
    set((old) => ({ ...old, [k]: true }))
    void flush()
  }
  return { markers, mark, failed, flush }
}
