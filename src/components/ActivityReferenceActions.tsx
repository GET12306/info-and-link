import { useId, useState } from "react"
import { Files } from "lucide-react"
import { TRANSLATIONS } from "../i18n"
import type { Activity, Language } from "../types"
import ActivityDisclosureButton from "./ActivityDisclosureButton"
import { ActivityResourceList, getActivityResources } from "./ActivityResourcesDisclosure"
import AddToCalendar from "./AddToCalendar"
import ProgramEpisodes from "./ProgramEpisodes"
import { hasEpisodeArchive } from "../utils/programEpisodes"

export default function ActivityReferenceActions({ activity, lang, now }: {
  activity: Activity
  lang: Language
  now: string
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const t = TRANSLATIONS[lang]
  const resources = getActivityResources(activity.id)
  const button = resources.length > 0 && <ActivityDisclosureButton
    label={t.related_resources}
    shortLabel={t.related_resources_short}
    icon={<Files className="h-3.5 w-3.5" aria-hidden="true" />}
    count={resources.reduce((total, item) => total + item.links.length, 0)}
    open={open}
    panelId={id}
    onClick={() => setOpen(value => !value)}
  />
  const panel = button && <div id={id} hidden={!open} className="mt-3 rounded border grid-line p-3">
    {open && <ActivityResourceList activityId={activity.id} resources={resources} lang={lang} />}
  </div>
  const episodes = hasEpisodeArchive(activity)
  return <div className="activity-actions">
    {!episodes && !activity.recurrence
      ? <AddToCalendar activity={activity} lang={lang} now={now} extraAction={button} extraPanel={panel} />
      : <>
        {episodes && activity.program?.showSchedule !== false &&
          <ProgramEpisodes activity={activity} lang={lang} scope="all" showResources={false} />}
        {button && <div className="mt-3">{button}{panel}</div>}
      </>}
  </div>
}
