import { Link } from "react-router-dom"
import { ExternalLink } from "lucide-react"
import type { Activity, ActivityCastMember, Language } from "../types"
import { ACTIVITY_CASTS_BY_ID } from "../data/activityCasts"
import { COCO_PERFORMER_ID, PERFORMERS_BY_ID } from "../data/performers"
import { localizedText } from "../utils/localizedText"
import { TRANSLATIONS } from "../i18n"
import { CatalogDisclosure, CatalogTextLink } from "./ArchiveCatalog"

export function CastEvidence({ member, lang }: { member: ActivityCastMember; lang: Language }) {
  const t = TRANSLATIONS[lang]
  const evidence = member.sharedAppearance
  if (!evidence) return <span className="text-xs text-coco-ink/55">{t.cast_listed}</span>
  return <CatalogTextLink href={evidence.url} suffix={<ExternalLink className="mt-1 h-3 w-3 shrink-0" aria-hidden="true" />}>
    {evidence.kind === "on-stage" ? t.cast_on_stage : t.cast_in_frame}
  </CatalogTextLink>
}

export default function ActivityArchiveReferences({ activity, lang }: { activity: Activity; lang: Language }) {
  const t = TRANSLATIONS[lang]
  const cast = ACTIVITY_CASTS_BY_ID.get(activity.id)
  return <>
    {cast && <CatalogDisclosure deferMount label={t.cast_count.replace("{count}", String(cast.members.length))}>
      <p className="mb-2 text-xs leading-5 text-coco-ink/55">{cast.coverage === "partial" ? t.cast_partial : t.cast_complete}</p>
      <ul className="grid min-w-0 gap-x-4 gap-y-2 sm:grid-cols-2">
        {cast.members.map(member => {
          const performer = PERFORMERS_BY_ID.get(member.performerId)
          const name = performer ? localizedText(performer.name, lang) : member.performerId
          const role = localizedText(member.role, lang)
          const note = localizedText(member.sharedAppearance?.note, lang)
          return <li key={member.performerId} className="min-w-0 break-words text-sm">
            <div className="flex flex-wrap items-baseline gap-x-2">
              {performer && performer.id !== COCO_PERFORMER_ID
                ? <Link to={`/museum/performers/${performer.id}`} className="hover:text-coco-accent">{name}</Link>
                : <span>{name}</span>}
              {role && <span className="text-xs text-coco-ink/55">{role}</span>}
            </div>
            {member.performerId !== COCO_PERFORMER_ID && <CastEvidence member={member} lang={lang} />}
            {note && <p className="text-xs leading-5 text-coco-ink/55">{note}</p>}
          </li>
        })}
      </ul>
      <div className="mt-3"><CatalogTextLink href={cast.sourceUrl}>{t.cast_source}</CatalogTextLink></div>
    </CatalogDisclosure>}
    {!!activity.sources?.length && <CatalogDisclosure deferMount label={t.activity_sources}>
      <ul className="space-y-1">{activity.sources.map(source => <li key={source.url}>
        <CatalogTextLink href={source.url}>{localizedText(source.label, lang)}</CatalogTextLink>
      </li>)}</ul>
    </CatalogDisclosure>}
  </>
}
