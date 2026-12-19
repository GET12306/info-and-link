import assert from "node:assert/strict"
import { after, test } from "node:test"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { createServer } from "vite"
import yaml from "@modyfi/vite-plugin-yaml"

const server = await createServer({
  configFile: false, plugins: [yaml()], esbuild: { jsx: "automatic" },
  ssr: { resolve: { conditions: ["module"] }, noExternal: ["react-router-dom", "react-router"] },
  server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: "custom",
})
after(() => server.close())

const { default: activities } = await server.ssrLoadModule("/src/data/activities.ts")
const { ACTIVITY_CASTS } = await server.ssrLoadModule("/src/data/activityCasts.ts")
const { PERFORMERS } = await server.ssrLoadModule("/src/data/performers.ts")
const { getVenue } = await server.ssrLoadModule("/src/data/venues.ts")
const { activityReference } = await server.ssrLoadModule("/src/editor/activityNavigation.ts")
const { validateResourceDocument } = await server.ssrLoadModule("/src/editor/resourceValidation.ts")
const { indexActivitiesByPerformer, indexActivitiesByVenue, matchesDirectoryQuery } = await server.ssrLoadModule("/src/utils/activityIndex.ts")
const { previousSitePage, trackSiteLocation } = await server.ssrLoadModule("/src/utils/siteHistory.ts")
const { SiteNavigation } = await server.ssrLoadModule("/src/components/SiteNavigation.tsx")
const { MemoryRouter, Route, Routes } = await server.ssrLoadModule("react-router-dom")
const activityIds = new Set(activities.map(activity => activity.id))
const activityReferences = new Map(activities.map(activity => [activity.id, activityReference(activity, true)]))
const performerIds = new Set(PERFORMERS.map(performer => performer.id))

test("published cast records resolve activity, performer and timed performance references", () => {
  assert.deepEqual(validateResourceDocument("performers", PERFORMERS), [])
  assert.deepEqual(validateResourceDocument("activity-casts", ACTIVITY_CASTS, activityIds, activityReferences, performerIds), [])
  const invalid = { ...ACTIVITY_CASTS[0], activityId: "missing-event", members: [
    { performerId: "missing-person", performances: ["unknown-show"] },
  ] }
  const issues = validateResourceDocument("activity-casts", [invalid], activityIds, activityReferences, performerIds)
  assert.ok(issues.some(issue => issue.path.endsWith(".activityId")))
  assert.ok(issues.some(issue => issue.path.endsWith(".performerId")))
  assert.ok(issues.some(issue => issue.path.endsWith(".performances[0]")))
})

test("the performer query uses show assignments for recurring casts, opening acts and double casts", () => {
  const byPerformer = indexActivitiesByPerformer(activities, ACTIVITY_CASTS)
  const find = (performerId, activityId) => byPerformer.get(performerId)?.find(record => record.activity.id === activityId)
  const concert = "2024-mygo-7th-live"
  assert.equal(find("yomiya-hina", concert).sharedPerformances.length, 1)
  assert.deepEqual(find("nakamachi-arale", concert).sharedPerformances, [])
  assert.equal(find("kohinata-mika", concert), undefined, "the organizer reported a withdrawal")
  assert.equal(find("kubota-miyu", "2025-animejapan-nijigasaki-news-stage").sharedPerformances[0].startAt, "2025-03-23T15:35")
  const neoDoll = "2023-neo-doll-musical"
  assert.equal(activities.find(activity => activity.id === neoDoll).performances.length, 7)
  assert.equal(find("suzumura-seri", neoDoll).sharedPerformances.length, 7)
  for (const performerId of ["ikuta-teru", "yajima-minon", "sato-yuria", "shimono-yuki"]) {
    assert.deepEqual(find(performerId, neoDoll).sharedPerformances, [])
  }
  const stage = "2025-assault-lily-shinsetsu-odaiba"
  assert.deepEqual(find("makihara-yui", stage).sharedPerformances.map(item => item.id), ["show-01", "show-02", "show-03", "show-04", "show-05"])
  assert.deepEqual(find("harusaki-non", stage).sharedPerformances.map(item => item.id), ["show-06", "show-07", "show-08", "show-09"])
  const shanghai = find("yonezawa-akane", "2025-mygo-avemujica-shanghai-extra").sharedPerformances
  assert.deepEqual(shanghai.map(item => item.startAt), ["2025-10-11T19:00", "2025-10-12T18:00"])
  assert.equal(shanghai[0].timeZone, "Asia/Shanghai")
})

test("Nijigasaki 9th counts both dated shows for the entire roster before times are announced", async () => {
  const id = "2027-06-nijigasaki-9th"
  const cast = ACTIVITY_CASTS.find(item => item.activityId === id)
  const index = indexActivitiesByPerformer(activities, [cast])
  assert.equal(index.size, 13)
  for (const [record] of index.values()) {
    assert.deepEqual(record.sharedPerformances.map(show => show.id), ["show-01", "show-02"])
  }
  assert.deepEqual(activityReferences.get(id).castPerformances.map(show => show.key), ["show-01", "show-02"])
  const { default: Archive } = await server.ssrLoadModule("/src/pages/PerformerArchive.tsx")
  const html = renderRoute(Archive, "/museum/performers/onishi-aguri?filter=shared", "/museum/performers/:performerId")
  assert.match(html, /datetime="2027-06-19">2027.06.19<\/time>/i)
  assert.match(html, /datetime="2027-06-20">2027.06.20<\/time>/i)
})

test("different times on the same day and dates without a matching show ID do not count", () => {
  const activity = { id: "example", performances: [
    { id: "matinee", startAt: "2025-09-20T13:00" },
    { startAt: "2025-09-20T18:00" },
    { occursOn: "2025-09-21" },
  ] }
  const cast = { activityId: activity.id, defaultPerformances: "all", members: [
    { performerId: "hayashi-coco", performances: ["matinee"] },
    { performerId: "evening-cast", performances: ["2025-09-20T18:00"] },
    { performerId: "all-dates" },
  ] }
  const index = indexActivitiesByPerformer([activity], [cast])
  assert.equal(index.get("evening-cast")[0].sharedPerformances.length, 0)
  assert.deepEqual(index.get("all-dates")[0].sharedPerformances.map(item => item.id), ["matinee"])
  const dateOnly = { ...activity, performances: [{ occursOn: "2025-09-21" }] }
  assert.deepEqual(indexActivitiesByPerformer([dateOnly], [cast]).get("all-dates")[0].sharedPerformances, [])
})

test("renamed venues are searchable by old name and keep activities from both names under one ID", () => {
  const venue = getVenue("keio-arena-tokyo")
  assert.ok(matchesDirectoryQuery("武蔵野の森 総合スポーツプラザ", [venue.name.ja, venue.formerName.ja]))
  const attached = indexActivitiesByVenue(activities).get(venue.id)
  assert.ok(attached.some(activity => activity.id === "2024-mygo-6th-live"))
  assert.ok(attached.some(activity => activity.id === "2025-mygo-8th-live"))
  assert.equal(indexActivitiesByVenue([{ id: "unlinked", venueNote: venue.formerName }]).size, 0)
})

function renderRoute(Component, entry, path, lang = "en") {
  const { pathname, search } = new URL(entry, "https://example.test")
  return renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [{ pathname, search }] },
    createElement(SiteNavigation, null, createElement(Routes, null,
      createElement(Route, { path, element: createElement(Component, { lang }) })))
  ))
}

test("reading staff stay off the schedule list and stay separate from co-performers", async () => {
  const { default: ArchivedActivityEntry } = await server.ssrLoadModule("/src/components/ArchivedActivityEntry.tsx")
  const { default: ActivityRow } = await server.ssrLoadModule("/src/components/ActivityRow.tsx")
  const { default: StaffDetails } = await server.ssrLoadModule("/src/pages/StaffDetails.tsx")
  const { default: Museum } = await server.ssrLoadModule("/src/pages/Museum.tsx")
  const { ACTIVITY_STAFF, STAFF_BY_ID } = await server.ssrLoadModule("/src/data/activityStaff.ts")
  assert.deepEqual(validateResourceDocument("activity-staff", ACTIVITY_STAFF, activityIds, undefined, new Set(STAFF_BY_ID.keys())), [])
  const activity = activities.find(item => item.id === "2024-itsuka-nemuri-ni-tsuku-hi")
  const render = Component => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Component, { activity, lang: "ja", now: "2026-12-17T10:00" })))
  const html = render(ArchivedActivityEntry)
  assert.match(html, /スタッフ（3）/)
  assert.match(html, /脚本・演出/)
  assert.match(html, /href="\/museum\/staff\/obu-kyohei"/)
  assert.match(html, /株式会社M-SMILE/)
  assert.doesNotMatch(html, /eventernote|1810222295509549448/)
  assert.doesNotMatch(render(ActivityRow), /\/museum\/staff/)
  assert.doesNotMatch(renderRoute(Museum, "/museum", "/museum"), /\/museum\/staff/)
  const detail = renderRoute(StaffDetails, "/museum/staff/m-smile", "/museum/staff/:staffId")
  assert.match(detail, /Organizer \/ Production/)
  assert.match(detail, /href="\/museum\/activities\?activity=2024-itsuka-nemuri-ni-tsuku-hi"/)
  assert.match(renderRoute(StaffDetails, "/museum/staff/unknown", "/museum/staff/:staffId"), /Staff record not found/)
  const performers = indexActivitiesByPerformer(activities, ACTIVITY_CASTS)
  assert.equal(performers.has("m-smile"), false)
  assert.equal(performers.get("tsuchiya-rio").find(record => record.activity.id === activity.id).sharedPerformances.length, 2)
})

test("the directories render only one page and apply locale initials, order and search before pagination", async () => {
  const { default: PerformerArchive } = await server.ssrLoadModule("/src/pages/PerformerArchive.tsx")
  const { default: VenueArchive } = await server.ssrLoadModule("/src/pages/VenueArchive.tsx")
  const first = renderRoute(PerformerArchive, "/museum/performers", "/museum/performers")
  const second = renderRoute(PerformerArchive, "/museum/performers?page=2", "/museum/performers")
  const links = html => [...html.matchAll(/href="(\/museum\/performers\/[^"]+)"/g)].map(match => match[1])
  assert.equal(links(first).length, 24)
  assert.equal(links(second).length, 24)
  assert.ok(links(second).every(link => !links(first).includes(link)))
  assert.match(second, /25–48 of/)
  const japanese = renderRoute(PerformerArchive, "/museum/performers?initial=%E3%81%8B&q=クボタ&page=99",
    "/museum/performers", "ja")
  assert.deepEqual(links(japanese), ["/museum/performers/kubota-miyu"])

  const venuePage = renderRoute(VenueArchive, "/museum/venues?page=2", "/museum/venues")
  assert.equal((venuePage.match(/href="\/venues\//g) ?? []).length, 24)
  const venues = query => renderRoute(VenueArchive, `/museum/venues?${query}`, "/museum/venues", "ja")
  const formerName = encodeURIComponent("武蔵野の森 総合スポーツプラザ")
  assert.match(venues(`initial=%E3%81%8B&q=${formerName}`), /href="\/venues\/keio-arena-tokyo"/)
  const ascending = venues("index=latin&initial=Z")
  const descending = venues("index=latin&initial=Z&sort=desc")
  assert.ok(ascending.indexOf("/venues/zepp-divercity-tokyo") < ascending.indexOf("/venues/zepp-sapporo"))
  assert.ok(descending.indexOf("/venues/zepp-divercity-tokyo") > descending.indexOf("/venues/zepp-sapporo"))
})

test("the new Museum entries lead to directories and the indexes link directly to activity records", async () => {
  const { default: Museum } = await server.ssrLoadModule("/src/pages/Museum.tsx")
  const { default: PerformerArchive } = await server.ssrLoadModule("/src/pages/PerformerArchive.tsx")
  const { default: VenueDetails } = await server.ssrLoadModule("/src/pages/VenueDetails.tsx")
  const museum = renderRoute(Museum, "/museum", "/museum")
  assert.match(museum, /href="\/museum\/performers"/)
  assert.match(museum, /href="\/museum\/venues"/)
  const performer = renderRoute(PerformerArchive, "/museum/performers/kubota-miyu", "/museum/performers/:performerId")
  assert.match(performer, /Miyu Kubota/)
  assert.match(performer, /Shared performances: 1/)
  assert.match(performer, /datetime="2025-03-23T06:35:00.000Z"/i)
  assert.match(performer, /href="\/museum\/activities\?activity=2025-animejapan-nijigasaki-news-stage"/)
  assert.match(performer, /href="\/museum\/performers"/)
  const venue = renderRoute(VenueDetails, "/venues/keio-arena-tokyo", "/venues/:venueId")
  assert.match(venue, /href="\/museum\/venues"/)
  assert.match(venue, /href="\/museum\/activities\?activity=2024-mygo-6th-live"/)
  assert.match(venue, /href="\/museum\/activities\?activity=2025-mygo-8th-live"/)
  const missingVenue = renderRoute(VenueDetails, "/venues/missing-venue", "/venues/:venueId")
  assert.match(missingVenue, /href="\/museum\/venues"/)
})

test("site back follows the real visit chain across lists, details and query-only entries", () => {
  const entry = (key, pathname, search = "") => ({ key, pathname, search, hash: "" })
  const museum = entry("museum", "/museum", "?q=live&date=2025")
  const directory = entry("directory", "/museum/venues")
  const page2 = entry("page2", "/museum/venues", "?page=2")
  const filtered = entry("filtered", "/museum/venues", "?page=2&initial=K")
  const venue = entry("venue", "/venues/keio-arena-tokyo")
  const activity = entry("activity", "/museum/activities", "?activity=2025-mygo-8th-live")
  const performer = entry("performer", "/museum/performers/yomiya-hina")
  let history = { entries: [museum], index: 0 }
  for (const [location, action] of [[directory, "PUSH"], [page2, "PUSH"], [filtered, "REPLACE"],
    [venue, "PUSH"], [activity, "PUSH"], [performer, "PUSH"]]) {
    history = trackSiteLocation(history, location, action)
  }
  assert.deepEqual(previousSitePage(history, performer), { entry: activity, delta: -1 })
  history = trackSiteLocation(history, activity, "POP")
  assert.deepEqual(previousSitePage(history, activity), { entry: venue, delta: -1 })
  history = trackSiteLocation(history, venue, "POP")
  assert.deepEqual(previousSitePage(history, venue), { entry: filtered, delta: -1 })
  history = trackSiteLocation(history, filtered, "POP")
  assert.deepEqual(previousSitePage(history, filtered), { entry: museum, delta: -2 })
  history = trackSiteLocation(history, venue, "POP") // Browser Forward restores the same trail.
  assert.deepEqual(previousSitePage(history, venue), { entry: filtered, delta: -1 })
  const tickets = entry("tickets", "/tickets")
  history = trackSiteLocation(history, tickets, "PUSH")
  assert.ok(!history.entries.includes(activity))
  assert.equal(previousSitePage(history, tickets).entry, venue)
  const unknown = entry("outside-history", "/activities")
  history = trackSiteLocation(history, unknown, "POP")
  assert.equal(previousSitePage(history, unknown), undefined)
})

test("the migrated official title link keeps the former Eventernote reference", () => {
  const activity = activities.find(record => record.id === "2024-mygo-movie-part-2-stage-greetings")
  assert.equal(activity.link, "https://mygo-movie.bang-dream.com/event/")
  assert.ok(activity.sources.some(source => source.url === "https://www.eventernote.com/events/398023"))
})
