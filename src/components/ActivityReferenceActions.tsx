import { useId, useState } from "react"
import { Files, Users } from "lucide-react"
import { ACTIVITY_CASTS_BY_ID } from "../data/activityCasts"
import { TRANSLATIONS } from "../i18n"
import type { Activity, Language } from "../types"
import { ActivityCastList } from "./ActivityArchiveReferences"
import ActivityDisclosureButton from "./ActivityDisclosureButton"
import { ActivityResourceList, getActivityResources } from "./ActivityResourcesDisclosure"

export default function ActivityReferenceActions({ activity, lang }: { activity: Activity; lang: Language }) {
  const id = useId()
  const [open, setOpen] = useState({ cast: false, resources: false })
  const t = TRANSLATIONS[lang]
  const cast = ACTIVITY_CASTS_BY_ID.get(activity.id)
  const resources = getActivityResources(activity.id)
  const actions = [
    cast?.members.length ? {
      key: "cast" as const,
      label: t.activity_cast,
      icon: Users,
      count: cast.members.length,
      content: <ActivityCastList activity={activity} cast={cast} lang={lang} />,
    } : null,
    resources.length ? {
      key: "resources" as const,
      label: t.related_resources,
      shortLabel: t.related_resources_short,
      icon: Files,
      count: resources.reduce((total, item) => total + item.links.length, 0),
      content: <ActivityResourceList activityId={activity.id} resources={resources} lang={lang} />,
    } : null,
  ].filter(action => action !== null)

  if (!actions.length) return null

  return <div className="mt-3">
    <div className="flex flex-wrap items-center gap-x-1 gap-y-2 sm:gap-x-2">
      {actions.map(({ key, label, shortLabel, icon: Icon, count }) => <ActivityDisclosureButton
        key={key}
        label={label}
        shortLabel={shortLabel}
        icon={<Icon className="h-3.5 w-3.5" aria-hidden="true" />}
        count={count}
        open={open[key]}
        panelId={`${id}-${key}`}
        onClick={() => setOpen(current => ({ ...current, [key]: !current[key] }))}
      />)}
    </div>
    {actions.map(({ key, content }) => <div key={key} id={`${id}-${key}`} hidden={!open[key]} className="mt-3">
      {open[key] && content}
    </div>)}
  </div>
}
