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
  const stage = "2025-assault-lily-shinsetsu-odaiba"
  assert.deepEqual(find("makihara-yui", stage).sharedPerformances.map(item => item.id), ["show-01", "show-02", "show-03", "show-04", "show-05"])
  assert.deepEqual(find("harusaki-non", stage).sharedPerformances.map(item => item.id), ["show-06", "show-07", "show-08", "show-09"])
  const shanghai = find("yonezawa-akane", "2025-mygo-avemujica-shanghai-extra").sharedPerformances
  assert.deepEqual(shanghai.map(item => item.startAt), ["2025-10-11T19:00", "2025-10-12T18:00"])
  assert.equal(shanghai[0].timeZone, "Asia/Shanghai")
})

test("different times on the same day and dates without a start time do not count", () => {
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

function renderRoute(Component, entry, path, state) {
  return renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [{ pathname: entry, state }] },
    createElement(Routes, null, createElement(Route, { path, element: createElement(Component, { lang: "en" }) }))
  ))
}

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
  const venue = renderRoute(VenueDetails, "/venues/keio-arena-tokyo", "/venues/:venueId", { fromVenueArchive: true })
  assert.match(venue, /href="\/museum\/venues"/)
  assert.match(venue, /href="\/museum\/activities\?activity=2024-mygo-6th-live"/)
  assert.match(venue, /href="\/museum\/activities\?activity=2025-mygo-8th-live"/)
})

test("the migrated official title link keeps the former Eventernote reference", () => {
  const activity = activities.find(record => record.id === "2024-mygo-movie-part-2-stage-greetings")
  assert.equal(activity.link, "https://mygo-movie.bang-dream.com/event/")
  assert.ok(activity.sources.some(source => source.url === "https://www.eventernote.com/events/398023"))
})
