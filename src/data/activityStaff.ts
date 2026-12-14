import PROFILES from "./staff.yaml"
import PRODUCTIONS from "./activity-staff.yaml"
import type { ActivityStaff, Language, StaffCredit, StaffProfile } from "../types"

export const STAFF_BY_ID = new Map((PROFILES as StaffProfile[]).map(profile => [profile.id, profile]))
export const ACTIVITY_STAFF = PRODUCTIONS as ActivityStaff[]
export const STAFF_BY_ACTIVITY = new Map(ACTIVITY_STAFF.map(({ activityId, credits }) => [activityId, credits]))

export function staffRoles(credit: StaffCredit, lang: Language) {
  return credit.roles.map(role => role[lang]).join(lang === "ja" ? "・" : " / ")
}
