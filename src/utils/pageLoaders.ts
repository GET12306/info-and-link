/** Share pending imports between navigation preloading and React.lazy. Retry failed preloads. */
export function createPageLoader<T>(load: () => Promise<T>) {
  let pending: Promise<T> | undefined
  return () => {
    pending ??= load().catch((error) => {
      pending = undefined
      throw error
    })
    return pending
  }
}

export const pageLoaders = {
  home: createPageLoader(() => import("../pages/Home")),
  profile: createPageLoader(() => import("../pages/Profile")),
  activityDetails: createPageLoader(() => import("../pages/ActivityDetails")),
  activities: createPageLoader(() => import("../pages/Activities")),
  tickets: createPageLoader(() => import("../pages/TicketInfo")),
  museum: createPageLoader(() => import("../pages/Museum")),
  credits: createPageLoader(() => import("../pages/Credits")),
  pastActivities: createPageLoader(() => import("../pages/PastActivities")),
  programs: createPageLoader(() => import("../pages/Programs")),
  programDetails: createPageLoader(() => import("../pages/ProgramDetails")),
  media: createPageLoader(() => import("../pages/Media")),
  dailyPosts: createPageLoader(() => import("../pages/DailyPosts")),
  archivedAccounts: createPageLoader(() => import("../pages/ArchivedAccounts")),
  about: createPageLoader(() => import("../pages/About")),
  venueDetails: createPageLoader(() => import("../pages/VenueDetails")),
  venueArchive: createPageLoader(() => import("../pages/VenueArchive")),
  performerArchive: createPageLoader(() => import("../pages/PerformerArchive")),
  staffDetails: createPageLoader(() => import("../pages/StaffDetails")),
}

const routes: Record<string, () => Promise<unknown>> = {
  "/": pageLoaders.home,
  "/profile": pageLoaders.profile,
  "/activities": pageLoaders.activities,
  "/tickets": pageLoaders.tickets,
  "/museum": pageLoaders.museum,
  "/museum/credits": pageLoaders.credits,
  "/museum/activities": pageLoaders.pastActivities,
  "/museum/programs": pageLoaders.programs,
  "/museum/media": pageLoaders.media,
  "/museum/daily-posts": pageLoaders.dailyPosts,
  "/museum/accounts": pageLoaders.archivedAccounts,
  "/museum/venues": pageLoaders.venueArchive,
  "/museum/performers": pageLoaders.performerArchive,
  "/about": pageLoaders.about,
}

export function preloadPage(pathname: string) {
  const load = pathname.startsWith("/activities/") ? pageLoaders.activityDetails
    : pathname.startsWith("/venues/") ? pageLoaders.venueDetails
    : pathname.startsWith("/museum/performers/") ? pageLoaders.performerArchive
    : pathname.startsWith("/museum/staff/") ? pageLoaders.staffDetails
    : pathname.startsWith("/museum/programs/") ? pageLoaders.programDetails : routes[pathname]
  // Speculative loading must not interrupt the outgoing page or produce unhandled rejections.
  return load?.().catch(() => undefined)
}
