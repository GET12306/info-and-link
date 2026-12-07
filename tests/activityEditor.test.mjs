import assert from "node:assert/strict"
import fs from "node:fs"
import { after, test } from "node:test"
import { parse } from "yaml"
import { createServer } from "vite"
import yaml from "@modyfi/vite-plugin-yaml"

const server = await createServer({
  configFile: false,
  plugins: [yaml()],
  server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: "custom",
})
after(() => server.close())

const { validateActivities } = await server.ssrLoadModule("/src/editor/activityValidation.ts")
const { updateActivityDocument } = await server.ssrLoadModule("/tools/content-editor/vitePlugin.ts")
const { getPerformanceOccurrences } = await server.ssrLoadModule("/src/utils/activitySchedule.ts")
const { mergeActivityDraft } = await server.ssrLoadModule("/src/editor/activityDraftMerge.ts")
const source = fs.readFileSync("src/data/activities.yaml", "utf8")
const activities = parse(source)
const venueIds = new Set(parse(fs.readFileSync("src/data/venues.yaml", "utf8")).venues.map((venue) => venue.id))

test("the current activity file has stable unique IDs and passes editor validation", () => {
  assert.ok(activities.length > 0)
  assert.equal(new Set(activities.map((activity) => activity.id)).size, activities.length)
  assert.deepEqual(validateActivities(activities, venueIds), [])
  assert.deepEqual(
    [...new Set(activities.flatMap((activity) => activity.venueIds ?? []))]
      .filter((venueId) => !venueIds.has(venueId)),
    []
  )
})

test("Skip and Loafer keeps the complete timed schedule and both first advance lotteries", () => {
  const activity = activities.find((item) => item.id === "2026-skip-and-loafer-musical")
  assert.equal(activity.performances.length, 18)
  assert.ok(activity.performances.every((performance) => performance.startAt))
  assert.equal(activity.performances[0].startAt, "2026-03-06T18:00")
  assert.equal(activity.performances.at(-1).startAt, "2026-03-22T12:00")
  assert.equal(activity.durationMinutes, 150)
  assert.deepEqual(activity.venueIds, ["theater-h", "umeda-theater-drama-city"])
  assert.deepEqual(activity.ticketInfo.entries.map(({ startAt, endAt }) => [startAt, endAt]), [
    ["2025-10-24T12:00", "2025-11-17T23:59"],
    ["2025-10-24T12:00", "2025-11-04T23:59"],
  ])
})

test("the Hong Kong doors-open milestone survives schedule normalization", () => {
  const activity = activities.find((item) => item.id === "2026-hong-kong-fan-meeting")
  const [matinee] = getPerformanceOccurrences(activity.performances)
  assert.ok(matinee.milestones.some(
    (milestone) => milestone.kind === "doors" && milestone.at === "14:30"
  ))
})

test("validation rejects duplicate IDs and invalid nested schedules", () => {
  const invalid = structuredClone(activities)
  invalid[1].id = invalid[0].id
  invalid[2].performances = [{ startAt: "2026-09-12T18:00", occursOn: "2026-09-12" }]
  const issues = validateActivities(invalid)
  assert.ok(issues.some((issue) => issue.path === "activities[1].id"))
  assert.ok(issues.some((issue) => issue.path === "activities[2].performances[0]"))
})

test("ticket boundaries accept either dates or precise times but reject legacy pairs", () => {
  const mixedPrecision = structuredClone(activities)
  mixedPrecision[0].ticketInfo = {
    entries: [{
      type: { ja: "一般発売", en: "General Sale" },
      scheduleLabel: "2026.09.10-09.12",
      startAt: "2026-09-10T12:00",
      endAt: "2026-09-12",
    }],
  }
  assert.deepEqual(validateActivities(mixedPrecision), [])

  mixedPrecision[0].ticketInfo.entries[0].startDate = "2026-09-10"
  const issues = validateActivities(mixedPrecision)
  assert.ok(issues.some((issue) => issue.message.includes("startDate/endDate 已停用")))
})

test("weekly rule-date supplements use timed records and manual recurrence needs authored dates", () => {
  const invalid = structuredClone(activities)
  const weekly = invalid.find((activity) => activity.id === "maison-de-coco")
  weekly.performances = [{ occursOn: "2026-09-04" }]
  const manual = invalid.find((activity) => activity.id === "tricolor")
  manual.performances = []
  manual.program = undefined
  manual.performancesFile = undefined
  invalid[0].recurring = true

  const issues = validateActivities(invalid)
  assert.ok(issues.some((issue) => issue.message.includes("每周规则日期的补充场次须使用 startAt")))
  assert.ok(issues.some((issue) => issue.message.includes("manual 循环活动至少需要一个手动场次")))
  assert.ok(issues.some((issue) => issue.message.includes("recurring 已停用")))
})

test("YAML updates retain the reference header and comments on untouched records", () => {
  const next = structuredClone(activities)
  next[2].description.ja = "更新後の説明"
  const output = updateActivityDocument(source, next)
  assert.match(output, /# 数据结构参考/)
  assert.match(output, /# - id: "2026-example-event"/)
  assert.match(output, /# -{20,}/)
  assert.match(output, /#\s+endAt: "2026-07-20".*截止日/)
  assert.match(output, /ja: "更新後の説明"/)
  assert.equal(parse(output)[2].description.ja, "更新後の説明")
  assert.deepEqual(validateActivities(parse(output)), [])
})

test("stale editor drafts merge with unrelated changes from disk", () => {
  const base = [
    { id: "first", title: { ja: "一", en: "One" }, link: "https://one.example" },
    { id: "second", title: { ja: "二", en: "Two" }, link: "https://two.example" },
  ]
  const local = structuredClone(base)
  local[0].title.en = "Local One"
  local.push({ id: "third", title: { ja: "三", en: "Three" }, link: "https://three.example" })
  const latest = structuredClone(base)
  latest[1].link = "https://updated.example"

  const merged = mergeActivityDraft(base, local, latest)
  assert.deepEqual(merged.conflicts, [])
  assert.equal(merged.activities.find((item) => item.id === "first").title.en, "Local One")
  assert.equal(merged.activities.find((item) => item.id === "second").link, "https://updated.example")
  assert.equal(merged.activities.at(-1).id, "third")
})

test("stale editor drafts report same-field conflicts without dropping local input", () => {
  const base = [{ id: "event", title: { ja: "元", en: "Base" } }]
  const local = [{ id: "event", title: { ja: "元", en: "Local draft" } }]
  const latest = [{ id: "event", title: { ja: "元", en: "Disk edit" } }]

  const merged = mergeActivityDraft(base, local, latest)
  assert.deepEqual(merged.conflicts, ["event.title.en"])
  assert.equal(merged.activities[0].title.en, "Local draft")
})


test("schedule validation rejects inputs that export cannot represent", () => {
  const base = { id: "event", category: "Live", scheduleLabel: "2026.10.10", title: { ja: "例", en: "Example" }, link: "https://example.com", performances: [{ startAt: "2026-10-10T18:00" }] }
  for (const change of [
    { startDate: "2026-10-10" },
    { endDate: "2026-10-11" },
    { durationMinutes: 90.5 },
    { performances: [{ occursOn: "2026-10-10", endAt: "2026-10-10T20:00" }] },
  ]) {
    assert.ok(validateActivities([{ ...base, ...change }], venueIds).some(issue => issue.severity === "error"), JSON.stringify(change))
  }
  assert.deepEqual(validateActivities([base], venueIds), [])
  assert.deepEqual(validateActivities([{ ...base, venueIds: [[...venueIds][0]] }], venueIds), [])
  assert.deepEqual(validateActivities([{ ...base, venueIds: ["missing-venue"] }], venueIds), [{
    path: "activities[0].venueIds[0]",
    message: "venues.yaml 中尚未收录这个 id；活动仍可保存",
    severity: "warning",
  }])
})

test("save completion rebases newer input without marking it as saved", () => {
  const submitted = [{ id: "event", title: { ja: "元", en: "Submitted" }, link: "https://example.com" }]
  const saved = structuredClone(submitted)
  saved[0].link = "https://example.com/disk-change"
  const current = structuredClone(submitted)
  current[0].title.en = "Typed while saving"
  current.push({ id: "new", title: { ja: "新", en: "New draft" } })
  const next = mergeActivityDraft(submitted, current, saved)
  assert.deepEqual(next.conflicts, [])
  assert.equal(next.activities[0].title.en, "Typed while saving")
  assert.equal(next.activities[0].link, saved[0].link)
  assert.equal(next.activities[1].id, "new")
  assert.notDeepEqual(next.activities, saved)
  assert.equal(saved[0].title.en, "Submitted")
  assert.deepEqual(mergeActivityDraft(submitted, [], saved).activities, [])
})
