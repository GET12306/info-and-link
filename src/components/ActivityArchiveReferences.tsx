import { Link } from "react-router-dom"
import type { Activity, ActivityCast, Language } from "../types"
import { ACTIVITY_CASTS_BY_ID } from "../data/activityCasts"
import { COCO_PERFORMER_ID, PERFORMERS_BY_ID } from "../data/performers"
import { localizedText } from "../utils/localizedText"
import { getSharedCastPerformances } from "../utils/activityCastSchedule"
import { TRANSLATIONS } from "../i18n"
import { CatalogDisclosure, CatalogTextLink } from "./ArchiveCatalog"

export function CastScheduleLabel({ count, lang }: { count: number; lang: Language }) {
  const t = TRANSLATIONS[lang]
  return <span className="text-xs text-coco-ink/55">
    {count ? t.cast_shared_count.replace("{count}", String(count)) : t.cast_no_shared}
  </span>
}

export function ActivityCastList({ activity, cast, lang }: { activity: Activity; cast: ActivityCast; lang: Language }) {
  const t = TRANSLATIONS[lang]
  const shared = getSharedCastPerformances(activity, cast)
  return <>
    {cast.coverage === "partial" && <p className="mb-2 text-xs leading-5 text-coco-ink/55">{t.cast_partial}</p>}
    <ul className="grid min-w-0 gap-x-4 gap-y-2 sm:grid-cols-2">
      {cast.members.map(member => {
        const performer = PERFORMERS_BY_ID.get(member.performerId)
        const name = performer ? localizedText(performer.name, lang) : member.performerId
        const role = localizedText(member.role, lang)
        return <li key={member.performerId} className="min-w-0 break-words text-sm">
          <div className="flex flex-wrap items-baseline gap-x-2">
            {performer && performer.id !== COCO_PERFORMER_ID
              ? <Link to={`/museum/performers/${performer.id}`} className="hover:text-coco-accent">{name}</Link>
              : <span>{name}</span>}
            {role && <span className="text-xs text-coco-ink/55">{role}</span>}
          </div>
          {member.performerId !== COCO_PERFORMER_ID &&
            <CastScheduleLabel count={shared.get(member.performerId)?.length ?? 0} lang={lang} />}
        </li>
      })}
    </ul>
  </>
}

export default function ActivityArchiveReferences({ activity, lang, showCast = false }: {
  activity: Activity
  lang: Language
  showCast?: boolean
}) {
  const t = TRANSLATIONS[lang]
  const cast = showCast ? ACTIVITY_CASTS_BY_ID.get(activity.id) : undefined
  return <>
    {cast && <CatalogDisclosure deferMount label={t.cast_count.replace("{count}", String(cast.members.length))}>
      <ActivityCastList activity={activity} cast={cast} lang={lang} />
    </CatalogDisclosure>}
    {!!activity.sources?.length && <CatalogDisclosure deferMount label={t.activity_sources}>
      <ul className="space-y-1">{activity.sources.map(source => <li key={source.url}>
        <CatalogTextLink href={source.url}>{localizedText(source.label, lang)}</CatalogTextLink>
      </li>)}</ul>
    </CatalogDisclosure>}
  </>
}
