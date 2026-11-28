import { useState } from "react"
import { Link } from "react-router-dom"
import { ArchiveCatalog, CatalogEntry, CatalogEntryTitle, CatalogGrid } from "../components/ArchiveCatalog"
import { ACTIVITIES_BY_VENUE } from "../data/activityVenues"
import { VENUES, getVenueName } from "../data/venues"
import { TRANSLATIONS } from "../i18n"
import type { Language } from "../types"
import { matchesDirectoryQuery } from "../utils/activityIndex"

export default function VenueArchive({ lang }: { lang: Language }) {
  const t = TRANSLATIONS[lang]
  const [query, setQuery] = useState("")
  const venues = VENUES.filter(venue => ACTIVITIES_BY_VENUE.has(venue.id) && matchesDirectoryQuery(query, [
    venue.id, venue.name.ja, venue.name.en, venue.formerName?.ja, venue.formerName?.en,
    venue.formalName?.ja, venue.formalName?.en, ...(venue.aliases?.ja ?? []), ...(venue.aliases?.en ?? []),
  ])).map(venue => ({ venue, label: getVenueName(venue, lang) }))
    .sort((a, b) => a.label.localeCompare(b.label, lang))

  return <ArchiveCatalog title={t.venue_archive} backLabel={t.back_to_museum}>
    <div className="catalog-toolbar">
      <label>
        <span className="mb-1.5 block text-xs text-coco-ink/60">{t.venue_search}</span>
        <input type="search" value={query} onChange={event => setQuery(event.target.value)} />
      </label>
    </div>
    {venues.length > 0 ? <CatalogGrid>
      {venues.map(({ venue, label }) => {
        const formerName = venue.formerName?.[lang] || venue.formerName?.ja || venue.formerName?.en
        return <CatalogEntry key={venue.id}>
          <CatalogEntryTitle>
            <Link to={`/venues/${venue.id}`} state={{ fromVenueArchive: true }} className="hover:text-coco-accent">{label}</Link>
          </CatalogEntryTitle>
          {formerName && formerName !== label && <p className="mt-1 text-xs text-coco-ink/55">{t.venue_former_name} · {formerName}</p>}
          <p className="mt-1 text-xs text-coco-ink/55">
            {t.activity_record_count.replace("{count}", String(ACTIVITIES_BY_VENUE.get(venue.id)?.length ?? 0))}
          </p>
        </CatalogEntry>
      })}
    </CatalogGrid> : <p className="text-sm text-coco-ink/60">{t.museum_search_no_results}</p>}
  </ArchiveCatalog>
}
