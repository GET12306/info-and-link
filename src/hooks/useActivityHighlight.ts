import { useLocation } from "react-router-dom"
import { useRestoredLocation } from "../components/PageScroll"
import { useEffect, useState } from "react"

export function useActivityHighlight(activityId: string | undefined, prefix: string, navigationState: unknown) {
  const restored = useRestoredLocation(useLocation().key)
  const [highlighted, setHighlighted] = useState<string | null>(null)
  useEffect(() => {
    if (!activityId) return
    let timeout: number | undefined
    const frame = requestAnimationFrame(() => {
      const element = document.getElementById(`${prefix}${activityId}`)
      if (!element) return
      if (!restored) element.scrollIntoView({ behavior: "smooth", block: "center" })
      setHighlighted(activityId)
      timeout = window.setTimeout(() => setHighlighted(null), 2000)
    })
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timeout)
    }
  }, [activityId, prefix, navigationState, restored])
  return highlighted
}
