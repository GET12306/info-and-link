import { createContext, useContext, useLayoutEffect, useRef, type ReactNode } from "react"
import type { Location, NavigationType } from "react-router-dom"

const RestoredLocationContext = createContext<string | undefined>(undefined)

export function useRestoredLocation(locationKey: string) {
  return useContext(RestoredLocationContext) === locationKey
}

export function PageScroll({ location, action, positions, children }: {
  location: Location
  action: NavigationType
  positions: Map<string, number>
  children: ReactNode
}) {
  const initialLocation = useRef(location.key)
  const restored = useRef(action === "POP" && positions.has(location.key))
  const activeKey = useRef(location.key)

  // This component mounts with the entering route, after the outgoing animation.
  useLayoutEffect(() => {
    window.scrollTo({ top: positions.get(initialLocation.current) ?? 0, behavior: "instant" })
  }, [positions])

  useLayoutEffect(() => {
    activeKey.current = location.key
    const save = () => positions.set(activeKey.current, window.scrollY)
    window.addEventListener("scroll", save, { passive: true })
    return () => {
      save()
      window.removeEventListener("scroll", save)
    }
  }, [location.key, positions])

  return <RestoredLocationContext.Provider value={restored.current ? initialLocation.current : undefined}>
    {children}
  </RestoredLocationContext.Provider>
}
