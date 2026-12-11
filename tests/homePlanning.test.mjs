import assert from "node:assert/strict"
import { after, test } from "node:test"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { createServer } from "vite"

const server = await createServer({
  configFile: false,
  esbuild: { jsx: "automatic" },
  ssr: { resolve: { conditions: ["module"] }, noExternal: ["react-router-dom", "react-router"] },
  server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: "custom",
})
after(() => server.close())

const { findNextActivity } = await server.ssrLoadModule("/src/utils/nextActivity.ts")
const { findActivityAnniversaries } = await server.ssrLoadModule("/src/utils/activityAnniversaries.ts")
const { getActivityOccurrences } = await server.ssrLoadModule("/src/utils/activitySchedule.ts")
const { getAttendanceKey } = await server.ssrLoadModule("/src/utils/attendance.ts")
const { buildCalendarData } = await server.ssrLoadModule("/src/hooks/useCalendarEvents.ts")
const { toggleAttendance } = await server.ssrLoadModule("/src/hooks/useAttendance.ts")

const show = {
  id: "show", category: "Stage", title: { ja: "公演", en: "Show" }, link: "https://example.com/show",
  performances: [
    { id: "matinee", startAt: "2026-11-27T11:00" },
    { id: "evening", startAt: "2026-11-27T19:00" },
  ],
}

test("the home summary skips an ongoing timed show and routine updates, but includes manually confirmed appearances", () => {
  const now = Date.parse("2026-11-27T11:30+09:00")
  const weekly = {
    ...show, id: "weekly", category: "Program", performances: [],
    recurrence: { type: "weekly", startOn: "2026-11-27", endOn: "2026-12-04", weekday: "friday", startTime: "12:00" },
  }
  const manual = {
    ...weekly, id: "manual", recurrence: { type: "manual" }, performances: [{ startAt: "2026-11-27T16:00" }],
  }
  assert.equal(findNextActivity([weekly, show], now).occurrence.id, "evening")
  assert.equal(findNextActivity([weekly, show, manual], now).activity.id, "manual")
  assert.equal(findNextActivity([weekly], now), undefined)
})

test("anniversaries use the calendar day and list each activity once per historical date", () => {
  const doubleShow = { ...show, id: "double-show", performances: [
    { startAt: "2025-11-27T11:00" },
    { startAt: "2025-11-27T19:00" },
    { startAt: "2025-11-28T00:30" },
  ] }
  const exhibition = { ...show, id: "exhibition", performances: [], startDate: "2024-11-26", endDate: "2024-11-28" }
  const lateShow = { ...show, id: "late-show", category: "Live", performances: [{ startAt: "2023-11-28T00:30" }] }
  const program = { ...doubleShow, id: "program", category: "Program" }
  const matches = findActivityAnniversaries([exhibition, show, lateShow, doubleShow, program], "2026-11-27", "Asia/Hong_Kong")
  assert.deepEqual(matches.map(({ activity, date }) => [activity.id, date]), [
    ["double-show", "2025-11-27"], ["exhibition", "2024-11-27"], ["late-show", "2023-11-27"],
  ])
  assert.deepEqual(findActivityAnniversaries([doubleShow], "2026-02-28", "Asia/Tokyo"), [])
})

test("the home summary omits empty anniversaries and links each visible row to its record", async () => {
  const { default: HomeActivitySummaries } = await server.ssrLoadModule("/src/components/HomeActivitySummaries.tsx")
  const { MemoryRouter } = await server.ssrLoadModule("react-router-dom")
  const render = anniversaries => renderToStaticMarkup(createElement(MemoryRouter, null,
    createElement(HomeActivitySummaries, { anniversaries, now: "2026-12-07T12:00", lang: "en" })))
  assert.doesNotMatch(render([]), /On this day/)
  const html = render([
    { activity: show, date: "2026-11-27" },
    { activity: { ...show, id: "other-activity" }, date: "2025-11-27" },
  ])
  assert.match(html, /On this day/)
  assert.equal((html.match(/<li>/g) ?? []).length, 2)
  assert.match(html, /href="\/museum\/activities\?activity=show"/)
  assert.match(html, /href="\/museum\/activities\?activity=other-activity"/)
})

test("one attendance mark follows a rescheduled performance and its calendar slot across time zones", () => {
  const key = getAttendanceKey(show, getActivityOccurrences(show)[1])
  const rescheduled = {
    ...show,
    performances: [{ id: "evening", startAt: "2026-11-28T00:30" }, ...show.performances.slice(0, 1)],
  }
  const events = buildCalendarData([rescheduled], undefined, "Asia/Hong_Kong").flatMap(month =>
    month.weeks.flatMap(week => week.flatMap(day => day.events))
  )
  assert.equal(events[1].attendanceKey, key)
  assert.notEqual(events[0].attendanceKey, key)
  assert.equal(events[1].date, "2026-11-27")
  const recurring = { ...show, recurrence: { type: "manual" } }
  assert.equal(getAttendanceKey(recurring, getActivityOccurrences(recurring)[1]), undefined)
})

test("attendance toggles persist a single slot and allow that selection to be removed", () => {
  const localStorage = new Map()
  const win = new EventTarget()
  win.localStorage = {
    getItem: (key) => localStorage.get(key) ?? null,
    setItem: (key, value) => localStorage.set(key, value),
  }
  const previous = globalThis.window
  globalThis.window = win
  try {
    toggleAttendance("show/id:evening")
    toggleAttendance("show/id:matinee")
    toggleAttendance("show/id:evening")
    assert.deepEqual(JSON.parse(localStorage.get("activity-attendance-v1")), ["show/id:matinee"])
  } finally {
    if (previous === undefined) delete globalThis.window
    else globalThis.window = previous
  }
})
