import { createContext, useContext, useState, useLayoutEffect, useRef, type ReactNode } from "react"
import { useIsPresent } from "motion/react"
import { ArrowLeft } from "lucide-react"
import { createPath, Link, useLocation, useNavigate, useNavigationType } from "react-router-dom"
import { TRANSLATIONS } from "../i18n"
import type { Language } from "../types"
import { previousSitePage, trackSiteLocation, type SiteHistory } from "../utils/siteHistory"

const SiteHistoryContext = createContext<SiteHistory | null>(null)

export function SiteNavigation({ children }: { children: ReactNode }) {
  const location = useLocation()
  const action = useNavigationType()
  const [history, setHistory] = useState<SiteHistory>(() => ({ entries: [location], index: 0 }))
  const updated = trackSiteLocation(history, location, action)
  if (updated !== history) setHistory(updated)

  return <SiteHistoryContext.Provider value={updated}>{children}</SiteHistoryContext.Provider>
}

export function usePreviousSitePage() {
  const history = useContext(SiteHistoryContext)
  const location = useLocation()
  return history ? previousSitePage(history, location) : undefined
}

export type BackDestination = { to: string; label: string }

export function SiteBackLink({ lang, fallback, className }: {
  lang: Language
  fallback?: BackDestination
  className?: string
}) {
  const previous = usePreviousSitePage()
  const navigate = useNavigate()
  const isPresent = useIsPresent()
  const currentDestination = previous ? { to: createPath(previous.entry), label: TRANSLATIONS[lang].back } : fallback
  const lastDestination = useRef(currentDestination)
  useLayoutEffect(() => {
    if (isPresent) lastDestination.current = currentDestination
  }, [currentDestination, isPresent])
  const destination = isPresent ? currentDestination : lastDestination.current
  if (!destination) return null

  return <Link to={destination.to} replace className={className} onClick={event => {
    if (!previous || event.defaultPrevented || event.button !== 0 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    navigate(previous.delta)
  }}>
    <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    {destination.label}
  </Link>
}
