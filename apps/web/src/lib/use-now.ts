import { useEffect, useState } from "react"

/** The instant the component first drew; relative dates stay put across re-renders. */
export function useNow(): Date {
  const [now] = useState(() => new Date())
  return now
}

/** The current time in milliseconds, renewed every `intervalMs`, for countdowns. */
export function useTicker(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now())
    }, intervalMs)
    return () => {
      clearInterval(timer)
    }
  }, [intervalMs])
  return now
}
