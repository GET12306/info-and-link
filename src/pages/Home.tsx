import { useMemo } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { ExternalLink as ExternalLinkIcon, ArrowRight, Star, House, Hotel, UserRound } from "lucide-react"
import { SiX, SiInstagram } from "react-icons/si"
import { TRANSLATIONS } from "../i18n"
import COCO_PROFILE from "../data/profile.yaml"
import LINKS from "../data/links.yaml"
import ACTIVITIES from "../data/activities"
import type { Activity, Language, LinkItem, Profile } from "../types"
import { buildCalendarData } from "../hooks/useCalendarEvents"
import { getCalendarActivities } from "../utils/activityStatus"
import useJapanNow from "../hooks/useJapanNow"
import CalendarMonth from "../components/CalendarMonth"
import ExternalAnchor from "../components/ExternalAnchor"
import { localizedText } from "../utils/localizedText"
import { dateTimeForViewer, instantFromSourceKey, sourceTimeZone } from "../utils/timeZone"
import { findNextActivity } from "../utils/nextActivity"
import { findActivityAnniversaries } from "../utils/activityAnniversaries"
import { useAttendance } from "../hooks/useAttendance"
import HomeActivitySummaries from "../components/HomeActivitySummaries"

const LINK_ICONS = { SiX, SiInstagram, House, Star, Hotel, ExternalLink: ExternalLinkIcon }

export default function Home({ lang }: { lang: Language }) {
  const t = TRANSLATIONS[lang]
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()

  const allActivities = ACTIVITIES as Activity[]
  const links = LINKS as LinkItem[]
  const profile = COCO_PROFILE as Profile
  const now = useJapanNow()
  const attending = useAttendance()
  const nowInstant = instantFromSourceKey(now, sourceTimeZone()) ?? Date.now()
  const today = dateTimeForViewer(nowInstant).substring(0, 10)
  const calendarActivities = useMemo(() => getCalendarActivities(allActivities, now), [allActivities, now])
  const months = useMemo(() => buildCalendarData(calendarActivities, today, undefined, nowInstant), [calendarActivities, today, nowInstant])
  const next = useMemo(() => findNextActivity(allActivities, nowInstant), [allActivities, nowInstant])
  const anniversaries = useMemo(() => findActivityAnniversaries(allActivities, today), [allActivities, today])
  const currentMonth = today.substring(0, 7)
  const monthKey = params.get("month")
  const selectedMonth = months.findIndex(month => month.key === monthKey)
  const monthIndex = selectedMonth >= 0 ? selectedMonth : Math.max(0, months.findIndex(month => month.key === currentMonth))

  const selectMonth = (key: string) => {
    const next = new URLSearchParams(params)
    if (key === currentMonth) next.delete("month")
    else next.set("month", key)
    setParams(next, { replace: true })
  }

  const scrollToEvent = (activityId: string, archivePath?: string) => {
    if (archivePath) navigate(archivePath)
    else navigate("/activities", { state: { activityId } })
  }

  return (
    <div className="home-sections">
      <div className="min-w-0 space-y-6 sm:space-y-8">
        <header>
          <h1 className="home-title mb-4 leading-tight">
            {localizedText(profile.name, lang)}
          </h1>
          <div className="flex flex-wrap items-center gap-x-5">
            <p className="font-serif text-[clamp(1.25rem,1.6vw,1.5rem)] leading-relaxed text-coco-ink/60">{t.hero_subtitle}</p>
            <Link to="/profile" className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-sm text-xs tracking-wide text-coco-ink/55 transition-colors hover:text-coco-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coco-accent">
              <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
              {t.profile_link}
            </Link>
          </div>
        </header>
        <HomeActivitySummaries next={next} anniversaries={anniversaries} now={now} lang={lang} />

        {months[monthIndex] && (
          <section className="home-section">
            <h2 className="text-[15px] uppercase tracking-[0.3em] font-bold text-coco-accent">
              {t.event_calendar}
            </h2>
            <CalendarMonth
              month={months[monthIndex]}
              lang={lang}
              today={today}
              now={now}
              activities={calendarActivities}
              attendingKeys={attending}
              onSelectEvent={scrollToEvent}
              className="w-full"
              hasPrev={monthIndex > 0}
              hasNext={monthIndex < months.length - 1}
              onPrev={() => selectMonth(months[monthIndex - 1].key)}
              onNext={() => selectMonth(months[monthIndex + 1].key)}
              months={months}
              onSelectMonth={selectMonth}
            />
          </section>
        )}
      </div>

      <section className="home-section pb-24">
        <h2 className="text-[15px] uppercase tracking-[0.3em] font-bold text-coco-accent">{t.links}</h2>
        <div className="home-grid gap-y-4">
          {links.map((link) => {
            const Icon = LINK_ICONS[link.icon as keyof typeof LINK_ICONS] ?? ExternalLinkIcon
            return (
              <ExternalAnchor
                key={link.url}
                href={link.url}
                className="group flex min-w-0 items-center justify-between gap-4 rounded border grid-line bg-white p-[clamp(1rem,1.5vw,1.5rem)] transition-colors hover:border-coco-accent hover:bg-coco-accent/5 dark:bg-neutral-900"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <Icon className="w-5 h-5 shrink-0 text-coco-ink group-hover:text-coco-accent transition-colors" />
                  <span className="min-w-0 break-words font-medium text-[clamp(0.875rem,1.1vw,1rem)]">{link.platform[lang]}</span>
                </div>
                <ArrowRight className="w-4 h-4 shrink-0 opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0 text-coco-accent" />
              </ExternalAnchor>
            )
          })}
        </div>
      </section>
    </div>
  )
}
