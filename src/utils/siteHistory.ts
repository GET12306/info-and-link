import type { Location, NavigationType } from "react-router-dom"

type HistoryEntry = Pick<Location, "key" | "pathname" | "search" | "hash">

export interface SiteHistory {
  entries: HistoryEntry[]
  index: number
}

function sameEntry(a: HistoryEntry, b: HistoryEntry) {
  return a.key === b.key && a.pathname === b.pathname && a.search === b.search && a.hash === b.hash
}

export function trackSiteLocation(history: SiteHistory, location: HistoryEntry, action: NavigationType): SiteHistory {
  if (sameEntry(history.entries[history.index], location)) return history

  if (action === "POP") {
    const index = history.entries.findIndex(entry => sameEntry(entry, location))
    // Unknown entries may precede the app or belong to a fresh load.
    return index < 0 ? { entries: [location], index: 0 } : { entries: history.entries, index }
  }

  if (action === "REPLACE") {
    return {
      entries: history.entries.map((entry, index) => index === history.index ? location : entry),
      index: history.index,
    }
  }

  const entries = [...history.entries.slice(0, history.index + 1), location]
  return { entries, index: entries.length - 1 }
}

export function previousSitePage(history: SiteHistory, location: HistoryEntry) {
  if (!sameEntry(history.entries[history.index], location)) return undefined
  for (let index = history.index - 1; index >= 0; index--) {
    const entry = history.entries[index]
    if (entry.pathname !== location.pathname) return { entry, delta: index - history.index }
  }
}
