import { useState } from "react"

/** The instant the component first drew; relative dates stay put across re-renders. */
export function useNow(): Date {
  const [now] = useState(() => new Date())
  return now
}
