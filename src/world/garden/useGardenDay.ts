import { useEffect, useState } from 'react'
import { localDay } from '@/content/progression'

export function useGardenDay() {
  const [date, set] = useState(() => new Date())
  useEffect(() => {
    let timer: number
    function refresh() {
      const now = new Date()
      set((old) => (localDay(old) === localDay(now) ? old : now))
      clearTimeout(timer)
      timer = window.setTimeout(refresh, +new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - +now + 50)
    }
    refresh()
    document.addEventListener('pointerdown', refresh, true)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('pointerdown', refresh, true)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  return date
}
