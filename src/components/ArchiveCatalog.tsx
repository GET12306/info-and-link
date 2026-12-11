import { useState, type ReactNode } from "react"
import ExternalAnchor from "./ExternalAnchor"
import { SiteBackLink } from "./SiteNavigation"
import { TRANSLATIONS } from "../i18n"
import type { Language } from "../types"

/** Compact archive primitives, independent of the spacious event-page layout. */
export function ArchiveCatalog({ title, lang, backLabel = TRANSLATIONS[lang].back_to_museum, backTo = "/museum", children }: {
  title: string; lang: Language; backLabel?: string; backTo?: string; children: ReactNode
}) {
  return <div className="archive-catalog">
    <header className="catalog-header">
      <SiteBackLink lang={lang} fallback={{ to: backTo, label: backLabel }}
        className="inline-flex items-center gap-2 text-xs text-coco-ink/60 hover:text-coco-accent" />
      <h1 className="mt-4 text-3xl font-serif sm:text-4xl">{title}</h1>
    </header>
    {children}
  </div>
}
export function CatalogGrid({ children }: { children: ReactNode }) {
  return <div className="catalog-grid">{children}</div>
}
export function CatalogEntry({ children, id }: { children: ReactNode; id?: string }) {
  return <article id={id} className="catalog-entry scroll-mt-24">{children}</article>
}

/** Shared pill filters for archive collections. */
export function CatalogFilterBar<T extends string>({
  label,
  options,
  value,
  onChange,
  compact = false,
}: {
  label: string
  options: ReadonlyArray<{ value: T; label: string }>
  value: T
  onChange: (value: T) => void
  compact?: boolean
}) {
  return <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
    {options.map(option => <button
      key={option.value}
      type="button"
      aria-pressed={value === option.value}
      onClick={() => onChange(option.value)}
      className={`rounded-full border text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coco-accent ${compact ? "min-h-9 min-w-9 px-2" : "px-4 py-2"} ${value === option.value ? "border-coco-accent bg-coco-accent text-white" : "grid-line text-coco-ink/60 hover:border-coco-accent/50 hover:text-coco-accent"}`}
    >
      {option.label}
    </button>)}
  </div>
}

/** One type treatment for every archive record, linked or not. */
export function CatalogEntryTitle({ children, href, id, level = 2, suffix }: {
  children: ReactNode; href?: string; id?: string; level?: 2 | 3; suffix?: ReactNode
}) {
  const Heading = level === 2 ? "h2" : "h3"
  return <Heading id={id} className="min-w-0 break-words font-serif text-base font-normal leading-6">
    {href ? <ExternalAnchor href={href} className="inline-flex min-w-0 items-start gap-1.5 transition-colors hover:text-coco-accent">
      <span className="min-w-0">{children}</span>{suffix}
    </ExternalAnchor> : children}
  </Heading>
}


/** Smaller record titles use the same serif typography and hover treatment. */
export function CatalogItemTitle({ children, href, suffix }: {
  children: ReactNode; href?: string; suffix?: ReactNode
}) {
  return <h3 className="min-w-0 break-words font-serif text-sm font-normal leading-6">
    {href ? <ExternalAnchor href={href} className="inline-flex min-w-0 items-start gap-1.5 transition-colors hover:text-coco-accent">
      <span className="min-w-0">{children}</span>{suffix}
    </ExternalAnchor> : children}
  </h3>
}

/** Compact archive links stay neutral until the shared red hover transition. */
export function CatalogTextLink({ children, href, suffix }: {
  children: ReactNode; href: string; suffix?: ReactNode
}) {
  return <ExternalAnchor href={href} className="inline-flex min-w-0 items-start gap-1.5 text-xs leading-5 text-coco-ink/70 transition-colors hover:text-coco-accent">
    <span className="min-w-0 break-words">{children}</span>{suffix}
  </ExternalAnchor>
}

/** Native disclosure keeps archive details inline and keyboard accessible. */
export function CatalogDisclosure({ label, children, nested = false, deferMount = false }: {
  label: string
  children: ReactNode | (() => ReactNode)
  nested?: boolean
  deferMount?: boolean
}) {
  const [activated, setActivated] = useState(false)
  return <details className="catalog-disclosure" onToggle={(event) => {
    if (deferMount && event.currentTarget.open) setActivated(true)
  }}>
    <summary className={`cursor-pointer py-2 text-xs font-medium transition-colors hover:text-coco-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coco-accent ${nested ? "text-coco-ink/55" : "text-coco-ink/65"}`}>{label}</summary>
    <div className="pb-2 pt-1">{(!deferMount || activated) && (typeof children === "function" ? children() : children)}</div>
  </details>
}
