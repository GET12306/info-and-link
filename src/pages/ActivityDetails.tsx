import { Link, useParams } from "react-router-dom"
import { ArrowUpRight, MapPin, Tickets } from "lucide-react"
import type { Activity, Language } from "../types"
import { TRANSLATIONS } from "../i18n"
import ACTIVITIES from "../data/activities"
import { ACTIVITY_CASTS_BY_ID } from "../data/activityCasts"
import { STAFF_BY_ACTIVITY } from "../data/activityStaff"
import { getActivityVenues, getVenueAddress, getVenueMapUrl, getVenueName } from "../data/venues"
import useJapanNow from "../hooks/useJapanNow"
import { getActivityStatus } from "../utils/activityStatus"
import { getActivityDisplaySchedule } from "../utils/activityDisplaySchedule"
import { hasCurrentTicketInfo } from "../utils/ticketStatus"
import { getActivityCategoryLabel } from "../utils/categoryLabels"
import ActivityArchiveReferences, { ActivityCastList } from "../components/ActivityArchiveReferences"
import { ActivityStaffList } from "../components/ActivityStaffDisclosure"
import ActivityReferenceActions from "../components/ActivityReferenceActions"
import ExternalAnchor from "../components/ExternalAnchor"
import { PageLayout } from "../components/PageLayout"
import { SiteBackLink } from "../components/SiteNavigation"

export default function ActivityDetails({ lang }: { lang: Language }) {
  const { activityId } = useParams()
  const now = useJapanNow()
  const activity = ACTIVITIES.find(item => item.id === activityId)
  const back = <SiteBackLink lang={lang} fallback={{ to: "/activities", label: TRANSLATIONS[lang].activities }}
    className="inline-flex min-h-11 items-center gap-2 text-xs text-coco-ink/60 hover:text-coco-accent" />
  if (!activity || getActivityStatus(activity, now) === "past") {
    return <PageLayout compact>{back}
      <p>{lang === "ja" ? "現在の出演情報にないイベントです。" : "This event is not in the current schedule."}</p>
      {activity && <Link className="block text-coco-accent" to={`/museum/activities?activity=${activity.id}`}>{TRANSLATIONS[lang].past_activities}</Link>}
    </PageLayout>
  }
  return <PageLayout compact>{back}<ActivityOverview activity={activity} lang={lang} now={now} /></PageLayout>
}

export function ActivityOverview({ activity, lang, now }: { activity: Activity; lang: Language; now: string }) {
  const t = TRANSLATIONS[lang]
  const cast = ACTIVITY_CASTS_BY_ID.get(activity.id)
  const staff = STAFF_BY_ACTIVITY.get(activity.id)
  const venues = getActivityVenues(activity)
  const heading = "mb-4 text-sm font-bold tracking-widest text-coco-accent"
  const link = "inline-flex min-h-11 items-center gap-2 text-sm hover:text-coco-accent"
  return <article className="space-y-8 break-words">
    <header>
      <p className={heading}>{getActivityCategoryLabel(activity.category, t)} · {getActivityDisplaySchedule(activity) ?? activity.scheduleLabel}</p>
      <h1 className="font-serif text-3xl leading-snug sm:text-4xl">{activity.title[lang]}</h1>
      {activity.description && <p className="mt-3 text-sm leading-6 text-coco-ink/65">{activity.description[lang]}</p>}
      <div className="mt-2 flex flex-wrap gap-x-6">
        <ExternalAnchor className={link} href={activity.link}>{t.activity_site}<ArrowUpRight size={16} /></ExternalAnchor>
        {hasCurrentTicketInfo(activity, now) && <Link className={link} to="/tickets" state={{ ticketActivityId: activity.id }}>
          <Tickets size={16} />{t.ticket_info}
        </Link>}
      </div>
      <ActivityReferenceActions activity={activity} lang={lang} now={now} />
    </header>
    {(venues.length > 0 || activity.venueNote || activity.venue) && <section className="border-t grid-line pt-6">
      <h2 className={heading}>{lang === "ja" ? "会場" : "Venue"}</h2>
      {venues.map(venue => <div key={venue.id} className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
        <div>
          <Link className="underline underline-offset-4 hover:text-coco-accent" to={`/venues/${venue.id}`}>{getVenueName(venue, lang)}</Link>
          <p className="mt-1 text-sm text-coco-ink/60">{getVenueAddress(venue, lang)}</p>
        </div>
        <ExternalAnchor className={link} href={getVenueMapUrl(venue)}><MapPin size={16} />Google Maps</ExternalAnchor>
      </div>)}
      <p className="text-sm text-coco-ink/60">{activity.venueNote?.[lang] ?? (!venues.length && activity.venue?.[lang])}</p>
    </section>}
    {!!cast?.members.length && <section className="border-t grid-line pt-6">
      <h2 className={heading}>{t.cast_count.replace("{count}", String(cast.members.length))}</h2>
      <ActivityCastList activity={activity} cast={cast} lang={lang} />
    </section>}
    {!!staff?.length && <section className="border-t grid-line pt-6">
      <h2 className={heading}>{t.staff_count.replace("{count}", String(staff.length))}</h2>
      <ActivityStaffList activityId={activity.id} lang={lang} />
    </section>}
    <ActivityArchiveReferences activity={activity} lang={lang} />
  </article>
}
