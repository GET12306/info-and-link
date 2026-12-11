import type { Activity } from "../types"
import { getActivityOccurrences } from "./activitySchedule"
import { dateTimeForViewer, viewerTimeZone } from "./timeZone"

export function findActivityAnniversaries(activities: Activity[], today: string, timeZone = viewerTimeZone()) {
  const monthDay = today.slice(5)
  return activities.flatMap(activity => {
    if (activity.category === "Program") return []
    const dates = new Set<string>()
    for (const occurrence of getActivityOccurrences(activity)) {
      const date = occurrence.allDay ? occurrence.date : dateTimeForViewer(occurrence.startInstant, timeZone).slice(0, 10)
      if (date < today && date.slice(5) === monthDay) dates.add(date)
    }
    return [...dates].map(date => ({ activity, date }))
  }).sort((a, b) => b.date.localeCompare(a.date))
}
