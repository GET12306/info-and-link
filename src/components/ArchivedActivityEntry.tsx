import type { Activity, Language } from "../types"
import { TRANSLATIONS } from "../i18n"
import { getActivityCategoryLabel } from "../utils/categoryLabels"
import { getTicketDisplaySchedule, getTicketEntryLink, getTicketEntryPrice } from "../utils/ticketStatus"
import { CatalogEntry, CatalogEntryTitle, CatalogDisclosure, CatalogItemTitle } from "./ArchiveCatalog"
import VenueLabel from "./VenueLabel"
import ActivityPerformanceDetails from "./ActivityPerformanceDetails"
import ActivityResourcesDisclosure from "./ActivityResourcesDisclosure"
import ActivityArchiveReferences from "./ActivityArchiveReferences"
import ActivityStaffDisclosure from "./ActivityStaffDisclosure"
import { getActivityDisplaySchedule } from "../utils/activityDisplaySchedule"
import ProgramEpisodes from "./ProgramEpisodes"
import { hasEpisodeArchive } from "../utils/programEpisodes"

export default function ArchivedActivityEntry({ activity, lang }: { activity: Activity; lang: Language }) {
  const t = TRANSLATIONS[lang]
  const tickets = activity.ticketInfo?.entries ?? []
  const localSchedule = getActivityDisplaySchedule(activity)
  const description = activity.description?.[lang]
  return <CatalogEntry id={`archive-activity-${activity.id}`}>
    <div className="mb-2 flex flex-wrap gap-x-3 text-xs leading-5 text-coco-ink/50">
      <span>{localSchedule ?? activity.scheduleLabel}</span><span>{getActivityCategoryLabel(activity.category, t)}</span>
      {activity.recurrence && activity.program?.appearanceNote?.[lang] && <span>{activity.program.appearanceNote[lang]}</span>}
    </div>
    <CatalogEntryTitle href={activity.link}>{activity.title[lang]}</CatalogEntryTitle>
    {(activity.venueIds?.length || activity.venueNote) && (
      <div className="mt-2">
        <VenueLabel venueIds={activity.venueIds} venueNote={activity.venueNote} lang={lang} linked />
      </div>
    )}
    {description && <p className="mt-2 break-words text-sm leading-6 text-coco-ink/60">{description}</p>}
    {hasEpisodeArchive(activity) ? <ProgramEpisodes activity={activity} lang={lang} compact showResources={false} /> : !activity.recurrence && <ActivityPerformanceDetails compact performances={activity.performances} durationMinutes={activity.durationMinutes} sourceZone={activity.timeZone} lang={lang} startLabel={activity.category === "Program" ? t.milestone_update : undefined} />}
    <ActivityResourcesDisclosure activityId={activity.id} lang={lang} />
    <ActivityArchiveReferences activity={activity} lang={lang} showCast />
    <ActivityStaffDisclosure activityId={activity.id} lang={lang} />
    {tickets.length > 0 && <CatalogDisclosure deferMount label={t.archived_ticket_records.replace("{count}", String(tickets.length))}>
      {() => <div className="divide-y divide-coco-ink/10">
        {tickets.map((entry, index) => <section key={index} className="space-y-2 py-3 first:pt-0">
          <CatalogItemTitle href={getTicketEntryLink(activity, entry)}>{entry.type[lang]}</CatalogItemTitle>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-xs leading-6">
            <dt className="text-coco-ink/45">{t.ticket_schedule}</dt><dd>{getTicketDisplaySchedule(entry, activity.timeZone) ?? entry.scheduleLabel}</dd>
            <dt className="text-coco-ink/45">{t.ticket_price}</dt><dd>{getTicketEntryPrice(activity, entry)?.[lang] ?? t.ticket_status_tba}</dd>
          </dl>
          {entry.description && <p className="text-xs leading-6 text-coco-ink/60">{entry.description[lang]}</p>}
        </section>)}
      </div>}
    </CatalogDisclosure>}
  </CatalogEntry>
}
