import { Tickets, ExternalLink, ChevronRight } from "lucide-react"
import { Link } from "react-router-dom"
import type { Activity, Language } from "../types"
import { TRANSLATIONS } from "../i18n"
import ExternalAnchor from "./ExternalAnchor"
import VenueLabel from "./VenueLabel"
import ActivityReferenceActions from "./ActivityReferenceActions"
import { getActivityDisplaySchedule } from "../utils/activityDisplaySchedule"

export default function ActivityRow({
  activity,
  lang,
  categoryLabel,
  highlighted,
  ticketAction,
  now,
}: {
  activity: Activity
  lang: Language
  categoryLabel?: string
  highlighted?: boolean
  now: string
  ticketAction?: {
    label: string
    to: string
    state: { ticketActivityId: string }
  }
}) {
  const supportsHighlight = highlighted !== undefined
  const t = TRANSLATIONS[lang]
  const localSchedule = getActivityDisplaySchedule(activity)
  const description = activity.description?.[lang]
  return (
    <article
      id={supportsHighlight ? `event-${activity.id}` : undefined}
      className={`flex flex-col justify-between gap-4 py-6 md:flex-row md:items-start ${
        supportsHighlight
          ? `scroll-mt-28 rounded-lg border-l-2 px-4 transition-all duration-500 ${
              highlighted
                ? "border-l-coco-accent/70 bg-coco-accent/5 dark:bg-coco-accent/10"
                : "border-l-transparent"
            }`
          : ""
      }`}
    >
      <div className="text-sm text-coco-ink/40 md:w-32">
        {localSchedule ?? activity.scheduleLabel}
        {activity.recurrence && activity.program?.appearanceNote?.[lang] && <span className="mt-1 block text-xs text-coco-ink/50">{activity.program.appearanceNote[lang]}</span>}
      </div>
      <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] items-start sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          {categoryLabel && (
            <div className="mb-1 text-[10px] uppercase tracking-widest text-coco-ink/40">
              {categoryLabel}
            </div>
          )}
          <div className="flex min-w-0 flex-col items-start">
            <Link to={`/activities/${activity.id}`} className="max-w-full break-words font-serif text-xl leading-relaxed hover:text-coco-accent">
              {activity.title[lang]} <ChevronRight className="inline h-4 w-4 text-coco-ink/50" aria-hidden="true" />
            </Link>
            <ExternalAnchor href={activity.link} className="inline-flex min-h-11 items-center gap-1 text-xs text-coco-ink/65 hover:text-coco-accent">
              {t.activity_site}<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </ExternalAnchor>
          </div>
          <div className="mt-1 space-y-1">
            {(activity.venueIds?.length || activity.venueNote) && (
              <VenueLabel
                venueIds={activity.venueIds}
                venueNote={activity.venueNote}
                lang={lang}
                linked
              />
            )}
            {description && (
              <div className="break-words text-sm leading-6 text-coco-ink/60">
                {description}
              </div>
            )}
          </div>
        </div>
        <div className="col-span-full min-w-0">
          <ActivityReferenceActions activity={activity} lang={lang} now={now} />
        </div>

        {ticketAction && (
          <Link
            to={ticketAction.to}
            state={ticketAction.state}
            className="mt-4 inline-flex justify-self-start sm:col-start-2 sm:row-start-1 sm:ml-4 sm:mt-0 items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-coco-accent transition-opacity hover:opacity-70"
          >
            <Tickets className="h-3.5 w-3.5" aria-hidden="true" />
            {ticketAction.label}
          </Link>
        )}
      </div>
    </article>
  )
}
