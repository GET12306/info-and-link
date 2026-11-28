import { Link } from "react-router-dom"
import type { ReactNode } from "react"
import type { Activity, Language } from "../types"
import { TRANSLATIONS } from "../i18n"
import { activityRecordPath } from "../utils/activityIndex"
import { getActivityDisplaySchedule } from "../utils/activityDisplaySchedule"
import { getActivityCategoryLabel } from "../utils/categoryLabels"
import { CatalogEntry, CatalogEntryTitle } from "./ArchiveCatalog"

export default function ActivityIndexEntry({ activity, lang, now, children }: {
  activity: Activity
  lang: Language
  now: string
  children?: ReactNode
}) {
  return <CatalogEntry>
    <div className="mb-2 flex flex-wrap gap-x-3 text-xs leading-5 text-coco-ink/55">
      <span>{getActivityDisplaySchedule(activity) ?? activity.scheduleLabel}</span>
      <span>{getActivityCategoryLabel(activity.category, TRANSLATIONS[lang])}</span>
    </div>
    <CatalogEntryTitle>
      <Link to={activityRecordPath(activity, now)} className="transition-colors hover:text-coco-accent">
        {activity.title[lang]}
      </Link>
    </CatalogEntryTitle>
    {children}
  </CatalogEntry>
}
