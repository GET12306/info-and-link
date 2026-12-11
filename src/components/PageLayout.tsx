import type { ReactNode } from "react"
import type { Language } from "../types"
import { SiteBackLink, type BackDestination } from "./SiteNavigation"

export function PageLayout({
  children,
  compact = false,
}: {
  children: ReactNode
  compact?: boolean
}) {
  return (
    <div className={`${compact ? "space-y-12" : "space-y-20"} pb-32`}>
      {children}
    </div>
  )
}

export function PageHeader({
  title,
  subtitle,
  back,
  children,
}: {
  title: string
  subtitle?: string
  back?: { lang: Language; fallback?: BackDestination }
  children?: ReactNode
}) {
  return (
    <header className="border-b grid-line pb-12">
      {back && <SiteBackLink lang={back.lang} fallback={back.fallback}
        className="mb-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-coco-ink/50 transition-colors hover:text-coco-accent" />}

      <div>
        <h1 className={`${subtitle || children ? "mb-4 " : ""}text-5xl font-serif md:text-7xl`}>{title}</h1>
        {subtitle && (
          <p className="text-xs uppercase tracking-widest text-coco-ink/50">{subtitle}</p>
        )}
        {children}
      </div>
    </header>
  )
}
