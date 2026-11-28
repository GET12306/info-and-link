import CAST_DATA from "./activity-casts.yaml"
import type { ActivityCast } from "../types"

export const ACTIVITY_CASTS = CAST_DATA as ActivityCast[]
export const ACTIVITY_CASTS_BY_ID = new Map(ACTIVITY_CASTS.map(cast => [cast.activityId, cast]))
