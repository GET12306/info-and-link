import { activityResources } from "../data/activityResources"
import type { ActivityResource, Language } from "../types"
import { filterActivityResources, groupEpisodeResources } from "../utils/activityResources"
import { RelatedResourcesList } from "./RelatedResourcesDisclosure"
import ACTIVITIES from "../data/activities"
import { programEpisodeLabel } from "../utils/programEpisodes"
import { TRANSLATIONS } from "../i18n"
import { CatalogDisclosure } from "./ArchiveCatalog"

export function getActivityResources(activityId: string, performance?: string) {
  return filterActivityResources(activityResources, activityId).filter(item => performance === undefined || item.performance === performance)
}

export function ActivityResourceList({ activityId, resources, lang, groupByPerformance = true }: {
  activityId: string
  resources: ActivityResource[]
  lang: Language
  groupByPerformance?: boolean
}) {
  if (!groupByPerformance || !resources.some(item => item.performance)) {
    return <RelatedResourcesList resources={resources} lang={lang} />
  }
  const activity = ACTIVITIES.find(item => item.id === activityId)
  return groupEpisodeResources(resources, activity).map(group => group.key ? <CatalogDisclosure key={group.key} nested label={group.performance
      ? `${group.key.slice(0, 10)} · ${programEpisodeLabel(group.performance, lang)}` : group.key}>
      <RelatedResourcesList resources={group.resources} lang={lang} />
    </CatalogDisclosure> : <RelatedResourcesList key="general" resources={group.resources} lang={lang} />)
}

export default function ActivityResourcesDisclosure({ activityId, lang, performance }: {
  activityId: string
  lang: Language
  performance?: string
}) {
  const resources = getActivityResources(activityId, performance)
  if (!resources.length) return null
  const t = TRANSLATIONS[lang]
  const count = resources.reduce((total, item) => total + item.links.length, 0)
  return <CatalogDisclosure label={t.related_resources_link.replace("{count}", String(count))}>
    <ActivityResourceList activityId={activityId} resources={resources} lang={lang} groupByPerformance={performance === undefined} />
  </CatalogDisclosure>
}
