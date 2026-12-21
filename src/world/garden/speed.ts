import { createContext, useContext } from 'react'
export const Speed = createContext(1)
export function useSpeed() {
  return useContext(Speed)
}
