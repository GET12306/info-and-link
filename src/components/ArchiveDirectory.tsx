import { useMemo, useRef, type ReactNode } from "react"
import { useLocation, useSearchParams } from "react-router-dom"
import { TRANSLATIONS } from "../i18n"
import type { Language } from "../types"
import { matchesDirectoryQuery } from "../utils/activityIndex"
import { directoryInitial, directoryNameCollator, KANA_INITIALS, LATIN_INITIALS, normalizeKana, OTHER_INITIAL } from "../utils/directoryIndex"
import { CatalogFilterBar, CatalogGrid } from "./ArchiveCatalog"

const PAGE_SIZE = 24

export interface DirectoryEntry {
  id: string
  label: string
  latin: string
  reading: string
  searchNames: (string | undefined)[]
}

export default function ArchiveDirectory<T extends DirectoryEntry>({ entries, lang, searchLabel, renderEntry }: {
  entries: readonly T[]
  lang: Language
  searchLabel: string
  renderEntry: (entry: T, directorySearch: string) => ReactNode
}) {
  const t = TRANSLATIONS[lang]
  const [params, setParams] = useSearchParams()
  const { search } = useLocation()
  const resultsRef = useRef<HTMLParagraphElement>(null)
  const query = params.get("q") ?? ""
  const mode = lang === "en" || params.get("index") === "latin" ? "latin" : "kana"
  const order = params.get("sort") === "desc" ? "desc" : "asc"
  const requestedInitial = params.get("initial") ?? ""

  const indexed = useMemo(() => {
    const collator = directoryNameCollator(mode === "kana" ? "ja" : "en")
    const initials = [...(mode === "kana" ? KANA_INITIALS : LATIN_INITIALS), OTHER_INITIAL]
    return entries.map(entry => {
      const key = mode === "kana" ? entry.reading : entry.latin
      return { entry, key, initial: directoryInitial(key, mode) }
    }).sort((a, b) => {
      // Keep the catch-all group at the end in both directions.
      if (a.initial === OTHER_INITIAL && b.initial !== OTHER_INITIAL) return 1
      if (b.initial === OTHER_INITIAL && a.initial !== OTHER_INITIAL) return -1
      const comparison = initials.indexOf(a.initial) - initials.indexOf(b.initial) ||
        collator.compare(a.key, b.key) || collator.compare(a.entry.label, b.entry.label) ||
        collator.compare(a.entry.id, b.entry.id)
      return order === "desc" ? -comparison : comparison
    })
  }, [entries, mode, order])

  const available = new Set(indexed.map(item => item.initial))
  const initial = available.has(requestedInitial) ? requestedInitial : ""
  const options = [
    { value: "", label: t.museum_search_all },
    ...[...(mode === "kana" ? KANA_INITIALS : LATIN_INITIALS), OTHER_INITIAL]
      .filter(value => available.has(value))
      .map(value => ({ value, label: value === OTHER_INITIAL ? t.directory_other : value })),
  ]
  const normalizedQuery = normalizeKana(query)
  const matches = indexed.filter(({ initial: group, entry }) => (!initial || group === initial) &&
    (!normalizedQuery.trim() || matchesDirectoryQuery(normalizedQuery,
      [entry.reading, entry.latin, ...entry.searchNames].map(name => name && normalizeKana(name)))))
  const pageCount = Math.max(1, Math.ceil(matches.length / PAGE_SIZE))
  const requestedPage = Number(params.get("page"))
  const page = Number.isSafeInteger(requestedPage) ? Math.min(pageCount, Math.max(1, requestedPage)) : 1
  const start = (page - 1) * PAGE_SIZE
  const end = Math.min(start + PAGE_SIZE, matches.length)
  const visible = matches.slice(start, end)

  function changeFilters(changes: Record<string, string>) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    next.delete("page")
    setParams(next, { replace: true })
  }

  function changePage(nextPage: number) {
    const next = new URLSearchParams(params)
    if (nextPage === 1) next.delete("page")
    else next.set("page", String(nextPage))
    setParams(next)
    resultsRef.current?.scrollIntoView({ block: "start" })
  }

  const pageButton = "min-h-11 rounded border grid-line px-3 transition-colors hover:text-coco-accent disabled:cursor-default disabled:opacity-35"

  return <>
    <div className="catalog-toolbar directory-toolbar">
      <label className="directory-search">
        <span className="mb-1.5 block text-xs text-coco-ink/60">{searchLabel}</span>
        <input type="search" value={query} onChange={event => changeFilters({ q: event.target.value })} />
      </label>
      {lang === "ja" && <label>
        <span className="mb-1.5 block text-xs text-coco-ink/60">{t.directory_index}</span>
        <select value={mode} onChange={event => changeFilters({
          index: event.target.value === "latin" ? "latin" : "", initial: "",
        })}>
          <option value="kana">{t.directory_kana}</option>
          <option value="latin">A–Z</option>
        </select>
      </label>}
      <label>
        <span className="mb-1.5 block text-xs text-coco-ink/60">{t.directory_sort}</span>
        <select value={order} onChange={event => changeFilters({ sort: event.target.value === "desc" ? "desc" : "" })}>
          <option value="asc">{mode === "kana" ? t.directory_kana_asc : "A → Z"}</option>
          <option value="desc">{mode === "kana" ? t.directory_kana_desc : "Z → A"}</option>
        </select>
      </label>
    </div>
    {options.length > 1 && <CatalogFilterBar compact label={t.directory_index} options={options} value={initial}
      onChange={value => changeFilters({ initial: value })} />}
    <p ref={resultsRef} role="status" className="scroll-mt-28 text-xs text-coco-ink/60">
      {matches.length ? t.directory_result_range.replace("{start}", String(start + 1))
        .replace("{end}", String(end)).replace("{total}", String(matches.length)) : t.museum_search_no_results}
    </p>
    {visible.length > 0 && <CatalogGrid>{visible.map(({ entry }) => renderEntry(entry, search))}</CatalogGrid>}
    {pageCount > 1 && <nav aria-label={t.directory_pages} className="flex flex-wrap items-center justify-center gap-3 text-xs text-coco-ink/65">
      <button type="button" className={pageButton} disabled={page === 1} onClick={() => changePage(page - 1)}>{t.directory_previous}</button>
      <select aria-label={t.directory_pages} className="min-h-11 rounded border grid-line bg-coco-bg px-3"
        value={page} onChange={event => changePage(Number(event.target.value))}>
        {Array.from({ length: pageCount }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1} / {pageCount}</option>)}
      </select>
      <button type="button" className={pageButton} disabled={page === pageCount} onClick={() => changePage(page + 1)}>{t.directory_next}</button>
    </nav>}
  </>
}
