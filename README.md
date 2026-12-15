# Coco Unofficial Info Hub

A bilingual Japanese/English fan-made information hub for **Coco Hayashi (林 鼓子)**.

The site collects profile details, official links, upcoming and archived activities, a compact event calendar, and ticket information. It is built as a static React app and deployed with Cloudflare tooling.

This project is unofficial and is not affiliated with or endorsed by LIBERTE or Coco Hayashi.

See the [website improvement history (中文)](docs/feature-history.zh-CN.md) for a dated account of feature, UI, and maintenance improvements, excluding routine content updates.

## Features

- **Bilingual UI**: Uses Japanese only when the browser's primary language is Japanese; otherwise defaults to English. A manual language choice is persisted and kept in sync with the document `lang` attribute.
- **Responsive layout**: desktop navigation plus a narrow-screen menu for mobile and compact browser widths.
- **Dark mode**: system, light, and dark theme options.
- **Home calendar**: shows timed activities on the visitor's local calendar day and in their local time zone; date-only events keep their authored calendar date.
- **Activities page**: groups current activities by category and moves finished activities to an archive page automatically.
- **Add to calendar**: downloads one performance or all remaining known performances as an ICS file, with automatic readiness checks and a manual content switch.
- **Ticket Info page**: shows current ticket lotteries, presales, and sales. Finished activities retain their ticket records in an inline disclosure on the past-activities page.
- **Photobooks page**: presents published photobooks in a compact catalogue with collapsible descriptions, bibliographic details, cover attribution, and official links.
- **Data-driven content**: profile, links, activities, photobooks, and performance credits are stored in YAML files under `src/data/`.

## Tech Stack

- [React 19](https://react.dev)
- [TypeScript](https://www.typescriptlang.org)
- [Vite 6](https://vite.dev)
- [Tailwind CSS 4](https://tailwindcss.com)
- [react-router-dom](https://reactrouter.com)
- [motion](https://motion.dev)
- [lucide-react](https://lucide.dev/icons)
- [react-icons](https://react-icons.github.io/react-icons/)
- [date-fns](https://date-fns.org/)
- [@modyfi/vite-plugin-yaml](https://github.com/Modyfi/vite-plugin-yaml)
- [Cloudflare Vite Plugin](https://developers.cloudflare.com/workers/vite-plugin/)
- [Wrangler](https://developers.cloudflare.com/workers/wrangler/)

## Project Structure

```text
src/
├── components/          # Reusable UI components
├── config/              # Shared display metadata such as activity categories
├── data/                # YAML content files
├── hooks/               # Calendar and theme hooks
├── pages/               # Route-level pages
├── utils/               # Activity and ticket status helpers
├── App.tsx              # Routes and app shell
├── i18n.ts              # UI translation dictionary
├── index.css            # Tailwind theme and global styles
└── types.ts             # Shared TypeScript interfaces
```

Important content files:

- `src/data/activities.yaml`: activities and optional ticket information.
- `src/data/activity-schedules/*.yaml`: optional child schedules using the same `performances` structure as inline activity schedules; Maigo Center uses `maigo-center.yaml`.
- `src/data/profile.yaml`: localized profile name and an ordered, extensible `items` list. Add,
  remove, or reorder items there; the home page automatically chooses a dense responsive
  column count instead of assuming two items per row.
- `src/data/links.yaml`: all official and external resource links shown on the home page.
- `src/data/photobooks.yaml`: published photobooks, descriptions, cover sources, bibliographic details, and official links.
- `src/data/credits.yaml`: screen, game, and audio performance credits; scheduled appearances remain in `activities.yaml`.
- `src/data/programs.yaml`: show, broadcast, and project archives that do not need activity scheduling or ticket status.
- `src/data/activity-resources.yaml`: posts, photos, videos, reports, and merchandise links attached to activities by ID.
- `src/data/fan-projects.yaml`: fan project data, currently not routed in the app.

## Getting Started

Use Node.js and npm.

```bash
npm install
npm run dev
```

The dev script starts Vite with the project-defined host and port settings.

Useful scripts:

```bash
npm run editor    # Open the local YAML content editor on 127.0.0.1:7231
npm run lint      # Strict TypeScript and unused-code checks
npm test          # All regression tests and published-content validation
npm run check     # Type-check, run all tests, and build
npm run test:calendar # Calendar export and readiness regression tests
npm run test:editor   # Activity schema, ID, and YAML round-trip tests
npm run test:resources-editor # Resource editor validation and YAML round-trip tests
npm run test:tickets  # Ticket boundary and status regression tests
npm run build     # Build the production bundle
npm run preview   # Build and preview through Wrangler
npm run deploy    # Build and deploy with Wrangler
npm run clean     # Remove dist/
```

No local environment variables are required for normal development.

## Local YAML Editor

For routine activity, ticket, and resource updates, start the repository-local editor:

```bash
npm run editor
```

Then open `http://127.0.0.1:7231/editor.html`. Use the top tabs to switch between
`activities.yaml`, `activity-resources.yaml`, `daily-posts.yaml`, `magazines.yaml`, `notes.yaml`, and
`programs.yaml`. The editor can search, create,
duplicate, and delete activities; edit and reorder performances, milestones, and
ticket entries; preview the selected YAML; and validate the entire file before saving.
It writes directly to the selected file under `src/data/`, so review the Git diff as usual.

The editor server binds only to the loopback interface, rejects non-local API calls,
checks that the YAML has not changed since it was loaded, validates again on save,
and replaces the file atomically. Saves to the same file are serialized within the
editor server, with a unique temporary file for each write. Input entered while
a save is pending remains an unsaved draft. Inactive tabs retain their drafts and
pause automatic polling. `editor.html` is explicitly excluded from the
production build and has no deployed write API.

Saving YAML keeps the editor's selected tab, filters, scroll position, and drafts
in place. In editor mode, YAML changes refresh only the website preview; the
editor reads data through its API instead of receiving a Vite page reload.
Source-code hot updates and the normal development server are unaffected.

Simple top-level fields are described in `src/editor/activityEditorSchema.ts`, so a
future text, URL, date, number, checkbox, or select field can be added to the form by
updating that schema. Nested structures with their own ordering or conditional rules
still need a focused editor component. Unknown fields are retained when existing data
is edited and are surfaced in the UI rather than silently discarded.

Resource-file fields and their nested structures are configured in
`src/editor/resourceEditorSchema.ts`. Existing entries refresh automatically while
unchanged. If a file changes during an unsaved edit, saving stops without discarding
the form rather than overwriting the newer file.

## UI Composition

New pages should be assembled from small reusable primitives instead of introducing
another all-purpose data-page schema:

- `PageLayout` and `PageHeader` provide the shared page structure and optional back link.
- `EmptyState` is included only on pages whose data can reasonably be empty.
- `Museum` is the shared archive entry point; archive pages return to `/museum`.
- `ExternalAnchor` enforces consistent external-link security behavior.
- `ActivityRow`, `TicketGroup`, and `TicketEntryRow` own domain-specific display rules.
- `VenueLabel` keeps activity venues in a consistent position on activity and ticket pages.
- `PhotoBookEntry` owns the compact cover layout and bibliographic display rules for photobooks.
- `activityCategories.ts` is the single source for category order, labels, compact labels, and icons.

Required domain fields should stay in the TypeScript interfaces, while truly optional
display regions should be expressed as optional component props. Avoid a generic
component with many unrelated flags; prefer composition or a small discriminated
variant such as the current/past ticket-row variants.

## Activity Data Format

Activities live in `src/data/activities.yaml`. Each item should follow this shape:

```yaml
- id: "2026-example-event"
  category: "Live"
  scheduleLabel: "2026.09.12"
  performances:
    - startAt: "2026-09-12T14:30"
    - startAt: "2026-09-12T17:30"
  title:
    ja: "LIBERTE LIVE 2026 ～ First Act ～"
    en: "LIBERTE LIVE 2026 ~ First Act ~"
  venueIds: ["kiwa-tennoz"]
  description:
    ja: "ゲスト出演"
    en: "Guest appearance"
  link: "https://example.com"
```

Required fields:

- `id`: permanent, unique lowercase slug used by navigation, UI identity, and calendar UIDs. Once published, do not rename it when a title or URL changes.
- `category`: one of `Stage`, `Musical`, `Program`, `Event`, `Live`, `Reading`, or `Other`. Use `Program` for streamed/broadcast programs and `Event` for in-person events.
- `scheduleLabel`: required update-frequency text for recurring programs (for example `Weekly` or `Monthly`); episode dates never replace it. For other activities, it is a fallback required only when no dates are known; known dates use `YYYY.MM.DD` or a date range.
- `program.appearanceNote`: optional bilingual short note after the update frequency, such as rotating cast or selected appearances. This changes presentation only; detailed dates remain in the appearance schedule.
- `timeZone`: optional IANA time zone for all machine-readable activity and recurrence times. Omit it to author in `Asia/Tokyo` (UTC+9), even when an event takes place in Hong Kong or Taiwan. Set `Asia/Hong_Kong` or `Asia/Taipei` only when the source schedule is actually published in that local time.
- `title.ja` and `title.en`: bilingual title.
- `link`: source or official activity information URL.
- `sources`: optional reference links with `url` and `label` (plain text or ja/en). When replacing an Eventernote URL in `link` with the verified official event page, retain the old reference here.

Recommended fields:

- `startDate`: machine-readable first date in `YYYY-MM-DD` for a continuous date range.
- `endDate`: machine-readable last date in `YYYY-MM-DD`; omit it for a single-day activity.
- `performances`: exact non-consecutive dates or timed performances. A performance uses either `occursOn: YYYY-MM-DD` or `startAt: YYYY-MM-DDTHH:mm` in the activity's `timeZone`, and can have a bilingual `label`.
- `performances[].id`: optional stable ID unique within an activity, for example `show-01`. Keep it when rescheduling so visitors' attendance marks follow the same performance. Older entries without IDs and continuous date ranges use their authored date or start time.
- `milestones`: optional supplementary times within a performance, such as an update, merchandise sales, or doors opening. They can be selected for calendar export, but never change whether the parent performance is all-day, its end time, or activity status. `at` and `until` use same-day `HH:mm` values in the activity's `timeZone`, not full date-times.
- `durationMinutes`: positive integer duration shared by timed performances. An individual performance's `endAt` overrides it.
- `recurrence`: marks an ongoing program and describes its schedule. Use `type: manual` for confirmed irregular appearances, `type: monthly` for a fixed monthly weekday, or the bounded `type: weekly` rule described below.
- `venueIds`: stable IDs from `src/data/venues.yaml`, shared by activity, ticket, and calendar displays. Use `venueNote.ja` / `venueNote.en` for an area or an unannounced venue; the legacy `venue` field is no longer displayed.
- `description.ja` and `description.en`: role, appearance note, or other short context. Use `venueIds` / `venueNote` for venue information.

### Cast records

The Museum's **Co-performers** directory searches the names, aliases, and
permanent IDs in `src/data/performers.yaml`. To record participation, create
one entry per activity in `src/data/activity-casts.yaml`:

```yaml
- activityId: "example-activity"
  coverage: "partial"
  sourceUrl: "https://example.com/event/cast"
  defaultPerformances: "all"
  members:
    - performerId: "example-regular-performer"
    - performerId: "example-alternate-performer"
      role: { ja: "ゲスト", en: "Guest" }
      performances: ["show-02"]
    - performerId: "example-opening-act"
      performances: []
```

Use `complete` when the record includes everyone named by the cited roster in
the activity's scope. Co-performance is calculated from the overlap with Coco's
performances. Use `defaultPerformances: "all"` if the roster generally
applies to all performances and use `members[].performances` for exceptions.
Ordinary members inherit the default. An empty list overrides it when the
performer has no linked slot. If the lineup varies substantially, omit the
default and fill in each known assignment. Use the performance's `id`, or its
`startAt` if the performance has no ID. Give date-only shows a stable ID to count them before start times are announced. If the activity includes performances without Coco, add her as a
member and list her own slots. The local editor has **Performers** and
**Activity Casts** tabs.

### Production staff

In **Staff** (`src/data/staff.yaml`), give each person or organization a stable
ID. In **Activity Staff** (`src/data/activity-staff.yaml`), create one record
per activity. Add each `staffId` once under `credits`, with separate Japanese
and English labels for each item in `roles`. Use `detail` for a work title or
an affiliation at the time of the production. Keep verification links in the
activity's `editorSources`.

Visitors can expand **Staff** on a Museum event and follow a name to the other
activities credited to that ID. Production credits do not affect cast counts.

### Venue lookup

The Museum's **Venues** directory searches both current and former names. The
venue page lists all activities with the same `venueIds` reference. Keep the
same ID through a rename and update the venue's `name`, `formerName` or
`aliases`. Free-text `venueNote` is display information and is not matched as
a venue ID.

Date behavior:

- Use either `performances` or the continuous `startDate`/`endDate` range for one activity, not both.
- Each normalized occurrence becomes a separate calendar item. An activity becomes past after its final occurrence ends.
- A timed performance ends at its own `endAt`, otherwise after the activity's `durationMinutes`, otherwise after the system default of 90 minutes. Durations may cross midnight.
- A date-only `occursOn` performance is treated as an all-day occurrence and remains current through `23:59` in its source time zone. Its displayed calendar date does not shift for visitors elsewhere.
- A milestone uses `kind: update`, `merch`, `doors`, or `other` with an `at: HH:mm` time in the activity's source zone. `update` is an information/content publication time, `merch` is merchandise sales, `doors` is when the venue opens for entry (not the performance start), and `other` is any separately labelled supplementary time. Add `until: HH:mm` for a same-day interval. `other` requires a bilingual `label`; a label on a standard kind overrides its default name.
- `endAt` belongs to the same performance item as `startAt`: align the two fields and do not add another list marker (`-`) before `endAt`.
- A `recurrence` block keeps a program in the current-activities list independently of its latest known occurrence. Manual recurrence never invents dates; weekly recurrence generates only inside its explicit `startOn`–`endOn` range.
- The calendar only uses machine-readable schedule fields. `scheduleLabel` is display-only and never affects status or sorting.
- For non-consecutive dates, use date-only `performances` instead of a broad `startDate` to `endDate` interval.

Example with non-consecutive date-only performances:

```yaml
- id: "2026-example-multi-day-event"
  category: "Live"
  scheduleLabel: "2026.06.06-07, 06.13-14"
  performances:
    - occursOn: "2026-06-06"
    - occursOn: "2026-06-07"
    - occursOn: "2026-06-13"
    - occursOn: "2026-06-14"
  title:
    ja: "イベント名"
    en: "Event Title"
  description:
    ja: "出演情報"
    en: "Appearance details"
  link: "https://example.com"
```

### Recurring Programs

All activities, including recurring programs, use `performances`. A long schedule
may be moved to a clearly named child YAML, without changing its field structure:

```yaml
# activities.yaml (inside the program's existing activity)
recurrence:
  type: "manual"
program:
  display: "episodes"
performancesFile: "activity-schedules/maigo-center.yaml"
description:
  ja: "毎週水曜 19:00。出演者は配信後に確認しています。"
  en: "Wednesdays at 19:00. Appearances are confirmed after publication."
calendarExport: "disabled"
```

The child file `src/data/activity-schedules/maigo-center.yaml` contains:

```yaml
performances:
  - startAt: "2026-10-07T19:00"
    episode: "123"
    link: "https://example.com/episode-123"
```

Use either inline `performances` or `performancesFile`, never both in the source YAML.
Child names must match `activity-schedules/<lowercase-hyphenated-name>.yaml`, and
each child belongs to only one activity. The website joins the YAML files at its
data boundary; it never reads audit JSON for displayed content.

Only add confirmed appearances. Use `startAt: YYYY-MM-DDTHH:mm` for the actual
publication time in the activity's `timeZone` (JST by default), or `occursOn:
YYYY-MM-DD` when only the date is known. Omit `episode` or `link` until known;
episode numbers are strings and may contain special labels such
as `SP`. Optional bilingual `description` provides per-episode context. Add
`status: expired` if a listening link stops working, retaining the appearance record.

The usual update schedule and explanatory notes belong in `description`; they do
not generate future appearances. `program.display: episodes` is a presentation
option only: schedule calculations still use the common `performances` logic.

The Maigo Center archive was checked against the official playlist on 2026-10-21:
all 200 public numbered episodes (#1–#200) were checked, and 86 explicitly name Coco
Hayashi or Taki Shiina in that episode's personality field. Their episode numbers,
direct links, and actual publication times are now recorded. Seven additional private
playlist items could not be identified and are not counted. The four original dates
are preserved. See [the audit](docs/data-audits/maigo-center.md) for coverage and evidence.

The activity card initially shows only its description and a disclosure button matching
other activity schedules. Opening it shows five records per page, with listening
links on the episode titles, and a link to the full archive. The archive at
`/museum/programs/:activityId` also uses five records per page. Records are included
in Museum search and the home calendar; a past publication remains clickable and
opens its archive record. Exact times follow the visitor's time zone, while date-only
records retain their authored calendar date. A record count means collected
appearances, not all appearances in the program's history.

Selected-appearance programs such as `bang-dream-tv-live` and
`nijigaku-monthly-live-stream` use manual `performances`, never automatic weekly
or monthly predictions. Add only Coco Hayashi's appearances. Store each episode's
number in `episode` or its individual title in `label`; the activity title stays
the general program name.

The Activities page's appearance schedule includes every recorded/confirmed
episode, including future dates (and bounded rule-generated dates for recurring
programs). Museum lists and search keep their published-only filter. The two
views use the same records without deleting future plans or prematurely archiving them.
Set `program.showSchedule: false` to hide only the Activities page's appearance
schedule button for a particular program. This does not affect Museum records,
calendar events, or schedule maintenance. The activity editor exposes this toggle;
Discover Broadcast Room and Maison de Coco disable it.

In `activity-resources.yaml`, optional `performance` must match that episode's
exact `startAt` or `occursOn`. Resources then display under the episode, keeping
the usual Coco/official/agency/cast source titles inside it. Post publication dates
do not determine the episode. Omit `performance` for program-wide resources.
The resource editor offers an episode selector and an “add resources for this
episode” action; the save API rejects references to unrecorded episodes.

In the Activities editor, select Maigo Center, then use the standard performance
editor to add/edit/delete episode numbers, dates, links, link status, and bilingual
notes. It shows five records per editor page. The ordinary Save YAML button writes
the main activity and its child schedule to their correct files, preserves YAML
comments on untouched records, and checks revisions across both files. Copies of
an activity own an inline schedule rather than sharing the original child's file.
The audit JSON retains excluded/unavailable records as evidence only; its
`included` flags are not runtime filters or an editing requirement.
Other recurring programs continue to use the following schedule rules.

Tricolor uses manual dates in `activity-schedules/tricolor.yaml`, editable through
the same activity editor. The official archive was checked through episode 41;
episodes 32 and 33 explicitly omit Coco Hayashi and are excluded. Main and bonus
tracks on the same date count as one appearance. The program homepage is the only
listening link. Existing future dates remain on the calendar, but all episode
archives (including manual schedules) wait until the publication date/time before
displaying them. See [the source audit](docs/data-audits/tricolor.md).

Fixed monthly programs can use a shared rule instead of adding every future date:

```yaml
recurrence:
  type: "monthly"
  startOn: "2026-07-01"
  endMonth: "2027-01"
  weekday: "thursday"
  weekOfMonth: 1
  updateTime: "12:00"
  firstEpisode: 1
  # Optional exceptions refer to the ORIGINAL rule date:
  overrides:
    - date: "2026-11-05"
      occursOn: "2026-11-12"
      updateTime: "14:00"
    - date: "2026-12-03"
      cancelled: true
program:
  display: "episodes"
calendarExport: "disabled"
```

Discover Broadcast Room uses the first Thursday rule starting July 2026. Generated
dates are ordinary all-day performances with an update milestone, not one-hour
appointments. Episode numbers advance by month from `firstEpisode`; a moved or
cancelled date does not renumber subsequent months. Optional `performances` entries
merge by their original scheduled date, allowing per-episode links, notes, labels,
and special update times; off-rule entries can represent special episodes. Existing
authored dates and times are retained. Use `recurrence.overrides` to reschedule or
cancel a regular episode rather than adding a second copy on its replacement date.

The editor exposes these rule and exception fields. Extend `endMonth` manually
to generate more regular episodes. The last month is inclusive, and other
activities do not affect the generation range. Explicit special episodes and
rescheduled dates can fall outside that range without extending the regular
schedule. Museum pages include only episodes whose update time has arrived.

Monthly programs whose dates are irregular or only gradually announced use manual
recurrence. Add only confirmed dates to `performances`:

```yaml
recurrence:
  type: "manual"
performances:
  - occursOn: "2026-09-03"
  - occursOn: "2026-10-01"
    milestones:
      - kind: "update"
        at: "12:00"
```

Programs with a fixed weekly day and time use a bounded generation rule:

```yaml
recurrence:
  type: "weekly"
  startOn: "2026-09-01"
  endOn: "2026-09-30"
  weekday: "friday"
  startTime: "22:00"
  overrides:
    - date: "2026-09-18"
      startTime: "22:30"
    - date: "2026-09-25"
      cancelled: true
```

- `startOn` and `endOn` are inclusive boundaries of the currently confirmed range; extending the schedule requires changing `endOn` explicitly.
- `weekday` is one of `sunday` through `saturday`, and `startTime` is `HH:mm` in the activity's source zone.
- `overrides` may change one generated date's time or cancel it. Its `date` must be a date that the base rule would generate.
- Optional `firstEpisode` is a non-negative integer that numbers generated slots; cancellation does not renumber later weeks.
- Weekly `performances` (inline or in a child YAML) supplement a rule slot's actual `startAt`, labels and metadata, or add an off-rule special episode. A rule's explicit time override takes precedence; only one supplement is allowed per date. Manual recurrence requires at least one performance, unless the program uses the episode archive above.
- Generated Program times are labelled as updates rather than stage-performance starts in the site UI.

Maison de Coco uses this weekly rule from January 9, 2026 at 22:00, with episode
numbers starting at 1. Its child `activity-schedules/maison-de-coco.yaml` contains
the January 2 date-only episode 0 and the May 15 birthday livestream; the latter
has its actual 20:00 start in the child record and occupies that week's normal slot.
The official RADIO list was checked through episode 42 (October 23, 2026).
Museum history includes only already-published updates and keeps the usual
five-record pagination. The activity's overall homepage is used for listening;
individual episode links are intentionally omitted.

Example with two performances on the same day:

```yaml
- id: "2026-example-two-shows"
  category: "Live"
  scheduleLabel: "2026.10.10"
  durationMinutes: 120
  performances:
    - startAt: "2026-10-10T14:30"
      label:
        ja: "昼公演"
        en: "Matinee"
    - startAt: "2026-10-10T18:30"
      label:
        ja: "夜公演"
        en: "Evening"
  title:
    ja: "イベント名"
    en: "Event Title"
  link: "https://example.com"
```

Example with supplementary times:

```yaml
- id: "2026-example-program"
  category: "Program"
  scheduleLabel: "2026.09.10"
  calendarExport: "enabled"
  performances:
    - occursOn: "2026-09-10"
      milestones:
        - kind: "update"
          at: "12:00"
  title:
    ja: "番組名"
    en: "Program title"
  link: "https://example.com/program"
```

```yaml
- id: "2026-example-show-with-milestones"
  category: "Live"
  scheduleLabel: "2026.10.10"
  durationMinutes: 120
  performances:
    - startAt: "2026-10-10T18:00"
      milestones:
        - kind: "merch"
          at: "14:00"
          until: "16:30"
        - kind: "doors"
          at: "17:00"
  title:
    ja: "イベント名"
    en: "Event Title"
  link: "https://example.com"
```

## Calendar Downloads

The current Activities page offers **Add to calendar** when an activity has valid
Japanese and English titles, an HTTP(S) source link, and exact start times for all
listed performances. The download is generated in the visitor's browser when they
click a download button, using the site's currently loaded activity data and UI
language. No calendar API, account connection, or additional service is required.

Control availability per activity in `src/data/activities.yaml`:

```yaml
calendarExport: "auto"     # Default when omitted: all performances need exact start times.
# calendarExport: "enabled"  # Manually allow valid date-only entries as all-day placeholders.
# calendarExport: "disabled" # Hide downloads until you decide the information is ready.
```

`enabled` does not bypass invalid/missing dates, titles, or source links. A display-only
`scheduleLabel` cannot generate an event. Malformed or conflicting schedules block
export instead of silently downloading a partial schedule. The existing site calendar
and automatic archive rules are unchanged.

- Only occurrences that have not ended in absolute time are offered.
- **Performance Schedule**, bulk calendar export, and calendar settings share one toolbar.
  Calendar settings select performance starts, doors, merchandise sales, and other
  supplementary times for both bulk and individual-performance downloads. At least one
  type always remains selected.
- Date-only entries and continuous ranges require `enabled`; each date is an all-day
  placeholder. Only use ranges when every day is intended.
- Exact times are converted from the activity's source zone to the visitor's browser timezone. The ICS contains
  a `VTIMEZONE` definition and uses that timezone on `DTSTART` and `DTEND`, including
  daylight-saving transitions where applicable.
- Explicit `endAt` overrides `durationMinutes`. When neither is provided, the generated
  event uses the same 90-minute default as the site's status logic.
- Manual recurring programs export only explicitly listed dates. Weekly programs export only occurrences generated inside their finite confirmed range; ICS files never contain an open-ended recurrence rule.
- Each generated `VEVENT` contains the title, performance label, optional venue, and one
  standard `URL` property. It intentionally omits `DESCRIPTION`. A milestone with
  `until` uses that end time; doors and merchandise otherwise end at the performance
  start, while other times use the default 60-minute duration.

ICS downloads are **one-time snapshots, not subscriptions**. Updating YAML and deploying
the site affects future downloads; it cannot update events already imported by visitors.
Re-importing may create duplicates, depending on the calendar app. UIDs are deterministic for the permanent activity `id`
and occurrence start/date, but are not a synchronization guarantee. Changing a title
or source URL therefore does not change an existing occurrence's UID.

For later automatic updates, a separately hosted calendar subscription feed at a stable
HTTPS URL is possible without a calendar-provider API. That feature would need durable
performance IDs, revision/cancellation handling, and published feed updates. Durable
activity IDs are already present.
Refresh timing is controlled by the subscribing app. It is not implemented here.

The schedule renderer exposes toolbar, per-performance action, and footer slots.
`AddToCalendar` connects these to `useCalendarDownload`; file delivery is independent
of display. `buildActivityCalendar` accepts a typed `selection` (`all` or explicit
performance keys) plus selected event types. Milestones use their own UID namespace and
do not change the parent performance's status or duration.

Run `npm run test:calendar`, `npm run lint`, and `npm run build` after changing export logic.

## Ticket Data Format

Only activities with ticket information need a `ticketInfo` block. Ticket entries are shown on the Ticket Info page while they are current, and move to the past-ticket archive after their `endAt` has passed.

```yaml
- id: "2026-example-ticketed-event"
  category: "Live"
  scheduleLabel: "2026.09.12"
  performances:
    - startAt: "2026-09-12T14:30"
    - startAt: "2026-09-12T17:30"
  title:
    ja: "LIBERTE LIVE 2026 ～ First Act ～"
    en: "LIBERTE LIVE 2026 ~ First Act ~"
  venueIds: ["kiwa-tennoz"]
  link: "https://example.com/event"
  ticketInfo:
    link: "https://example.com/tickets"
    price:
      ja: "7,700円 + ドリンク代600円"
      en: "7,700 yen + 600 yen drink fee"
    entries:
      - type:
          ja: "-鼓星- 先行予約受付"
          en: "Fan Club Presale"
        startAt: "2026-07-04T12:00"
        endAt: "2026-07-12"
        scheduleLabel: "2026.07.04-07.12"
        description:
          ja: "LIBERTE TICKETにて受付"
          en: "Available through LIBERTE TICKET"
        link: "https://example.com/tickets/presale"
```

Ticket field notes:

- The activity-level `venueIds` / `venueNote` are displayed on both activity and ticket pages; do not duplicate them inside `ticketInfo`.
- `ticketInfo.link`: optional ticket overview URL and the middle link fallback level.
- `ticketInfo.price`: optional price shared by every ticket entry for the activity.
- `entries`: list of ticket lotteries, presales, general sales, or TBA entries.
- `entry.type.ja` and `entry.type.en`: visible ticket entry name. This text is clickable in the UI.
- `entry.timeZone`: optional IANA zone override for a ticket stage; otherwise it inherits the activity's `timeZone` (default `Asia/Tokyo`).
- `entry.startAt`: optional start boundary. Use either `YYYY-MM-DD` or minute-precise `YYYY-MM-DDTHH:mm` in the entry's source zone. A date-only value starts at `00:00`.
- `entry.endAt`: optional closing boundary in the same two formats. A date-only value remains open through `23:59`; if the official cutoff is unknown, the parent activity `endDate` may be used.
- `entry.scheduleLabel`: language-independent display fallback, required only when both `startAt` and `endAt` are absent. A known start, end, or pair takes precedence, rendered as `YYYY.MM.DD` or `YYYY.MM.DD HH:mm` after the usual time-zone conversion.
- `entry.price`: optional price override for an exceptional ticket stage. The UI falls back to `ticketInfo.price` when omitted.
- `entry.description`: optional application conditions or other supplementary details, with the same meaning as activity `description`.
- `entry.link`: optional URL for this exact ticket entry. Link resolution is `entry.link`, then `ticketInfo.link`, then the activity `link`.

Ticket status behavior:

- `upcoming`: the current instant is before the entry start.
- `open`: the current instant is on or after the entry start, and not after the entry end.
- `past`: the current instant is after the entry end.
- `tba`: no machine-readable ticket dates are provided.

Unqualified machine-readable times default to Japan Standard Time (`Asia/Tokyo`), regardless of venue. An explicit activity or ticket entry `timeZone` changes how those strings are interpreted. Timed schedules, ticket windows, and calendar downloads are displayed in the visitor's browser time zone; date-only labels remain calendar dates in their source zone. Date-only starts mean `00:00` and date-only ends remain active through `23:59` in the source zone. Times that do not exist because of a daylight-saving transition are rejected by the editor; repeated times use the first occurrence.

For sales without a published cutoff, copy the parent activity `endDate` into the ticket entry's `endAt` instead of using an empty string so the entry can move to the archive.

## Contribution Notes

When adding or editing content:

- Give every activity a permanent unique `id`; do not derive UI identity from its list position.
- Keep Japanese and English fields in sync.
- Use `YYYY-MM-DD` for machine-readable dates and `YYYY-MM-DDTHH:mm` for precise times in the declared source zone (default `Asia/Tokyo`). Ticket `startAt`/`endAt` accept either format and supply boundary defaults for date-only values.
- Recurring programs always use `scheduleLabel` for their update frequency. Other activities and ticket entries use it as a fallback when no dates are known; it never affects sorting or status. Display punctuation (`.` and spaces) does not change ISO dates stored in YAML.
- Keep venue information only at the activity level unless a future performance explicitly needs a different venue.
- Prefer exact source links from official sites or reliable announcements.
- For irregular programs, use `recurrence.type: manual` and add only confirmed dates to `performances`. For fixed monthly programs, use `recurrence.type: monthly` with exceptions for rescheduling or cancellation. For fixed weekly programs, update the bounded `recurrence.endOn`; never create an unbounded weekly rule.
- Run `npm run check` before opening a PR.

## Deployment

The project includes Cloudflare configuration through `wrangler.jsonc` and the Cloudflare Vite plugin.

```bash
npm run build
npm run deploy
```

Cloudflare deployment may require local Wrangler authentication or project-level Cloudflare settings.

## License

This project is licensed under the Apache License 2.0. See `LICENSE`.

## Disclaimer

This is an unofficial fan project. It is not affiliated with or endorsed by LIBERTE or Coco Hayashi. All event and ticket information should be verified against official sources before use.

## Museum collections

Museum has five direct child routes and no per-record detail routes:

- `/museum/credits`: anime, game, screen, and audio credits from `credits.yaml`.
- `/museum/activities`: finished scheduled activities from `activities.yaml`.
- `/museum/programs`: show and project archives from `programs.yaml`.
- `/museum/media`: one filterable view over `photobooks.yaml`, `magazines.yaml`, and `notes.yaml`.
- `/museum/daily-posts`: standalone daily-life posts from `daily-posts.yaml`.

Card titles and descriptions are localized in `src/i18n.ts`; card order, icons,
and routes are defined by `src/pages/Museum.tsx`. Catalogue details use inline
native disclosures rather than deeper routes.

Activity-related X / Instagram posts, merchandise announcements, photos, videos,
and reports remain in `src/data/activity-resources.yaml`. Each resource owns its
publication date, kind, platform, localized title, optional description, and optional
status. Use `url` for an individual resource. For a large set of cast/staff photos,
use `links` instead: its entries may be plain URL strings for fast bulk entry or
objects with per-link `date`, `label`, `platform`, and `status` overrides. The UI
derives compact X handles or host names for unlabeled links, counts actual links,
and keeps the collection in a second initially collapsed section. A resource's
`activityId` must match `activities.yaml`. Current and archived activity cards render
matching resources inside an initially collapsed disclosure, sorted newest first.
Ticket history is likewise rendered inline from the activity's unchanged
`ticketInfo` structure. Run resource checks with
`node --test tests/activityResources.test.mjs`.

Programs, photobooks, magazines, and articles use the same optional
`relatedResources` structure directly on each record. This field is reserved for
supplementary posts, photos, videos, reports, and similar material; it accepts the
same single `url` or bulk `links` forms and renders through the same collapsed UI.
Existing link fields keep their narrower roles: a program's `url` and an article's
`link` are the primary destination, photobook/magazine `links` are official,
publisher, or purchase destinations, and an article's `relatedLinks` represents
named continuations such as later parts of the same interview. YAML templates in
all four data files include a `relatedResources` example.

Deferred editor follow-up (after the grouped-resource presentation is approved):
add a multiline “one URL per line” input that detects the
platform, and emits the compact `links` YAML form. This is not part of the current editor yet; existing grouped-link fields reject
duplicate URLs within the same group.

## Dense archive catalogues

`src/components/ArchiveCatalog.tsx` provides `ArchiveCatalog`, `CatalogGrid`, and
`CatalogEntry` for compact reference pages, with styles in `src/index.css`.
Credits, programs, activities, photobooks, magazines, and articles use compact
headers and short-reading-width entries: two columns when the content container is
at least 46rem wide, otherwise one column.

Add magazine appearances to `src/data/magazines.yaml`. Only `title` is required;
all other top-level fields are optional. Text accepts a plain string or a partial
`ja`/`en` object, with fallback to the available language. Publication dates may be
YYYY, YYYY-MM, or YYYY-MM-DD; undated entries sort last. Covers have no empty
placeholder when omitted or unavailable. Each supplied cover or link requires a
URL. The YAML includes a commented template. The prepared title/content search
and publication-year filtering UI is disabled pending further refinement. Run
`node --test tests/magazines.test.mjs` for focused checks.


### Shared museum layout and inline activity history

All museum child pages use `ArchiveCatalog`, `CatalogGrid`, and `CatalogEntry`
from `src/components/ArchiveCatalog.tsx`. `CatalogDisclosure` provides a shared,
keyboard-accessible, initially collapsed detail section for ticket records and
photobook descriptions. Desktop catalogues use two columns and narrow containers
use one; opening a detail section stays in the same card and does not navigate.

`ArchivedActivityEntry` shows ticket entries and activity resources belonging to a
finished activity. Entry-specific ticket prices and links take precedence over
activity-level defaults. Empty disclosures are omitted. The current-ticket page
keeps its existing filtering behavior. Verify with
`node --test tests/archiveCatalog.test.mjs`.

### Everyday posts

`/museum/daily-posts` collects standalone daily-life posts in
`src/data/daily-posts.yaml`, without activity or program IDs. Only `title` and
`url` are required. The card title always opens this primary post. Add optional
`links` for related reposts, replies, or follow-ups so the page keeps the whole
topic in one card. A related link may be a plain URL string or an object with
`url` plus optional `label`, `date`, `platform`, and `status` overrides. Series
level values are inherited by its links. Optional fields are `id`, `date` (YYYY-MM-DD), `platform`,
`description`, `tags`, and link `status`. Text accepts a string or a partially
translated ja/en object. The YAML contains commented examples; replace `[]`
with actual records. X, Instagram, and YouTube are detected from each URL unless
`platform` is specified. The page shows one catalogue entry per topic and lists
every link in a series inside it, without local search or filter controls. Dated entries sort newest first,
followed by undated entries. The page reuses the shared archive catalogue,
entry title, grid, and expired-link badge components. Run
`node --test tests/dailyPosts.test.mjs` for focused checks.

### Past accounts

`/museum/accounts` keeps former account links in `src/data/archived-accounts.yaml`.
Only `title` and `url` are required; `id`, `period`, `description`, and `status`
are optional. Text accepts a string or a partial ja/en translation. Records use
the shared archive catalogue components and retain YAML order. Titles link to
the account; X / Twitter handles are derived from the URL. Use `expired` only
for a broken link, rather than an account that has stopped posting. Museum
search includes titles, handles, URLs, descriptions, and usage periods. Periods
such as `2018-2023` support year searches; free-form periods support keywords.
The local content editor includes a Past Accounts tab. The YAML starts empty
and includes commented examples for adding actual accounts.
