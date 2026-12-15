import type { Activity, ActivityCast } from "../types"
import { getActivityOccurrences, type ActivityOccurrence } from "./activitySchedule"

export const COCO_PERFORMER_ID = "hayashi-coco"

export type CastPerformance = ActivityOccurrence & ({ id: string } | { startAt: string })

export function getCastPerformances(occurrences: ActivityOccurrence[]) {
  return occurrences.filter((item): item is CastPerformance => Boolean(item.id || item.startAt))
}

export function castPerformanceKey(performance: CastPerformance) {
  return performance.id ?? performance.startAt ?? performance.date
}

export function getSharedCastPerformances(activity: Activity, cast: ActivityCast) {
  const performances = getCastPerformances(getActivityOccurrences(activity))
  const coco = cast.members.find(member => member.performerId === COCO_PERFORMER_ID)
  // The activity schedule already describes Coco's appearances unless the roster specifies a subset.
  const cocoPerformances = coco?.performances ? new Set(coco.performances) : null
  const sharedCandidates = cocoPerformances
    ? performances.filter(performance => cocoPerformances.has(castPerformanceKey(performance)))
    : performances

  return new Map(cast.members.map(member => {
    const selected = member.performances ? new Set(member.performances) : null
    const shared = selected
      ? sharedCandidates.filter(performance => selected.has(castPerformanceKey(performance)))
      : cast.defaultPerformances === "all" ? sharedCandidates : []
    return [member.performerId, shared]
  }))
}
