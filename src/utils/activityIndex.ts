import type { Activity, ActivityCast } from "../types"
import { getSharedCastPerformances, type TimedPerformance } from "./activityCastSchedule"
import { getActivityOccurrences } from "./activitySchedule"
import { getActivityStatus } from "./activityStatus"

export function indexActivitiesByVenue(activities: Activity[]) {
  const index = new Map<string, Activity[]>()
  for (const activity of activities) {
    for (const id of new Set(activity.venueIds)) {
      const records = index.get(id) ?? []
      records.push(activity)
      index.set(id, records)
    }
  }
  return index
}

export function indexActivitiesByPerformer(activities: Activity[], casts: ActivityCast[]) {
  const activitiesById = new Map(activities.map(activity => [activity.id, activity]))
  const index = new Map<string, { activity: Activity; member: ActivityCast["members"][number]; sharedPerformances: TimedPerformance[] }[]>()
  for (const cast of casts) {
    const activity = activitiesById.get(cast.activityId)
    if (!activity) continue
    const shared = getSharedCastPerformances(activity, cast)
    for (const member of cast.members) {
      const records = index.get(member.performerId) ?? []
      records.push({ activity, member, sharedPerformances: shared.get(member.performerId) ?? [] })
      index.set(member.performerId, records)
    }
  }
  return index
}

export function sortActivityRecords<T>(records: T[], getActivity: (record: T) => Activity) {
  return records.map(record => ({
    record,
    start: getActivityOccurrences(getActivity(record))[0]?.startInstant ?? -Infinity,
  })).sort((a, b) => b.start - a.start).map(({ record }) => record)
}

export function activityRecordPath(activity: Activity, now: string) {
  const path = getActivityStatus(activity, now) === "past" ? "/museum/activities" : "/activities"
  return `${path}?activity=${encodeURIComponent(activity.id)}`
}

export function matchesDirectoryQuery(query: string, values: (string | undefined)[]) {
  const normalize = (value: string) => value.normalize("NFKC").toLowerCase().replace(/\s+/g, "")
  const needle = normalize(query)
  return !needle || values.some(value => value && normalize(value).includes(needle))
}
