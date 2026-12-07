import { useMemo } from "react"
import { Link } from "react-router-dom"
import { ArchiveCatalog, CatalogEntry, CatalogEntryTitle } from "../components/ArchiveCatalog"
import ArchiveDirectory from "../components/ArchiveDirectory"
import { ACTIVITIES_BY_VENUE } from "../data/activityVenues"
import { VENUES, getVenueName } from "../data/venues"
import { TRANSLATIONS } from "../i18n"
import type { Language } from "../types"
import { directoryReading } from "../utils/directoryIndex"

export default function VenueArchive({ lang }: { lang: Language }) {
  const t = TRANSLATIONS[lang]
  const venues = useMemo(() => VENUES.filter(venue => ACTIVITIES_BY_VENUE.has(venue.id)).map(venue => ({
    venue, id: venue.id, label: getVenueName(venue, lang), latin: venue.name.en || venue.name.ja,
    reading: directoryReading(venue.name.ja, venue.reading,
      venue.countryCode === "JP" ? (venue.name.en || "").split(/\s+/)[0] : ""),
    searchNames: [venue.id, venue.name.ja, venue.name.en, venue.formerName?.ja, venue.formerName?.en,
      venue.formalName?.ja, venue.formalName?.en, ...(venue.aliases?.ja ?? []), ...(venue.aliases?.en ?? [])],
  })), [lang])

  return <ArchiveCatalog title={t.venue_archive} backLabel={t.back_to_museum}>
    <ArchiveDirectory entries={venues} lang={lang} searchLabel={t.venue_search}
      renderEntry={({ venue, label }, directorySearch) => {
        const formerName = venue.formerName?.[lang] || venue.formerName?.ja || venue.formerName?.en
        return <CatalogEntry key={venue.id}>
          <CatalogEntryTitle>
            <Link to={`/venues/${venue.id}`} state={{ fromVenueArchive: true, directorySearch }} className="hover:text-coco-accent">{label}</Link>
          </CatalogEntryTitle>
          {formerName && formerName !== label && <p className="mt-1 text-xs text-coco-ink/55">{t.venue_former_name} · {formerName}</p>}
          <p className="mt-1 text-xs text-coco-ink/55">
            {t.activity_record_count.replace("{count}", String(ACTIVITIES_BY_VENUE.get(venue.id)?.length ?? 0))}
          </p>
        </CatalogEntry>
      }} />
  </ArchiveCatalog>
}
