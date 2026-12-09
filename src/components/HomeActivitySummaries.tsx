import { ArrowRight } from "lucide-react"
import { Link } from "react-router-dom"
import type { ReactNode } from "react"
import { TRANSLATIONS } from "../i18n"
import type { Language } from "../types"
import type { findActivityAnniversaries } from "../utils/activityAnniversaries"
import { activityRecordPath } from "../utils/activityIndex"
import type { findNextActivity } from "../utils/nextActivity"
import { dateTimeForViewer } from "../utils/timeZone"

function ActivitySummary({ heading, children }: { heading: string; children: ReactNode }) {
  return <section className="flex min-w-0 flex-col items-start gap-1 sm:flex-row sm:gap-4">
    <h2 className="shrink-0 text-xs font-bold uppercase leading-6 tracking-widest text-coco-accent">{heading}</h2>
    {children}
  </section>
}

function ActivitySummaryLink({ dateTime, title, to, state }: {
  dateTime: string
  title: string
  to: string
  state?: { activityId: string }
}) {
  return <div className="flex min-w-0 max-w-full flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm leading-6 text-coco-ink/65">
    <time dateTime={dateTime} className="tabular-nums">{dateTime.replace("T", " · ")}</time>
    <Link to={to} state={state}
      className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-sm transition-colors hover:text-coco-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-coco-accent">
      <span className="min-w-0 break-words">{title}</span>
      <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    </Link>
  </div>
}

export default function HomeActivitySummaries({ next, anniversaries, now, lang }: {
  next: ReturnType<typeof findNextActivity>
  anniversaries: ReturnType<typeof findActivityAnniversaries>
  now: string
  lang: Language
}) {
  const t = TRANSLATIONS[lang]
  return (
    <div className="min-w-0 space-y-2 border-t grid-line pt-4">
      <ActivitySummary heading={t.next_activity}>
        {next ? (
          <ActivitySummaryLink dateTime={next.occurrence.allDay ? next.occurrence.date : dateTimeForViewer(next.occurrence.startInstant)}
            title={next.activity.title[lang]} to="/activities" state={{ activityId: next.activity.id }} />
        ) : <p className="text-xs leading-6 text-coco-ink/60">{t.next_activity_empty}</p>}
      </ActivitySummary>
      {anniversaries.length > 0 && <ActivitySummary heading={t.activity_anniversaries}>
        <ul className="min-w-0 space-y-1">
          {anniversaries.map(({ activity, date }) => <li key={`${activity.id}:${date}`}>
            <ActivitySummaryLink dateTime={date} title={activity.title[lang]} to={activityRecordPath(activity, now)} />
          </li>)}
        </ul>
      </ActivitySummary>}
    </div>
  )
}
