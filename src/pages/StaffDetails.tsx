import { useParams } from "react-router-dom"
import ActivityIndexEntry from "../components/ActivityIndexEntry"
import { ArchiveCatalog, CatalogGrid } from "../components/ArchiveCatalog"
import ACTIVITIES from "../data/activities"
import { STAFF_BY_ACTIVITY, STAFF_BY_ID, staffRoles } from "../data/activityStaff"
import useJapanNow from "../hooks/useJapanNow"
import { TRANSLATIONS } from "../i18n"
import type { Language } from "../types"
import { sortActivityRecords } from "../utils/activityIndex"
import { localizedText } from "../utils/localizedText"

export default function StaffDetails({ lang }: { lang: Language }) {
  const { staffId = "" } = useParams()
  const profile = STAFF_BY_ID.get(staffId)
  const t = TRANSLATIONS[lang]
  const now = useJapanNow()
  const records = sortActivityRecords(ACTIVITIES.flatMap(activity => {
    const credit = STAFF_BY_ACTIVITY.get(activity.id)?.find(item => item.staffId === staffId)
    return credit ? [{ activity, credit }] : []
  }), item => item.activity)

  return <ArchiveCatalog title={profile ? localizedText(profile.name, lang) : t.staff_not_found}
    lang={lang} backTo="/museum/activities" backLabel={t.past_activities}>
    {profile && <>
      <p className="text-xs text-coco-ink/55">{t.activity_record_count.replace("{count}", String(records.length))}</p>
      <CatalogGrid>
        {records.map(({ activity, credit }) => <ActivityIndexEntry key={activity.id} activity={activity} lang={lang} now={now}>
          <p className="mt-2 text-sm">{staffRoles(credit, lang)}</p>
          {credit.detail && <p className="mt-1 text-xs text-coco-ink/55">{localizedText(credit.detail, lang)}</p>}
        </ActivityIndexEntry>)}
      </CatalogGrid>
    </>}
  </ArchiveCatalog>
}
