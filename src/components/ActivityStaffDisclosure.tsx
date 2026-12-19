import { Link } from "react-router-dom"
import { STAFF_BY_ACTIVITY, STAFF_BY_ID, staffRoles } from "../data/activityStaff"
import { TRANSLATIONS } from "../i18n"
import type { Language } from "../types"
import { localizedText } from "../utils/localizedText"
import { CatalogDisclosure } from "./ArchiveCatalog"

export default function ActivityStaffDisclosure({ activityId, lang }: { activityId: string; lang: Language }) {
  const credits = STAFF_BY_ACTIVITY.get(activityId)
  if (!credits?.length) return null
  return <CatalogDisclosure label={TRANSLATIONS[lang].staff_count.replace("{count}", String(credits.length))}>
    <ActivityStaffList activityId={activityId} lang={lang} />
  </CatalogDisclosure>
}

export function ActivityStaffList({ activityId, lang }: { activityId: string; lang: Language }) {
  const credits = STAFF_BY_ACTIVITY.get(activityId)
  if (!credits?.length) return null
  return (
    <dl className="grid grid-cols-[fit-content(40%)_minmax(0,1fr)] gap-x-3 gap-y-2 break-words text-sm leading-5">
      {credits.map(credit => {
        const profile = STAFF_BY_ID.get(credit.staffId)
        if (!profile) return null
        return <div key={profile.id} className="contents">
          <dt className="text-xs leading-5 text-coco-ink/55">{staffRoles(credit, lang)}</dt>
          <dd>
            <Link to={`/museum/staff/${profile.id}`} className="hover:text-coco-accent">
              {localizedText(profile.name, lang)}
            </Link>
            {credit.detail && <span className="block text-xs leading-5 text-coco-ink/55">{localizedText(credit.detail, lang)}</span>}
          </dd>
        </div>
      })}
    </dl>
  )
}
