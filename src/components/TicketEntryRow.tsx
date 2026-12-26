import { CalendarPlus } from "lucide-react"
import useCalendarDownload from "../hooks/useCalendarDownload"
import { TRANSLATIONS } from "../i18n"
import type { Activity, Language, LocalizedText, TicketEntry } from "../types"
import type { TicketStatus } from "../utils/ticketStatus"
import ExternalAnchor from "./ExternalAnchor"
import { getLotteryDeadline, getTicketDisplaySchedule } from "../utils/ticketStatus"

const statusClassNames: Record<TicketStatus, string> = {
  upcoming: "bg-coco-accent/10 text-coco-accent",
  open: "bg-coco-accent text-white",
  past: "bg-coco-ink/10 text-coco-ink/50 dark:bg-white/10",
  tba: "bg-coco-ink/5 text-coco-ink/50 dark:bg-white/10",
}

type TicketEntryRowProps = {
  entry: TicketEntry
  lang: Language
  href: string
  price?: LocalizedText
  status: TicketStatus
  activity: Activity
}

export default function TicketEntryRow(props: TicketEntryRowProps) {
  const { activity, entry, lang, href, price } = props
  const t = TRANSLATIONS[lang]
  const displaySchedule = getTicketDisplaySchedule(entry, activity.timeZone)
  const deadline = getLotteryDeadline(entry, activity.timeZone)
  const { download, busy, failed } = useCalendarDownload(activity, lang)

  return (
    <div className="flex flex-col gap-4 py-5 md:flex-row md:items-start">
      <div className="md:w-32">
        <span
          className={`inline-flex rounded px-2 py-1 text-[10px] font-bold uppercase tracking-widest ${
            statusClassNames[props.status]
          }`}
        >
          {t[`ticket_status_${props.status}`]}
        </span>
      </div>

      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <ExternalAnchor
            href={href}
            className="min-w-0 break-words text-xl font-serif leading-relaxed transition-colors hover:text-coco-accent"
          >
            {entry.type[lang]}
          </ExternalAnchor>
          {deadline && <button
            type="button"
            disabled={busy}
            aria-label={`${t.ticket_reminder} · ${entry.type[lang]} · ${deadline.replace("T", " ")}`}
            title={t.ticket_reminder}
            onClick={() => download({ kind: "ticket", entry })}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg px-2 text-xs font-medium text-coco-accent transition-colors hover:bg-coco-accent/5 focus-visible:outline-2 focus-visible:outline-coco-accent disabled:opacity-50"
          >
            <CalendarPlus className="h-5 w-5 sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t.ticket_add_deadline}</span>
          </button>}
        </div>
        {failed && <p role="alert" className="text-xs text-coco-accent">{t.calendar_error}</p>}
        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div>
            <div className="mb-1 text-[10px] uppercase tracking-widest text-coco-ink/40">
              {t.ticket_schedule}
            </div>
            <div className="text-coco-ink/70">{displaySchedule ?? entry.scheduleLabel}</div>
          </div>
          <div>
            <div className="mb-1 text-[10px] uppercase tracking-widest text-coco-ink/40">
              {t.ticket_price}
            </div>
            <div className="text-coco-ink/70">
              {price?.[lang] ?? t.ticket_status_tba}
            </div>
          </div>
        </div>
        {entry.description && (
          <p className="text-sm text-coco-ink/50">{entry.description[lang]}</p>
        )}
      </div>
    </div>
  )
}
