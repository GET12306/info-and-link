import PERFORMER_DATA from "./performers.yaml"
import type { Performer } from "../types"

export { COCO_PERFORMER_ID } from "../utils/activityCastSchedule"
export const PERFORMERS = PERFORMER_DATA as Performer[]
export const PERFORMERS_BY_ID = new Map(PERFORMERS.map(performer => [performer.id, performer]))
