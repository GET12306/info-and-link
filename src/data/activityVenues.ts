import ACTIVITIES from "./activities"
import { indexActivitiesByVenue } from "../utils/activityIndex"

export const ACTIVITIES_BY_VENUE = indexActivitiesByVenue(ACTIVITIES)
