import { useMemo } from "react"
import { Link, useParams, useSearchParams } from "react-router-dom"
import { ArchiveCatalog, CatalogEntry, CatalogEntryTitle, CatalogFilterBar, CatalogGrid } from "../components/ArchiveCatalog"
import ArchiveDirectory from "../components/ArchiveDirectory"
import ActivityIndexEntry from "../components/ActivityIndexEntry"
import { CastScheduleLabel } from "../components/ActivityArchiveReferences"
import ACTIVITIES from "../data/activities"
import { ACTIVITY_CASTS } from "../data/activityCasts"
import { COCO_PERFORMER_ID, PERFORMERS, PERFORMERS_BY_ID } from "../data/performers"
import useJapanNow from "../hooks/useJapanNow"
import { TRANSLATIONS } from "../i18n"
import type { Language } from "../types"
import { castPerformanceKey } from "../utils/activityCastSchedule"
import { indexActivitiesByPerformer, sortActivityRecords } from "../utils/activityIndex"
import { directoryReading, normalizeKana } from "../utils/directoryIndex"
import { localizedText } from "../utils/localizedText"
import { formatScheduleDateTime } from "../utils/scheduleDisplay"
import { dateTimeForViewer } from "../utils/timeZone"

const byPerformer = indexActivitiesByPerformer(ACTIVITIES, ACTIVITY_CASTS)
type CastFilter = "all" | "shared" | "no-shared"

function PerformerDirectory({ lang }: { lang: Language }) {
  const t = TRANSLATIONS[lang]
  const performers = useMemo(() => PERFORMERS.filter(performer => performer.id !== COCO_PERFORMER_ID)
    .map(({ id, name, aliases, reading }) => {
      const japanese = typeof name === "string" ? name : name.ja ?? ""
      const english = typeof name === "string" ? (/^[\s\p{P}]*\p{Script=Latin}/u.test(name.normalize("NFKC")) ? name : "") : name.en ?? ""
      const kanaAlias = /^\p{Script=Han}/u.test(japanese) ? aliases?.find(alias => /^[ぁ-ゖー\s]+$/.test(normalizeKana(alias))) : undefined
      return {
        id, label: localizedText(name, lang), latin: english || id,
        reading: directoryReading(japanese, reading ?? kanaAlias, id),
        searchNames: [id, japanese, english, ...(aliases ?? [])],
      }
    }), [lang])

  return <ArchiveCatalog title={t.performer_archive} lang={lang}>
    <ArchiveDirectory entries={performers} lang={lang} searchLabel={t.performer_search}
      renderEntry={performer => <CatalogEntry key={performer.id}>
        <CatalogEntryTitle>
          <Link to={`/museum/performers/${performer.id}`} className="hover:text-coco-accent">{performer.label}</Link>
        </CatalogEntryTitle>
        <p className="mt-1 text-xs text-coco-ink/55">
          {t.activity_record_count.replace("{count}", String(byPerformer.get(performer.id)?.length ?? 0))}
        </p>
      </CatalogEntry>} />
  </ArchiveCatalog>
}

function PerformerDetails({ performerId, lang }: { performerId: string; lang: Language }) {
  const t = TRANSLATIONS[lang]
  const now = useJapanNow()
  const [params, setParams] = useSearchParams()
  const selection = params.get("filter")
  const filter = selection === "shared" || selection === "no-shared" ? selection : "all"
  const performer = PERFORMERS_BY_ID.get(performerId)
  const records = useMemo(() => sortActivityRecords(byPerformer.get(performerId) ?? [], record => record.activity), [performerId])
  const visible = records.filter(({ sharedPerformances }) =>
    filter === "all" || (filter === "shared") === (sharedPerformances.length > 0))

  return <ArchiveCatalog
    title={performer ? localizedText(performer.name, lang) : t.performer_not_found}
    lang={lang} backTo="/museum/performers" backLabel={t.performer_archive}
  >
    {records.length > 0 && <>
      <p className="text-sm leading-6 text-coco-ink/60">{t.cast_filter_explanation}</p>
      <CatalogFilterBar<CastFilter> label={t.cast_filter_label} value={filter} onChange={value => {
        const next = new URLSearchParams(params)
        if (value === "all") next.delete("filter")
        else next.set("filter", value)
        setParams(next, { replace: true })
      }} options={[
        { value: "all", label: t.museum_search_all },
        { value: "shared", label: t.cast_shared },
        { value: "no-shared", label: t.cast_no_shared },
      ]} />
    </>}
    <p role="status" className="text-xs text-coco-ink/55">{t.activity_record_count.replace("{count}", String(visible.length))}</p>
    {visible.length > 0 ? <CatalogGrid>
      {visible.map(({ activity, member, sharedPerformances }) => <ActivityIndexEntry key={activity.id} activity={activity} lang={lang} now={now}>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-3">
          <CastScheduleLabel count={sharedPerformances.length} lang={lang} />
          {member.role && <span className="text-xs text-coco-ink/55">{localizedText(member.role, lang)}</span>}
        </div>
        {sharedPerformances.length > 0 && <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs leading-5 text-coco-ink/55">
          {sharedPerformances.map(performance => <li key={castPerformanceKey(performance)}>
            <time dateTime={performance.allDay ? performance.date : new Date(performance.startInstant).toISOString()}>
              {formatScheduleDateTime(performance.allDay ? performance.date : dateTimeForViewer(performance.startInstant))}
            </time>
          </li>)}
        </ul>}
      </ActivityIndexEntry>)}
    </CatalogGrid> : <p className="text-sm text-coco-ink/60">{t.museum_search_no_results}</p>}
  </ArchiveCatalog>
}

export default function PerformerArchive({ lang }: { lang: Language }) {
  const { performerId } = useParams()
  return performerId ? <PerformerDetails key={performerId} performerId={performerId} lang={lang} />
    : <PerformerDirectory lang={lang} />
}
